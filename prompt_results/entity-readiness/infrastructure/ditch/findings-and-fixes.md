# Findings and fixes

Re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/infra-01-ditch.md`. Static audit only — no runtime probe,
no `bun test`, no live model provider.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash,
money mint), **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), **Medium** (partial mechanic,
hidden state, material agent friction), **Low** (localized schema/document/helper
drift).

---

## DITCH-01 — Construct work order is blocked by the failed ditch it is meant to repair

- **Severity:** High.
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
    (lines 851–880) places a `construct` order on `asset.fieldId` (or the first
    trafficable field when the asset is unscoped): `const assetId = ...; if
    (fieldId.length === 0) fieldId = asset.fieldId ?? firstTrafficable ?? fields[0]`.
  - `src/farmbench/engine/scheduler/index.ts` (order-progress gate ~983–1000,
    queued gate ~1265, auto-resume ~1835/1913) skips or pauses **every** order on
    a field where `infrastructureBlocksField(state, order.fieldId)` is true.
  - `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField`
    (1438–1448) returns true for a failed `ditch`/`culvert`/`lane`/
    `field_entrance` whose `fieldId` equals the field **or is undefined**
    (unscoped).
- **What happens:** A failed field-scoped ditch blocks its own field, so the
  default `construct` order (bound to that field) is paused/queued and can never
  progress to `complete`. An **unscoped** failed ditch blocks every field, so
  there is no field a construct order can run on at all. The advertised
  "repair it through a real `construct` job" path is therefore unreachable for
  the default case; the only working recovery is the direct cash call to
  `repair_infrastructure_asset` (15% of registration = 15,000c).
- **Fix:** In the scheduler gates, exempt orders whose
  `operation === 'construct'` and `effectData?.kind === 'construct_infrastructure'`
  from the `infrastructureBlocksField` stall (or resolve the construct order onto
  an unblocked field when the asset is field-scoped). Apply the same exemption in
  `registerWorkOrder` if an order-time gate is added. Leave the quarantine for
  crop/field work intact.
- **Regression scenarios:**
  - *Positive:* build a state with a failed field-scoped ditch on `F-001`; start
    a `construct` order with `assetId` (no explicit `fieldId`); activate it; tick
    one day; assert the order reaches `complete` and the asset condition moved
    (via the claim call or the auto-apply fix).
  - *Negative:* with the same failed ditch, a `till`/`plant` order on `F-001`
    must still pause with `FIELD_BLOCKED_BY_DITCH` and name
    `repair_infrastructure_asset`.

## DITCH-02 — `construct_infrastructure` completion does not mutate the asset and gives no claim hint

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
    (line 1653): the `construct` branch handles only
    `effectData?.kind === 'construct_structure'`; any other kind returns `state`
    unchanged. `construct_infrastructure` is created by
    `createOperationWorkOrder` (line 876) and is referenced nowhere else except
    the `repair_infrastructure_asset` binding check
    (`src/farmbench/tools/registry/infrastructure.ts`, line 356).
  - The scheduler's completion notice is only the generic `WORK_ORDER_COMPLETE`
    (`scheduler/index.ts` ~1213–1218) with message "`${order.id} complete`".
- **What happens:** Completing a ditch construct job changes no state. The
  condition gain (`CONSTRUCT_CONDITION_GAIN_PCT = 10`) only lands if the agent
  then makes a second call, `repair_infrastructure_asset { assetId, work_order_id }`
  — a dependency that is only mentioned in that tool's description, not in the
  completion notice or observation.
- **Fix:** On completion of a `construct_infrastructure` order, either (a) call
  `applyInfrastructureConstruction` directly (idempotent on
  `lastConstructWorkOrderId`) and emit an `INFRASTRUCTURE_CONSTRUCTED` notice
  with the new condition, or (b) keep the claim call and add a completion notice
  `{ code: 'INFRASTRUCTURE_CONSTRUCT_READY', enablingTool:
  'repair_infrastructure_asset', enablingArgs: { assetId, work_order_id } }` plus
  a `assetWatch`/observation pointer. Option (a) matches structures and removes
  hidden state; option (b) keeps the current two-step design explicit.
- **Regression scenarios:**
  - *Positive:* complete a construct order for a ditch and assert the condition
    moved by exactly 10 (once) and the notice names the next tool or the new
    condition.
  - *Negative:* a second call with the same `work_order_id` must not grant a
    second 10 points; a cancelled/failed order must grant none.

## DITCH-03 — Infrastructure assets have no condition decay; the day-90 inspection has zero risk on a healthy ditch

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
  only wears `state.structures` and manure-storage facilities (day % 30 === 0,
  −0.5pt). `advanceInfrastructureNight`
  (`src/farmbench/engine/infrastructure-assets.ts` 3379–3520) only rolls a
  failure that subtracts 15, never a routine wear. The inspection risk formula
  `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` (line 1089) therefore
  yields `0` for a new ditch at 100% condition inspected exactly on day 90.
- **What happens:** The declared property ("the ditch is decaying physical
  state") does not exist: condition only falls on a failure or weather/flood
  event. A ditch registered at 100% and inspected on its due day can never fail,
  so the annual inspection loop is optional and value-free, and the "condition"
  the prompt asks an agent to watch never drifts except after an already-bad
  event.
- **Fix:** Add a Night wear pass for infrastructure assets (e.g. a per-kind
  monthly decrement in `advanceInfrastructureNight` or a sibling
  `infrastructureWearNight` called from `runNightAutomations` before the failure
  roll), and make `inspectInfrastructureAsset` still own detection. Keep
  weather/flood as the large shocks.
- **Regression scenarios:**
  - *Positive:* a fresh ditch on day 1 has condition < 100 after 12 months of
    Night ticks and a non-zero inspection risk at day 90.
  - *Negative:* a repaired condition-100 ditch must not be re-written below its
    repair value in the same tick.

## DITCH-04 — `field.infrastructureServiceFactor` is persisted but has no live reader

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates`
  (261–289) writes `field.infrastructureServiceFactor` and
  `field.drainage.assetServiceFactor`. The only read of the general factor is the
  writer's own equality check (line 277). A repository-wide search finds no
  consumer of `field.infrastructureServiceFactor`.
  `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`
  reads only `field.drainage.assetServiceFactor` (line 275).
- **What happens:** On an untiled field a degraded or failed ditch has no
  persisted service consequence beyond the coarse `failed` block: the general
  derate is written but never consumed by agronomy, yield, trafficability or
  observation. The prompt's "resolved: fieldInfrastructureServiceFactor persists
  a general field derate" is only a state write, not a live effect.
- **Fix:** Make a real consumer read
  `fieldInfrastructureServiceFactor(state, fieldId)` (for example
  `drainageTrafficabilityGain`, the waterlogging/yield path in
  `agronomy-field-weather.ts`, or the field status projection), or delete the
  seam so it is not mis-read as an implemented effect.
- **Regression scenarios:**
  - *Positive:* failing a scoped ditch degrades an untiled field's trafficability
    or yield factor (a persisted numeric factor changes) without needing tile.
  - *Negative:* a healthy ditch and an absent ditch must produce the same factor
    (bit-identical opening state).

## DITCH-05 — Healthy ditch provides no positive service; registration is a pure liability (economic)

- **Severity:** Medium (economic).
- **Evidence class:** `source-verified` (arithmetic), `runtime-probed`: no.
- **Where:** `src/farmbench/engine/infrastructure-service.ts#infrastructureKindFactor`
  (195–206) returns 1 when no matching asset exists (line ~198), and
  `drainageAssetServiceFactor` (212–228) multiplies per-kind factors over an
  empty list to 1. `infrastructureRegistrationCostCents('ditch')` returns
  100,000c (66–77); the register handler sets
  `repairCostCents = round(100,000 × 0.15) = 15,000c`. There is no yield,
  trafficability or water-conveyance uplift for a healthy asset; the only
  effect is a future `failed` block/derate. `dispose_infrastructure_asset`
  removes it for no cash.
- **What happens:** A rational agent's optimal policy is to never register a
  ditch (pay 100,000c for zero service) and, if one exists or fails, to either
  repair at 15,000c or dispose for free rather than hold the asset. There is no
  positive benefit to set against cost in a 365-day budget — the "ditch" has no
  productive service, only self-inflicted risk.
- **Fix:** Give a healthy ditch a positive, persisted service (e.g. a drainage
  coefficient base, a trafficability/open-window improvement, or a field-access
  gate that exists only when a ditch asset is present), or make registration
  free/paid-by-scenario and document that the asset is a pure risk token.
  Otherwise state clearly that registering a ditch is economically dominated.
- **Regression scenarios:**
  - *Positive:* a healthy registered ditch produces a measurable improvement in
    the field's drainage/trafficability over the same field with no ditch, and
    the economics can be compared on a fixed seed over 365 days.
  - *Negative:* with the asset absent the opening state must stay bit-identical
    (factor 1).

## DITCH-06 — Re-inspecting a failed asset can return `OK` with `failed:false` while state stays failed

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
  returns `{ state, asset, failed }` where `failed = draw < risk` (line ~1095)
  rather than the persisted flag. `src/farmbench/tools/registry/infrastructure.ts`
  (line 303) maps `result.failed ? 'INSPECTION_DEFECT' : 'OK'`. When the asset is
  already `failed` and the draw misses, `newlyFailed` is false (no double
  penalty, correct) but the response says `failed:false` while
  `result.asset.failed` is `true`.
- **What happens:** An agent that re-inspects a failed ditch can receive `OK`
  with `{ failed: false }`; the state it observes through
  `get_infrastructure_status` still shows `failed:true`. Contradictory signal
  and a wasted round.
- **Fix:** Return `failed: asset.failed === true` (or `existing.failed === true`)
  from the engine, or refuse inspection of a failed asset with a specific
  `PRECONDITION_FAILED` naming `repair_infrastructure_asset`; never return `OK`
  without a state change.
- **Regression scenarios:**
  - *Positive:* inspecting a failed asset returns `INSPECTION_DEFECT` or a
    precondition; the persisted `failed` is unchanged and no second −15 applies.
  - *Negative:* inspecting a healthy asset with a passing draw returns `OK` and
    updates only `lastInspectedDay`/`lastInspectedYearIndex`.

## DITCH-07 — `get_infrastructure_status.daysUntilDue` is not year-aware and contradicts `overdueDays`

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts` (line 459) computes
  `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)` while
  `overdueDays: infrastructureOverdueDays(state, asset)` uses the year-aware
  clock. The asset-watch projection uses the correct
  `infrastructureDaysUntilDue` (observe-views.ts ~3700). Also a ditch registered
  on day > 90 has `origin = registeredYearIndex = current year`, so
  `overdueDays = day − 90` immediately after registration (no first-year grace).
- **What happens:** On year 2, day 10, a missed year-1 inspection yields
  `overdueDays = 285` and `daysUntilDue = 80` at the same time. An agent
  following `daysUntilDue` believes it is 80 days early while the status is in
  fact 285 days overdue and accruing 0.002 risk/night.
- **Fix:** Use `infrastructureDaysUntilDue(state, asset)` in
  `get_infrastructure_status`; decide whether a newly registered asset's first
  due date is the next occurrence of `dueDay` or the published day, and document
  it.
- **Regression scenarios:**
  - *Positive:* a never-inspected ditch on year-2 day 10 reports negative
    `daysUntilDue` equal to `−overdueDays`.
  - *Negative:* a freshly inspected asset on its due day reports 0 overdue and
    +365 days until the next due date.

## DITCH-08 — Advertised `asset_id` alias is ignored; camelCase `workOrderId` is ignored by repair

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/tools/registry.ts` `REQUIRED_TOOL_ARGS` (lines 598–601)
    declares `['assetId', 'asset_id']` for
    `register_infrastructure_asset`, `inspect_infrastructure_asset`,
    `repair_infrastructure_asset` and `protect_flood_assets`;
    `withRequiredArgs`/`withDeclaredRequiredArgs` add `asset_id` to the provider
    schema and an `anyOf` required clause.
  - `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` has no
    `asset_id → assetId` entry, and `normalizeToolArgKeys` iterates only that
    table, so `asset_id` is never mirrored.
  - Handlers read only `stringArg(input, 'assetId')`
    (`src/farmbench/tools/registry/infrastructure.ts` lines 162, 287, 337, 948,
    1263).
  - For the repair work-order argument the handler reads only snake cases
    (`stringArgAny(input, 'work_order_id', 'order_id')`, line 346), while
    `aliasExpandedSchema` admits `workOrderId`/`orderId` (alias table lines
    282–283) but `normalizeToolArgKeys` mirrors snake→camel, not camel→snake.
- **What happens:** `asset_id` passes schema validation and then: register
  silently falls back to `${kind}-${clock.day}` as the id; inspect/repair return
  `UNKNOWN_ID` with an empty `assetId`; protect returns `VALIDATION_ERROR`.
  `workOrderId` on repair passes validation, is not seen by the handler, and
  silently falls through to the **cash** repair branch.
- **Fix:** Add `asset_id: 'assetId'` to `TOOL_ARG_ALIASES`
  (and `order_id`/`work_order_id` are already mapped; read both spellings or
  mirror camel→snake for these two handler paths). Remove the orphan
  `asset_id` alternative if not intended. Add a boundary test per tool.
- **Regression scenarios:**
  - *Positive:* `register_infrastructure_asset { kind:'ditch', asset_id:'D-1' }`
    creates asset id `D-1`; `repair_infrastructure_asset { assetId, workOrderId }`
    uses the construct claim and posts no cash.
  - *Negative:* a bad id (`asset_id:'missing'`) must fail `UNKNOWN_ID` without
    changing state.

## DITCH-09 — `dispose_infrastructure_asset` leaves a stale field service derate

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts`
  `dispose_infrastructure_asset` (1249–1307) returns the asset list filtered
  without calling `applyInfrastructureServiceDerates`. That seam also early
  returns when the asset list is empty
  (`src/farmbench/engine/infrastructure-service.ts` line 265), so the persisted
  `field.drainage.assetServiceFactor` / `field.infrastructureServiceFactor` can
  never be cleared once the last asset is removed.
- **What happens:** Disposing (or selling) a failed ditch leaves the field's
  drainage coefficient derated by 0.45–0.55 permanently, even though the asset
  no longer exists.
- **Fix:** Call `applyInfrastructureServiceDerates` on the post-removal state and
  make the seam recompute when the list is empty (or reset the two field fields
  to 1).
- **Regression scenarios:**
  - *Positive:* fail a ditch, dispose it, assert
    `field.drainage.assetServiceFactor === 1` and
    `effectiveDrainageCoefficientMmPerDay` returns the design value.
  - *Negative:* a disposed asset must drop from NAV and inventory without
    posting cash.

## DITCH-10 — Storm alert write-down excludes infrastructure asset loss

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  (1495–1645) accumulates `writeDownCents` only for `state.structures`; the
  notice message (line ~1637) prints `${writeDownCents}c write-down` even when
  `damagedAssetIds` is non-empty.
- **What happens:** A storm that damages only a ditch reports "0c write-down"
  while NAV has actually fallen via the asset condition write-down.
- **Fix:** Compute the asset write-down (`basisBefore − basisAfter` through the
  same `infrastructureAssetNavValueCents` or a dedicated helper) and include it
  in the notice and returned `writeDownCents`, or label the two figures
  separately.
- **Regression scenarios:**
  - *Positive:* damage a ditch only with severity 1; the notice reports a
    non-zero write-down equal to the NAV delta.
  - *Negative:* a storm on a farm with no assets keeps the existing message.

## DITCH-11 — Construct repair keeps the same-year failure-notice suppression stamp

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction`
  (1241–1332) destructures only `failed/failedYearIndex/failedDay` from the
  asset and spreads the rest, so `lastFailureNoticeYearIndex` and
  `lastDueNoticeYearIndex` survive (unlike `repairInfrastructureAsset`, which
  calls `withoutNoticeStamps`).
- **What happens:** A ditch restored by construct and re-failed in the same year
  produces no second `INFRASTRUCTURE_FAILED` notice (the 1/year stamp remains).
- **Fix:** Use `withoutNoticeStamps(existing)` in
  `applyInfrastructureConstruction` when the restore clears `failed`.
- **Regression scenarios:**
  - *Positive:* construct restore → same-year re-failure emits the failure
    notice.
  - *Negative:* two failures in one year after a direct repair still emit once.

## DITCH-12 — Pasture assignment blocks on any failed asset kind, not just fence/gate

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/housing.ts#validatePastureAssignment`
  (589–600) calls `failedInfrastructureKinds(state, fieldId)` without filtering
  to `fence`/`gate`. `failedInfrastructureKinds` returns every failed kind
  scoped to the field or unscoped.
- **What happens:** A failed ditch (or an unscoped failed barn/silo) blocks
  pasture assignment with `PASTURE_ASSET_FAILED`, even though the documented
  gate is fence/gate. Over-broad refusal; the "enabling tool" still points at
  repair, so it is recoverable but misleading.
- **Fix:** Filter the result to `fence`/`gate` in `validatePastureAssignment`.
- **Regression scenarios:**
  - *Positive:* a failed ditch does not block `assign_pasture`; a failed fence
    does.
  - *Negative:* a failed gate still refuses.

## DITCH-13 — Inspection RNG draw is not year-scoped

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
  (line ~1097) calls
  `uniform(seed, 'machinery', state.clock.day, 'infrastructure:${assetId}', 0)`.
  The day coordinate is the day-of-year only; `state.clock.yearIndex` is not in
  the key. Night uses `infrastructure-night:${yearIndex}:${asset.id}` with the
  year included.
- **What happens:** Inspecting the same asset on the same day-of-year in a later
  year yields the identical draw, so a deterministic "always fail on day 90"
  pattern can repeat across years instead of a fresh roll.
- **Fix:** Fold the year into the phase string
  (`infrastructure:${yearIndex}:${assetId}`).
- **Regression scenarios:**
  - *Positive:* two years' same-day draws differ for a fixed seed.
  - *Negative:* identical inputs at the same year/day stay deterministic.

## DITCH-14 — Test/doc drift around infrastructure observations and NAV

- **Severity:** Low.
- **Evidence class:** `source-verified` (current tree) and `committed-artifact`
  (the tests were not executed).
- **Where:**
  - `tests/infrastructure-observation.test.ts` asserts
    `infrastructureView.assets` rows **without** `daysUntilDue`, while
    `src/farmbench/engine/observe-views.ts#projectInfrastructureView` always
    includes `daysUntilDue` (line ~4095). The test will not match the current
    projection.
  - `tests/unit/asset-fixes-infrastructure.test.ts` expects
    `infrastructureAssetNavCents({ ...asset, failed: true }) === 0`, while
    `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents`
    subtracts one `repairCostCents` step from the condition-scaled basis (and
    `tests/unit/crossfixes-scoring-scheduler.test.ts` asserts that step). The
    two committed tests disagree.
  - `src/farmbench/engine/infrastructure-assets.ts` line 1335 has a stray
    doc comment ("True when a failed asset blocks field work...") above
    `failedInfrastructureCount`.
  - `lat.md/tool-catalog.md` has no infrastructure group; only
    `lat.md/tool-plumbing.md` names `infrastructureToolEntries`.
- **What happens:** A reader trusting the docs or the stale tests sees a
  different observation row shape and a different failed-NAV rule than the
  engine implements.
- **Fix:** Align the stale assertions with `daysUntilDue` and the one-step
  write-down (or update the code if the 0 assertion is the intended policy);
  move the stray doc comment onto
  `infrastructureBlocksField`/`infrastructureFieldGate`; add a short
  infrastructure group entry to `tool-catalog.md`.
- **Regression scenarios:**
  - *Positive:* the observation assertion includes `daysUntilDue`; the NAV test
    asserts `round(basis × condition/100) − repairCostCents`.
  - *Negative:* a failed asset at condition 100 still writes down by exactly
    `repairCostCents`.

---

## Not a finding (verified present)

- Single registry entry per infrastructure tool; no placeholder or shadow
  registration; `TOOL_BY_NAME` asserts name uniqueness.
- `INFRASTRUCTURE_ASSET_KINDS` includes `ditch`; `infrastructureDueDay('ditch') === 90`;
  registration forces `dueDay` and `conditionPct: 100` and echoes caller-forged
  values; duplicate ids and the 100-asset cap are refused; `assertInfrastructureState`
  enforces 1–365 day, 0–100 condition, ≤100 assets, unique ids and paired dates.
- Night failure formula (`min(0.9, ((100−condition)/100)×0.2 + overdue×0.002)`),
  inspection formula, `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE`
  notices with `enablingTool` and `failedAssetIds`, and once-per-year suppression.
- `infrastructureBlocksField` and `infrastructureFieldGate` block the field and
  name ids/kinds/`repair_infrastructure_asset`; the block clears on repair.
- `repairInfrastructureAsset` (condition 100, failed false, cash repair),
  `applyInfrastructureConstruction` (idempotent on work order id, +10 capped,
  once/year), `clearLinkedStorageFailure`, `CONSTRUCT_CONDITION_GAIN_PCT = 10`.
- `applyStructureWeatherDamage` (40% cap), `applyFloodAssetExposure` (15% base
  + ≤10% runoff bonus), `STRUCTURE_DAMAGE_EVENT_IDS` wired in
  `src/farmbench/engine/events.ts`.
- Single NAV pricer; failure writes NAV down once; repair restores; audit bucket
  not double-counted; invariants gate.


---

## Implementation status (2026-01-01)

Every finding below is **Implemented and verified** by a targeted regression
test in `tests/unit/ditch-entity-readiness.test.ts` (22 tests, all passing) or
by an existing committed test re-run in this pass. No finding is blocked.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| DITCH-01 | High | Implemented and verified | `src/farmbench/engine/scheduler/index.ts#orderBlockedByInfrastructure` (exported; exempts `effectData.kind === 'construct_infrastructure'`), used by the order gate, queued gate and pause/resume paths | `DITCH-01` tests: construct bypasses the block, till stays blocked with `FIELD_BLOCKED_BY_DITCH` naming `repair_infrastructure_asset` |
| DITCH-02 | Medium | Implemented and verified | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` calls `applyInfrastructureConstruction`; `infrastructure-assets.ts#applyInfrastructureConstruction` emits `INFRASTRUCTURE_CONSTRUCTED`; `repair_infrastructure_asset` keeps the explicit claim branch (idempotent on work-order id) | `DITCH-02` test: completion gains exactly 10 once, emits the notice, second completion grants nothing |
| DITCH-03 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_MONTHLY_WEAR_PCT` (0.5) applied in `advanceInfrastructureNight` on the 30-day cadence for healthy assets | `DITCH-03` tests: 12 monthly Night ticks leave condition < 100; a repaired condition-100 ditch is not rewritten in the same call |
| DITCH-04 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` already persisted `field.infrastructureServiceFactor`; `src/farmbench/engine/agronomy.ts` physical-quality fold now consumes it (bounded to `1 + FIELD_INFRASTRUCTURE_SERVICE_UPLIFT`) | `DITCH-04/05` tests: healthy 1.05, failed 0.45, persisted on the field, `infrastructureServiceFactor` 0 for the failed ditch |
| DITCH-05 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts#FIELD_INFRASTRUCTURE_SERVICE_UPLIFT` (0.05) applied by `fieldInfrastructureServiceFactor` when a drainage asset is healthy | `DITCH-04/05` test: absent = exactly 1, healthy ditch = 1.05 (positive service, registration is no longer a pure liability) |
| DITCH-06 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` returns `failed: asset.failed === true`; the tool maps it to `INSPECTION_DEFECT` | `DITCH-06` test: re-inspection of a failed ditch returns `INSPECTION_DEFECT`, `failed:true`, no second −15 |
| DITCH-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` now reports `daysUntilDue: infrastructureDaysUntilDue(state, asset)`; `infrastructureDaysUntilDue` no longer returns `-0` | `DITCH-07` tests: year-2 day 10 reports `overdueDays 285` and `daysUntilDue -285`; due day reports 0 |
| DITCH-08 | Medium | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` — repair reads `workOrderId`/`work_order_id`/`orderId`/`order_id`, and register/inspect/repair/protect/dispose read `assetId`/`asset_id`; repair schema declares both spellings; `registry-types.ts#TOOL_ARG_ALIASES` maps `asset_id` (present) | `DITCH-08` tests: `asset_id` registers the requested id; camelCase `workOrderId` claims the construct repair with no cash posted; unknown `workOrderId` returns `PRECONDITION_FAILED` instead of falling through to the cash branch |
| DITCH-09 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts#dispose_infrastructure_asset` calls `applyInfrastructureServiceDerates`; `infrastructure-service.ts#applyInfrastructureServiceDerates` no longer early-returns when the inventory is empty if a field still carries a stale factor | `DITCH-09` test: disposing a failed ditch restores the field factor to 1 |
| DITCH-10 | Low | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` computes `assetWriteDownCents` through `infrastructureAssetNavCents` and prints both figures in the `STRUCTURE_STORM_DAMAGE` notice | `DITCH-10` test: ditch-only storm reports its exact NAV delta |
| DITCH-11 | Low | Implemented and verified | `infrastructure-assets.ts#applyInfrastructureConstruction` restores through `withoutNoticeStamps(existing)` | `DITCH-11` test: a construct-restored ditch drops `lastFailureNoticeYearIndex` |
| DITCH-12 | Low | Implemented and verified | `src/farmbench/engine/housing.ts#validatePastureAssignment` filters `failedInfrastructureKinds` to `fence`/`gate` | `DITCH-12` tests: failed ditch does not block pasture; failed fence still returns `PASTURE_ASSET_FAILED` |
| DITCH-13 | Low | Implemented and verified | `infrastructure-assets.ts#inspectInfrastructureAsset` draw phase is `infrastructure:${yearIndex}:${assetId}` | `DITCH-13` test: the same day/asset draws differently in a later crop year |
| DITCH-14 | Low | Implemented and verified | Stray doc comment removed and placed on `infrastructureBlocksField`; `lat.md/tool-catalog.md` gained an `Infrastructure` group section; `lat.md/tests/unit-entity-readiness.md` gained the `ditch-entity-readiness` spec; stale assertions in `tests/unit/asset-fixes-infrastructure.test.ts` and `tests/infrastructure-observation.test.ts` aligned with the current projection/pricer | `DITCH-14` tests: observation row carries `daysUntilDue`; failed ditch NAV = `100_000 − repairCostCents`; `tests/infrastructure-observation.test.ts` 5/5 pass |

### Intentional behavior changes

- `get_infrastructure_status.daysUntilDue` is now signed and year-aware
  (negative when overdue, `0` instead of `-0` on the exact due day); it matches
  `overdueDays` across a New Year boundary.
- `repair_infrastructure_asset` accepts the advertised camelCase/snake_case
  spellings (`workOrderId`/`work_order_id`/`orderId`/`order_id`,
  `assetId`/`asset_id`); an unknown work-order spelling now refuses with
  `PRECONDITION_FAILED` rather than silently falling through to the cash repair.
- A healthy drainage asset confers a positive field service uplift
  (`FIELD_INFRASTRUCTURE_SERVICE_UPLIFT = 0.05`), consumed by agronomy, and a
  failed one derates the field; a farm with no drainage asset stays at 1.

### Environment note on `lat check`

`lat check` scans only git-tracked source files (`git ls-files --stage`), and
`.git` is read-only in this sandbox, so the new
`tests/unit/ditch-entity-readiness.test.ts` cannot be staged and its `@lat`
mention is not yet visible — the only diagnostic attributable to this work is
the `requires a code mention` line for the new
`lat.md/tests/unit-entity-readiness.md#ditch-entity-readiness` section. The
same run reports 326 pre-existing diagnostics from other in-flight work; the
new `lat.md/tool-catalog.md#Infrastructure` section produced none.
