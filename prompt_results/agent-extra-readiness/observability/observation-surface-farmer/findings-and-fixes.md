# Findings and fixes

Severity-ranked findings for the observation surface. Every finding cites a
file/symbol pair and its live-caller chain; no `--seed 1` dispatcher probe was
run because the operator brief for this run forbids tests and season
simulations, and the prompt allows file/symbol evidence instead.

## Severity legend

| Severity | Meaning in this audit |
| --- | --- |
| Critical | A core observation slice is silently absent or wrong on every seeded run, so an agent cannot see the state it must act on. |
| High | An actionable slice is present but materially incomplete or unactionable, so a reasonable agent can make the wrong decision. |
| Medium | A slice or helper is correct in the common case but loses information, mislabels itself, or dead-ends on a documented path. |
| Low | Contract drift, doc/caller mismatch, or a narrow edge case with bounded impact. |

Summary: **1 Critical, 2 High, 10 Medium, 6 Low.**

---

## OBS-01 (Critical) — The `sales` decision slice prunes itself away and truncates rows silently

**Evidence**

- `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` deletes whole
  `SalesObservation` keys in `SALES_SLICE_PRUNE_ORDER` until
  `JSON.stringify(slices).length <= SALES_SLICE_CHAR_BUDGET` (900), then returns
  whatever survives with no dropped-slice marker.
- `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_LIMIT` is 4, and
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` applies it
  to `state.inventory` after `sort(byId)` (`saleable = [...state.inventory]
  .filter(quantity > 0).sort(byId).slice(0, SALES_SLICE_LIMIT)`), so the four
  shown lots are the four lowest ids, not the four most urgent.
- The saleable row carries ~30 fields (`lotId` … `enablingTool` in the same
  function). Summing only the quoted key names gives ≈440 characters, so one
  row's minimum JSON is ≈590 characters and two rows exceed the 900-character
  budget. The opening state has four positive-quantity lots
  (`src/farmbench/engine/scenario.ts#INVENTORY`: diesel `L-001`,
  layer-ration `L-002`, straw-bedding `L-003`, spare-parts `L-004`), so
  `saleableLots` is arithmetically guaranteed to be deleted by the prune loop
  on a fresh seeded run.
- Live chain: `buildObservationTail` (`src/farmbench/engine/observe-views.ts`)
  → `buildSalesObservationSlices` → `boundSalesSlices` → `Observation.sales`
  → `buildObservation` → `get_observation` (`src/farmbench/tools/registry/observe.ts`)
  and `cachedObservation` (`src/farmbench/providers/prompt.ts#buildDayPrompt`).

**Agent impact**

On the seeded opening the agent gets a `sales` view with no `saleableLots`
entry (and possibly no `sales` at all), and later in the season
the rows it does get are an arbitrary id-ordered prefix with no indication of
what was dropped. A wet, heating, or high-value lot can be invisible while a
cheap spare-parts lot occupies a slot. Nothing tells the agent to call
`get_inventory` instead.

**Fix**

1. In `boundSalesSlices`, stop deleting whole slices. Return
   `{ slices, pruned: keyof SalesObservation[], budgetChars }` (or attach
   `salesPruned`/`salesBudgetChars` to the returned `SalesObservation`) so a
   drop is disclosed exactly like `noticesDropped`.
2. In `buildSalesObservationSlices`, rank `saleableLots` by risk before the cap
   (`holdingWindowExceeded`, `siloHeatingRisk`, `sampleGradeSuspected`,
   `phiViolated`, then value descending) and publish `saleableLotsTotal`.
3. Raise or make dynamic the sales budget (`SALES_SLICE_CHAR_BUDGET`), or
   project a compact row (id, product, quantity, unit, grade, net quote,
   enablingTool) and keep the full detail behind `get_inventory`/the market
   desk. A 900-character budget cannot hold two honest sale rows.

---

## OBS-02 (High) — Herd-care readiness collapses every reason into one due day and one care age

**Evidence**

- `src/farmbench/engine/observe.ts#HerdCareObservation` publishes
  `due: readonly string[]`, `dueDay?`, `dueYearIndex?`, `beddingAgeDays?` and
  one `enablingTool?`. It has no `lastFedDays`, `lastWaterDays`,
  `lastVetDays` or `lastInspectionDays`, even though
  `src/farmbench/engine/care.ts#CareStatus` computes all of them.
- `src/farmbench/engine/observe.ts#herdCareWithDueDay` folds every entry of
  `row.due` into one `Math.min` value. `CARE_DUE_INTERVAL_DAYS` knows only
  `feed`, `water`, `bedding`, `vet` and `inspection`; `pen_cleaning_due`,
  `feed_reserve_empty` and `water_reserve_empty` fall through to
  `due = Math.min(due, now)`, so they always report "today".
- The scalar mixes semantics: `feed` with `lastFed` five days ago yields a due
  day in the past (overdue), while an empty reserve is pinned to today no
  matter how long it has been empty. Nothing on the row marks which is
  overdue; the agent must compare `dueDay` with the clock itself, and an
  unmapped reason always claims "today".
- When the care ledger is absent and no reason maps to a stored stamp (for
  example a herd included only because `healthPct < 70`), `due` stays
  `Number.POSITIVE_INFINITY` and the row has no `dueDay` at all.
- The reason vocabulary is not the `husbandry_task` vocabulary
  (`src/farmbench/engine/care.ts#CARE_TASKS`): `inspection` is not a task
  (`inspect` is), `pen_cleaning_due` is not a task (`clean`/`pen_cleaning`
  are), and the reserve reasons have no task of their own.
- Live chain: `src/farmbench/engine/observe-views.ts` `herdCare` block →
  `buildObservation` (`readiness.herdCare`) → `get_observation` /
  `cachedObservation`. The full readout already exists in
  `src/farmbench/tools/registry/foundation.ts#get_herd_status` (`care:
  careStatus(herd, state.clock)`), but only behind a separate per-herd call.

**Agent impact**

The readiness block tells the agent a chore is due but not which chore is due
when. With several reasons, only the earliest day survives; an unmapped reason
is always reported as today; and the agent must diff the scalar against the
clock to notice overdue work. The agent must spend a round calling
`get_herd_status` per herd to recover information the observation already had.

**Fix**

1. In `HerdCareObservation`, replace the scalar with per-reason rows:
   `dueReasons: readonly { reason: CareReason; dueYearIndex: number; dueDay:
   number; overdueDays: number; task: CareTask; enablingTool: string }[]`.
   Keep `due: string[]` as a deprecated alias for one release.
2. Have `herdCareWithDueDay` (rename `herdCareWithDueDetail`) emit one row per
   reason using the matching `CareStatus` age, map `inspection → inspect`,
   `pen_cleaning_due → pen_cleaning`, `feed_reserve_empty → feed`,
   `water_reserve_empty → water`, and clamp overdue values at the current day
   while publishing `overdueDays`.
3. Project `lastFedDays`, `lastWaterDays`, `lastVetDays` and
   `lastInspectionDays` from `careStatus` beside `beddingAgeDays`.

---

## OBS-03 (High) — `pendingInputs` is a list the agent cannot act on

**Evidence**

- `src/farmbench/engine/observe.ts#Observation.pendingInputs` carries only
  `{ productId, quantity, dueDay, dueYearIndex }`. It has no scheduled-item id
  and no `enablingTool`.
- `src/farmbench/engine/observe-views.ts` builds it from
  `state.scheduled.filter(kind === 'input_delivery')`, so the id (`item.id`)
  is available at projection time and deliberately dropped.
- The only tool that acts on a pending input order is
  `src/farmbench/tools/registry/inputs.ts#cancel_input_order`, which requires
  `orderId` and delegates to `src/farmbench/engine/input-market.ts#cancelInputOrder`
  (`UNKNOWN_ORDER` when no `input_delivery` matches).
- No live read path publishes those ids: `inputMarketObservation`
  (`src/farmbench/engine/input-market.ts`) returns only
  `inputOrdersInTransitCents` and `scheduledInputOrders` (a count), and
  `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts`)
  excludes `input_delivery` because `PAYABLE_SCHEDULED_KINDS` does not list
  it. Order ids are `PO-<postings+1>`, not a stable public address an agent
  can derive.
- Live chain: `buildObservationContext` → `buildObservation` →
  `get_observation`/`cachedObservation`; `cancelInputOrder` is reached only
  through `cancel_input_order`.

**Agent impact**

The doc promise ("so agents do not plant before seed arrives") is met only in
the planning direction. An agent that realizes an order is wrong, late, or
duplicated cannot cancel it from anything the observation shows; it must
guess an id or read notices emitted on a late delivery.

**Fix**

1. Add `id`, `status` and `enablingTool: 'cancel_input_order'` (plus
   `inventoryLotId` when present) to each `pendingInputs` row.
2. Alternatively expose a paginated `get_pending_inputs` read returning the
   scheduled rows, and name it in the observation.
3. If cancellation is intentionally out of scope, say so in the slice and
   stop advertising the slice as the pre-planting control.

---

## OBS-04 (Medium) — `cashFlow` has no enabling tool and no item identity

**Evidence**

- `src/farmbench/engine/observe.ts#Observation.cashFlow` is
  `{ horizonDays, payableCents, overdueCents, runwayDays, critical }`.
- `src/farmbench/engine/observe-views.ts` computes it from
  `upcomingObligationItems(state, 14)` and emits a separate
  `cashFlow:payable_wall` alert naming `project_cash_flow` only when
  `critical` is true.
- The `get_upcoming_obligations` tool already exposes the item rows with ids
  and enabling tools; the observation keeps only totals.

**Agent impact**

The agent sees a wall of payables but not which ones, and gets a remedy hint
only after the wall is already critical. Below that threshold there is no
named tool and no way to attribute the number to a lease, loan, premium or
payroll row.

**Fix**

Add `enablingTool: 'get_upcoming_obligations'` and a bounded `topItems`
(id, kind, due day, amount, overdue) to the slice, and attach the same hint to
non-critical rows. Keep the critical alert as-is.

---

## OBS-05 (Medium) — `finance.navCents` drops the NAV basis

**Evidence**

- `src/farmbench/engine/observe.ts#buildObservation` fills
  `finance.navCents` with
  `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`.
- `src/farmbench/engine/state/nav.ts#navFor` returns `{ cents, basis,
  bucketBases }`; `src/farmbench/engine/state/nav.ts#terminalNavCents` returns
  only cents, so the basis is computed and discarded.
- `src/farmbench/engine/observe.ts#Observation.finance` has no `navBasis`.

**Agent impact**

The agent cannot tell a holding mark from a forced-liquidation mark. The two
can differ by the whole haircut table, and every planning decision (borrow,
sell, expand) reads this number.

**Fix**

Add `navBasis: 'holding' | 'forced'` beside `navCents`, taken from
`navFor(state, basis).basis` (or `isBankrupt`), and keep the terminal rule.

---

## OBS-06 (Medium) — `cachedObservation` keys the transcript on a subset of its fields

**Evidence**

- `src/farmbench/engine/observe.ts#observationCacheKey` serializes transcript
  entries as `` `${entry.tick}:${entry.round}:${entry.errorCode ?? ''}:${entry.toolCalls.join(',')}` ``.
- `src/farmbench/engine/observe.ts#TranscriptObservation` also carries `phase`
  and `promptFingerprint`, and `src/farmbench/engine/observe-views.ts`
  (`transcript` block) copies every entry field into
  `Observation.activity.transcript`.
- Live caller: `src/farmbench/providers/prompt.ts#buildDayPrompt` calls
  `cachedObservation` with `session.transcript`; the comment in
  `observationCacheKey` claims to include every entry "not merely their
  length, since a caller may pass arbitrary content".

**Agent impact**

Two transcripts that agree on tick/round/error/toolCalls but differ in phase
or prompt fingerprint share a cache entry, and the second caller receives a
view containing the first transcript's fields. In today's session loop tick
determines phase, so a collision needs a caller passing arbitrary entries
(the exact case the comment promises to handle), but the key does not meet its
own contract.

**Fix**

Hash each entry canonically (`canonicalHash(entry)` or include `phase` and
`promptFingerprint` in the joined string), or key on the whole transcript
array by `canonicalHash`.

---

## OBS-07 (Medium) — The provider schema for `get_observation` cannot express `mode` or `includeProvenanceGapReport`

**Evidence**

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` registers
  `get_observation` without a hand-written `inputSchema`.
- `src/farmbench/tools/registry.ts#fallbackInputSchema` builds its provider
  schema through `readToolArgKeys`, whose `READ_ARG_ALLOWLIST` does not contain
  `mode` and whose description match sees no `mode`/`provenance` word in
  "Return the current agent-visible observation." The resulting schema is
  effectively `{ action }` with `additionalProperties: false`.
- The handler reads `includeProvenanceGapReport`, and
  `src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs`
  reads `mode`, both at dispatch. Dispatch validation uses the broad
  migration schema (`validationSchemaFor`), so text callers can send them; a
  native/schema-constrained caller cannot.
- `lat.md/runner-internals.md` documents `get_observation({mode:'delta'})` as
  routed through the dispatcher.

**Agent impact**

A tool-calling model that respects the published schema can never request the
delta view or the provenance-gap report, and will not discover them from the
tool description.

**Fix**

Add a small hand-written `inputSchema` to the `get_observation` entry
declaring `mode: { enum: ['full', 'delta'] }` and
`includeProvenanceGapReport: { type: 'boolean' }`, or add both keys to
`READ_ARG_ALLOWLIST` and the tool description. Mention `mode: 'delta'` in the
description.

---

## OBS-08 (Medium) — Delta observations omit most slice changes

**Evidence**

- `src/farmbench/engine/observe.ts#ObservationDelta.changes` covers only
  `fields`, `herds`, `workOrders`, `alerts`, `notices`, `deadlines`,
  `postings` and `events`, plus `financeDelta` and two count deltas.
- `src/farmbench/engine/observe.ts#observationDelta` builds exactly those.
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
  returns that delta for `get_observation({mode:'delta'})`.

**Agent impact**

A new herd-care due row, a changed cash-flow wall, a new pending input, a new
opportunity, or a changed domain list is invisible in delta mode. An agent
that uses delta to save context will miss exactly the readiness changes this
audit is about.

**Fix**

Add optional change sections for `readiness.herdCare`, `readiness.crew`,
`cashFlow`, `pendingInputs`, `opportunities`, `domains` and `storage` (or
document delta as "record changes only" in the tool description and return a
`changedTopLevelFields` list so the agent knows when to ask for a full view).
A cheap first step: compare canonical hashes of each top-level field and emit
`changedSections: string[]`.

---

## OBS-09 (Medium) — Crew readiness hides worker availability and has no row-level remedy

**Evidence**

- `src/farmbench/engine/observe.ts#CrewReadinessObservation` carries skill,
  fatigue, certifications, duties, injury, performance and pay fields.
- `src/farmbench/engine/labor.ts#workerAvailable` also rejects a hand with
  `timeOffDays > 0` and fatigue at/above the 90 cutoff. `timeOffDays` is never
  projected into the readiness row.
- `src/farmbench/engine/observe-views.ts` spreads `worker.illness` into the row,
  but `CrewReadinessObservation` does not declare it.
- Only `standingDuties[]` entries carry an `enablingTool`; the row itself has
  none for fatigue (`rest_worker`), payroll (`pay_payroll`) or duty gaps
  (`manage_workforce`).

**Agent impact**

An agent plans work around a hand who is actually on approved leave, and is not
told which tool to call for the blockers it can see.

**Fix**

Project `available: boolean`, `unavailableReason` (`time_off|injury|illness|
fatigue`) and `timeOffDays` from `workerAvailable`, declare `illness`, and add
a row-level `enablingTool` chosen by the dominant blocker. `manage_workforce`
already exposes the duty roster, `rest_worker` the rest path and `pay_payroll`
the pay path.

---

## OBS-10 (Medium) — The oversized-result rescue looks for `herdCare` in the wrong place

**Evidence**

- `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview`
  checks `Array.isArray(record['herdCare'])` on the top-level result.
- `Observation.readiness.herdCare` is nested under `readiness`
  (`src/farmbench/engine/observe.ts#Observation.readiness`).
- Live chain: `src/farmbench/runner/dispatcher.ts#invokeTool` →
  `boundToolResultData` → `decisionCriticalPreview`; results over
  `MAX_TOOL_RESULT_BYTES` (512 KiB) are replaced by a bounded preview.

**Agent impact**

When a large observation is truncated, due herd-care rows are not preserved in
the `critical` block even though the code intends to preserve them. The agent
gets a truncated view without the very rows the rescue was written for.

**Fix**

Read `record['readiness']` and its `herdCare` member (and keep the top-level
check for legacy shapes). Add a unit fixture with an oversized observation
carrying one due herd-care row.

---

## OBS-11 (Medium) — Storage slice silently caps structures and lots at 25

**Evidence**

- `src/farmbench/engine/observe-views-slices.ts#MAX_STORAGE_SLICE_ROWS` is 25,
  applied to `structureRows` and `lotRows` in `grainStorageView` without a
  total or dropped count.
- `Observation.storage` has no `droppedRows` field.
- Live chain: `buildObservationTail` (`storageView = grainStorageView(state)`)
  → `buildObservation` → `get_observation`/`cachedObservation`.

**Agent impact**

On an expanded farm the agent sees 25 bins and 25 lots and has no signal that
more exist; a heating or contaminated lot outside the prefix is invisible.

**Fix**

Publish `structuresTotal`, `lotsTotal`, `structuresDropped`, `lotsDropped`
(or a `truncated: true` marker with a hint to `get_storage_status`) and sort by
risk before slicing, as the asset-watch projection already does.

---

## OBS-12 (Medium) — Storage slice emits the unregistered alias `hold_flowers`

**Evidence**

- `src/farmbench/engine/observe-views-slices.ts` (`grainStorageView`, flower
  lot branch) sets `enablingTool: quality === undefined ? 'hold_flowers' :
  'process_value_added_batch'`.
- `src/farmbench/engine/enabling-tool-aliases.ts#ENABLING_TOOL_NAME_ALIASES`
  maps `hold_flowers → hold_produce`; the registered tool is `hold_produce`
  (`src/farmbench/tools/registry/storage.ts`).
- `src/farmbench/engine/observe-alerts.ts#resolveEnablingTool` is applied on
  the alerts/notices path, but not here.

**Agent impact**

A text-only agent that copies the hint calls a tool id that does not exist.
This is the exact failure mode `lat.md/tools.md` says the alias map prevents.

**Fix**

Wrap the literal with `resolveEnablingTool('hold_flowers')`, or emit
`hold_produce` directly.

---

## OBS-13 (Low) — Observation interfaces under-declare shipped fields and over-declare unpopulated ones

**Evidence**

- Shipped but undeclared:
  `src/farmbench/engine/observe-views.ts` sends `serviceableTrucks` in
  `capacity`, `mastitisCases` in each `parlourCrew` row and `illness` in each
  crew row; `src/farmbench/engine/observe.ts#Observation.capacity`,
  `#Observation.parlourCrew` and `#CrewReadinessObservation` do not declare
  them.
- Declared but never populated: `blockedCapabilities`/`alternatives` on
  `HerdCareObservation`, `CrewReadinessObservation` and the `owner`
  intersection. No producer exists in `observe.ts`, `observe-views.ts` or
  `wellbeing-system.ts#ownerStatusPayload`.
- `lat.md/tools.md` says the observation projects "owner work capability when
  an injury is active".

**Agent impact**

The wire truth and the documented type disagree; UIs generated from the
interface cannot see the extra fields, and readers of the interface wait for
fields that never arrive.

**Fix**

Declare the three shipped fields (or stop shipping them), and either populate
the capability fields from a real owner/worker gate or remove them from the
interfaces and the doc claim.

---

## OBS-14 (Low) — `domains`/`capabilities` are not an enterprise inventory

**Evidence**

- `src/farmbench/engine/active-domains.ts#activeDomains` returns at most
  `farm`, `livestock`, `apiary`, `bees`, `machinery`, `storage`, `manure`,
  `aquaculture`; `domainCapabilityMap` has no `farm` or `bees` row.
- `src/farmbench/engine/observe.ts#buildObservation` publishes both verbatim.
- Active extended systems such as the information network, co-op,
  value-added lines, greenhouse, perennial blocks, power export, security and
  water operations never appear in either list.

**Agent impact**

An agent reading `domains` as "what is active on this farm" underestimates the
farm's active systems. The field is really a tool-prerequisite list for eight
domains.

**Fix**

Rename the projected fields (`toolDomains`, `toolDomainCapabilities`) or add
the missing enterprise rows derived from state presence, keeping the
prerequisite list separate.

---

## OBS-15 (Low) — Prompt body cache key omits `rounds` and reflection phase

**Evidence**

- `src/farmbench/providers/prompt.ts#buildDayPrompt` caches the rendered body in
  `OBSERVATION_BODY_CACHE` under a key of observability, perturbation,
  transcript lengths and an optional content hash.
- The cached body is `JSON.stringify(displayAreaFields(view, perturbation))`,
  and `view` embeds `Observation.rounds` (`used/left/max/phase`) built from
  `session.roundsUsed` and `session.reflectionPhase`.
- `render(observationForPrompt)` is called with the cache enabled.

**Agent impact**

Within one unchanged state object, a second call at a different round can reuse
a body that reports the earlier round budget. In the normal provider loop the
session transcript length changes every round and masks it, so the impact is
bounded to callers that rebuild a prompt at the same transcript length (for
example retries or previews).

**Fix**

Add `rounds.used/left/max/phase` (or `session.roundsUsed` plus
`session.reflectionPhase`) to the body cache key, or drop the body cache.

---

## OBS-16 (Low) — `Observation.rounds` never reaches `get_observation`

**Evidence**

- `src/farmbench/engine/observe.ts#Observation.rounds` is documented as the
  remaining tool rounds in the current phase.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` builds `toolContext`
  with catalog, capacity, seed, `includeYesterday`, systems, grid and
  persistence, but no round budget; `src/farmbench/tools/registry/observe.ts`
  `get_observation` passes no `rounds` option.
- Only `src/farmbench/providers/prompt.ts#buildDayPrompt` supplies `rounds`.

**Agent impact**

The one tool an agent calls to look at the world cannot tell it how many rounds
remain, even though the field exists for that purpose. The prompt header still
shows the round, so the impact is small.

**Fix**

Pass `rounds: { used, left, max, phase }` from the dispatcher into
`ToolInvocationContext` and through the `get_observation` handler.

---

## OBS-17 (Low) — Herd-care hint names a tool that is not callable at Night or reflection

**Evidence**

- `src/farmbench/engine/observe-views.ts` sets
  `enablingTool: 'husbandry_task'` for herd-care rows.
- `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` registers it
  with `phase: 'M/A/E'`.
- The observation is built in every phase, including Night and the reflection
  window, where the dispatcher admits only memory, `end_day`, `reflect` and
  read-only tools.

**Agent impact**

At Night/reflection the agent is pointed at a tool the phase will reject with
`PHASE_NOT_ALLOWED`. Low impact because the prompt also states Night is
passive, but the hint is wrong in that window.

**Fix**

Either add a `availableInPhase` marker beside the hint or suppress/annotate
the hint outside `M/A/E` (for example `enablingToolPhase: 'M/A/E'`).

---

## OBS-18 (Low) — `cashFlow.runwayDays: null` conflates "no shortfall" with "unknown"

**Evidence**

- `src/farmbench/engine/observe-views.ts` leaves `runwayDays` null unless the
  cumulative payable loop finds an item that exceeds cash; it then sets 0
  when cash is negative.
- `src/farmbench/engine/observe.ts#Observation.cashFlow` documents no meaning
  for null.

**Agent impact**

An agent cannot distinguish "covered for the whole 14-day horizon" from
"could not compute", which matters when deciding whether to preemptively
borrow.

**Fix**

Publish `runwayDays: number | null` with an explicit `runwayStatus:
'covered' | 'shortfall' | 'unknown'` (or set `runwayDays` to
`horizonDays` when covered).

---

## OBS-19 (Medium) — No committed evidence that every actionable slice appears on a seeded year

**Evidence**

- `lat.md/validity-evidence.md#Baselines`: the committed
  `docs/reference/scripted-year-baseline.json` records opening/terminal NAVs,
  profit cents, harvested-lot counts and hashes for three fixed seeds. It has
  no observation slices.
- `src/farmbench/runner/scripted.ts#runScriptedFarmYears` never calls
  `get_observation`; the only scripted caller is the human-baseline curriculum
  (`src/farmbench/season/human-baseline.ts#CURRICULUM_SCENARIOS`), and the
  delegation worker path uses `workerObservation`.
- `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` measures how long
  `buildObservation` takes, not what it contains.

**Agent impact**

A reviewer cannot tell from any published artifact whether a seeded year emits
the readiness, pending-input, cash-flow and domain slices, or whether they are
silently pruned as the sales slice is (OBS-01). The mechanic is real in code
but its coverage is unproven.

**Fix**

Add a seed-1 observation snapshot (redacted) under `docs/reference/`, or a
golden assertion of a per-field presence/absence policy. Minimum assertions for
the opening: `readiness.herdCare` contains H-001 with non-empty `due`;
`cashFlow.payableCents === 0`; `pendingInputs` is empty; `domains` equals the
four opening domains; `storage.active === true`.

---

## Verified working

These were traced and are not findings:

- `get_observation` is registered at order 0 in
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`, phase `'*'`,
  with no availability or prerequisite gate and no placeholder flag, so
  `availableToolsForState` and `providerVisibleTools` both admit it in every
  phase, including reflection (read-only by `get_` prefix).
- The dispatcher routes it through `invokeToolCore`, passes the run seed,
  `includeYesterday`, the real system names and the grid context, and projects
  the result through `observationWithSessionContext`.
- `mode: 'delta'` is implemented and baselined per session in
  `LAST_PROJECTED_OBSERVATION`; `get_observation` is also handled in
  `src/farmbench/runner/delegation.ts#workerObservation` and exercised by the
  scripted `read-the-farm` curriculum in
  `src/farmbench/season/human-baseline.ts#CURRICULUM_SCENARIOS`.
- `Observation` has 79 top-level fields; every one is assigned by
  `buildObservation` except `observability`, which
  `src/farmbench/runner/observability.ts#applyObservability` adds at the prompt
  boundary.
- `cachedObservation` is correctly identity-keyed (one `WeakMap` entry per
  state object), so a cached view can never mix two states; it accounts for
  every declared `ObservationOptions` field except the transcript sub-fields
  above.
- The notice slice is bounded with disclosure (`MAX_OBSERVED_NOTICES` = 100,
  `noticesDropped`, `actionableNotices`), and `noticeCount` counts the merged
  list, matching the docs.
- Every helper named by the docs on this audit's path has a live caller:
  `buildObservation` (tool handler, prompt, play, delegation, dashboard),
  `cachedObservation` (prompt), `observationDelta` (dispatcher transcript),
  `herdCareWithDueDay` (`buildObservation`), `boundSalesSlices`
  (`buildSalesObservationSlices`), `grainStorageView` (`buildObservationTail`),
  `activeDomains` (`hasDomain` and `buildObservation`),
  `decisionCriticalPreview` (`boundToolResultData`) and
  `observationWithSessionContext` (`invokeTool`). The only doc overstatement
  found is the "read paths share `cachedObservation`" sentence in
  `lat.md/livestock.md`, which has one caller, not many.
- Every active domain reported by `activeDomains` has at least one matching
  observation slice: livestock→`herds`/`readiness`, apiary/bees→`apiary`,
  machinery→`infrastructure`, storage→`storage`, manure→`manureReadiness`,
  aquaculture→`ponds`.
