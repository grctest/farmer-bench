# Stage 7 — Caching

**Question:** does `cachedObservation` return a fresh slice each phase, or can a
stale snapshot hide a changed decision?

**Verdict:** the identity-keyed cache is safe against state reuse; the option
key misses two transcript fields (OBS-06), and the separate prompt-body cache
misses the round budget (OBS-15). Delta observations cover only part of the
view (OBS-08).

## Contract

- `lat.md/runner-internals.md#Observation and result caching`: "The cache is a
  `WeakMap` keyed by state object identity, with a secondary key from
  `observationCacheKey` covering seed, yesterday flag, NAV, `rounds.used/left/max/phase`
  and the full transcript entries (tick, round, error code, tool calls) …
  Eviction is FIFO at `OBSERVATION_CACHE_LIMIT` = 16."
- `lat.md/design-decisions.md#Immutable state`: state updates spread into new
  objects, which is what makes identity caching safe.

## Implementation

`src/farmbench/engine/observe.ts#cachedObservation`:

- `OBSERVATION_CACHE: WeakMap<FarmState, Map<string, Observation>>`, limit 16
  entries per state object, FIFO eviction.
- `observationCacheKey(options)` joins seed, yesterday flag, system names, NAV,
  round budget and a transcript serialization.
- A miss calls `buildObservation(state, options)` and stores the result.

## What works

- A mutated state is a new object by contract, so a cached view can never be
  returned for two different states.
- Every declared `ObservationOptions` field (`includeYesterday`, `transcript`,
  `navCents`, `rounds`, `seed`, `systemNames`) appears in the key.
- The observability transform is applied *after* the cache
  (`src/farmbench/providers/prompt.ts#buildDayPrompt`), so one raw view can
  serve several fidelity levels without cross-contamination.
- Eviction is bounded, and a cache miss recomputes exactly what a fresh call
  would.

## What is broken or missing

### OBS-06 (Medium) — transcript key is a field subset

`observationCacheKey` serializes each entry as
`tick:round:errorCode:toolCalls`, while `TranscriptObservation` also has
`phase` and `promptFingerprint` and `buildObservationTail` copies the whole
entry into `activity.transcript`. Two transcripts differing only in those
fields collide. In the live provider loop `tick` determines `phase`, so the
collision needs an arbitrary caller (the exact case the key comment promises to
handle).

**Fix:** key on `canonicalHash(transcript)` or include all entry fields.

### OBS-08 (Medium) — delta mode only covers part of the view

`src/farmbench/engine/observe.ts#observationDelta` diffs `fields`, `herds`,
`workOrders`, `alerts`, `notices`, `deadlines`, `postings`, `events` plus
finance and two counts. `readiness`, `cashFlow`, `pendingInputs`,
`opportunities`, `domains`, `storage`, `sales` and every other slice are not
represented, and `observationWithSessionContext` returns the delta verbatim.
An agent relying on `mode: 'delta'` will not see a new herd-care due row or a
worsening cash wall.

**Fix:** add per-section change detection (at minimum a `changedSections:
string[]` computed from canonical hashes), or document delta as record-only.

### OBS-15 (Low) — prompt body cache key misses the round budget

`src/farmbench/providers/prompt.ts#buildDayPrompt` caches the rendered
observation body under a key of observability, perturbation, transcript lengths
and an optional content hash. The body embeds `Observation.rounds`, which is
derived from `session.roundsUsed` and `session.reflectionPhase`. Within an
unchanged state and transcript length, a later round can reuse the earlier
round's budget line. In the normal loop the transcript length changes each
round and hides it.

**Fix:** add the round budget and reflection flag to the key, or remove the
body cache.

### Note (not numbered) — doc claims more callers than exist

`lat.md/livestock.md` says "Read paths share `cachedObservation`". Only
`src/farmbench/providers/prompt.ts#buildDayPrompt` calls it; `get_observation`,
`play.ts`, `delegation.ts` and the dashboard routes call `buildObservation`
directly. That is a doc/caller mismatch, not a correctness bug, but it matters
because the cache's staleness surface is much smaller than the doc implies.

## Seeded-run note

No probe was run. The key/eviction argument is static, and the identity
argument rests on the published immutability contract
(`lat.md/design-decisions.md#Immutable state`) enforced by
`src/farmbench/engine/state/invariants.ts#assertStateInvariants` at tick
boundaries.
