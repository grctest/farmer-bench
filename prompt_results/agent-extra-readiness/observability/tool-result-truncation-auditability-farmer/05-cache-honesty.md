# Stage 5 - Cache honesty

## Contract

Cached observations and read-only projections must not reintroduce untruncated
or stale data after a read was bounded.

Docs:
- `lat.md/runner-internals.md#Observation and result caching` - the cache is a
  `WeakMap` keyed by state identity with a secondary key covering seed, the
  yesterday flag, NAV, rounds and the full transcript entries; "a cached view
  can never mix two states"; eviction is FIFO at 16.
- `lat.md/providers.md#Fidelity and perturbation` - `applyAgentObservability`
  "projects arbitrary read-tool data through the same policy, applied only to
  reads by the dispatcher - canonical state is never included or mutated."
- `lat.md/design-decisions.md#Immutable state` - identity is a cache key, never
  an authority; `FARMBENCH_VERIFY_CACHE=1` makes the immutability contract
  checkable.

## What works

- **`cachedObservation` has a complete key.** `observationCacheKey`
  (`src/farmbench/engine/observe.ts:786-813`) covers every member of
  `ObservationOptions` (`observe.ts:3449-3465`): seed, includeYesterday,
  systemNames, navCents, rounds (`used:left:max:phase`) and the *full*
  transcript entries (tick, round, errorCode, toolCalls) - not just their
  length. The outer cache is a `WeakMap<FarmState, Map<string, Observation>>`
  (`observe.ts:781-783`), so a new state object can never read an old state's
  view, and eviction is FIFO at `OBSERVATION_CACHE_LIMIT = 16`
  (`observe.ts:783, 835-838`).
- **The cache stores full views, never truncated ones.** Bounding happens at
  the dispatcher (`dispatcher.ts:1048-1054`) and in the provider conversation
  (`conversation.ts:130`), both downstream of `cachedObservation`; a cache hit
  cannot hand back a payload that was previously truncated.
- **The cache is not even on the main read path.** The `get_observation`
  handler calls `buildObservation` directly (`registry/observe.ts:338`), so the
  tool result cannot be poisoned by this cache at all. `cachedObservation`'s
  only production caller is `buildDayPrompt` (`prompt.ts:523`).
- **`applyAgentObservability` is applied before bounding and never expands the
  payload.** In `observationWithSessionContext` the projection happens at
  `dispatcher-transcript.ts:71-94` and `boundToolResultData` afterwards
  (`dispatcher.ts:1054`). The projection only copies, filters or adds a root
  `observability` note (`observability.ts:397-477`).

## What is broken or missing for an AI agent

### F2 (High) - The delta baseline records the projection the agent never saw

Live-caller chain: `observationWithSessionContext`
(`dispatcher-transcript.ts:63-98`) stores
`LAST_PROJECTED_OBSERVATION.set(session, projected)` at lines 95-96 and then
returns `observationDelta(previous, projected)` for `mode:'delta'` (line 97).
It is called from `invokeToolDispatch` (`dispatcher.ts:1048-1053`), which
applies `boundToolResultData` **afterwards** (line 1054); in provider runs the
conversation then cuts to 2,000 characters (`conversation.ts:142-144`). The
baseline is therefore the *full* projection even when the delivered view was
truncated twice.

Consequences:
- After a truncated full read, a later delta diffs against content the agent
  never received. Anything unchanged between the two reads is omitted from the
  delta forever (within that day), so the hidden content can never be
  recovered through delta mode.
- `observationDelta` (`observe.ts:4723-4813`) only diffs nine families
  (`fields`, `herds`, `workOrders`, `alerts`, `notices`, `deadlines`,
  `postings`, `events`, plus finance scalars). It omits `rounds` and
  `phaseLocks` (added by `withObservationRounds`, `dispatcher.ts:1644-1650`),
  `cashFlow`, `readiness.herdCare`, `capacity`, `owner`, `pendingInputs`,
  `storage`, `opportunities`, `sales`, `activity.transcript`, `weather` and the
  rest of the ~80-field `Observation` (`observe.ts:2674-3446`). A delta can
  therefore be silent about changes to fields the agent is supposed to act on,
  and nothing in the delta says which sections it does not cover.
- The baseline is also updated when `applyObservability` removed records
  (`observability.ts:213-275`), so the delta treats the filtered view as
  complete.

### F8 (Medium) - Two different fidelity transforms for the same run level

Live-caller chains:
- `get_observation`: `observationWithSessionContext`
  (`dispatcher-transcript.ts:82-97`) -> `applyObservability`
  (`observability.ts:185-275`).
- every other read-only tool: `observationWithSessionContext`
  (`dispatcher-transcript.ts:71-80`) -> `applyAgentObservability`
  (`observability.ts:351-375`); and `playBriefing` applies
  `applyAgentObservability` directly to an `Observation` (`play.ts:176-185`).

The two transforms disagree on the same level:
- `delayed`: `applyObservability` drops notices/postings/events and every alert
  with a future `expiresAtTick` (`observability.ts:213-239`);
  `applyAgentObservability` drops current-day keys but never filters alerts
  (`observability.ts:292-298, 440-443`).
- `missing`: `applyObservability` drops only whole `fields`, `herds`,
  `workOrders` and `notices` (`observability.ts:242-255`);
  `applyAgentObservability` also drops `alerts`, `deadlines`, `inventory`,
  `sensors`, `contracts`, `loans` and more (`MISSING_RECORD_KEYS`,
  `observability.ts:301-324`) with a seeded 20% chance per id.
- `noisy`: `applyObservability` rescales fields/herds and injects an ambiguous
  alert (`observability.ts:196-211`); `applyAgentObservability`'s scalar noise
  branch requires `noisyScalars: true` (`observability.ts:371, 421-433`), and
  no caller passes it (`grep noisyScalars src/` finds only the definition
  sites), so generic reads get a note and no noise.

Omitted ids are never listed: the only disclosure is a count in
`observability.notes` (`observability.ts:263-273, 462-475`). An agent that
cross-checks `get_observation` against `get_field_status` sees different
worlds at the same level, and at `missing` can lose a critical alert from the
generic read while the observation still shows it.

### F14 (Low) - Conversation collapse is another lossy layer with no digest

`trimConversation` (`conversation.ts:238-304`, called from `session.ts:809`)
rewrites older tool messages to 240 characters plus `…[collapsed]`
(`conversation.ts:182, 246-255`). This happens after the 2,000-character cut and
after the 512 KiB bound. The digest happens to land inside the first ~190
characters, but nothing guarantees that, and the collapsed marker does not say
that a digest is present or what it covers.

### F15 (Low) - Idempotent replay can return a pre-mutation read inside one batch

`idempotencyKey` for a call without a `callId` is
`native:${session.roundsUsed}:${digest(name,args,phase,day,year)}`
(`dispatcher.ts:921-940`). During `invokeBatch` every call runs with
`countRound=false` (`dispatcher.ts:1812-1822`) and the round is charged once
after the loop, so `roundsUsed` is constant across the batch. A batch such as
`[get_observation, plant_field, get_observation]` therefore serves the third
call from the cache written by the first (`dispatcher.ts:1039-1043, 1069`),
returning a view of the state before the mutation. The same holds for any
repeated identical read after a mutation in the same batch.

### Checked and not currently reachable

`buildDayPrompt`'s `OBSERVATION_BODY_CACHE` key (`prompt.ts:486-487,
597-628`) omits `rounds` even though the rendered body contains the rounds
projection. In the live loop `roundsUsed` and `session.transcript.length` move
together (a charged call also appends a transcript entry), and the per-state
cache cannot reach the 5,000-entry trim within one state, so the omission is
masked today. It would become a stale-body bug if a caller ever changed
`rounds` without changing transcript length; including `rounds` in the key is
the cheap fix.

## How to fix

1. **F2:** move the truncation decision before the baseline update, or pass a
   `delivered: boolean` into `observationWithSessionContext` and only update
   `LAST_PROJECTED_OBSERVATION` when the delivered payload was not cut. When
   the previous view was truncated, make the next delta return a full view (or
   a `truncatedPrevious: true` marker with the omitted sections). Extend
   `ObservationDelta` to cover `rounds`, `phaseLocks`, `cashFlow`,
   `readiness.herdCare`, `capacity`, `owner`, `pendingInputs` and `storage`, or
   publish an explicit `notCovered: string[]` so the agent knows what delta
   hides.
2. **F8:** make one transform authoritative. Either route generic reads through
   `applyObservability` (wrapping the value in an Observation-shaped frame), or
   factor the per-record policy into a shared helper used by both. Disclose
   omitted ids and enabling tools, and never drop critical alerts at any
   level.
3. **F14:** collapse tool messages into a structured summary that keeps
   `code`, `digest`, `limit` and critical ids, rather than a character slice.
4. **F15:** include the current state hash in the idempotency key for read-only
   tools, or bypass the idempotency cache for reads whose last result was
   produced against a different state.
