# Findings and fixes

Re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/infra-04-field-entrance.md`. Static audit only — no runtime
probe, no `bun test`, no full check chain and no live model provider.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash,
money mint), **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), **Medium** (partial mechanic,
hidden state, material agent friction), **Low** (localized schema/document/helper
drift).

---

## FE-01 — Annual overdue clock adds a full year after any inspection

- **Severity:** High.
- **Evidence class:** `source-verified` (arithmetic), `runtime-probed`: no.
- **Where:**
  - `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`
    (85–99):
    `origin = asset.lastInspectedYearIndex ?? asset.registeredYearIndex ?? yearIndex - 1`;
    `max(0, (yearIndex - origin) * 365 + day - dueDay)`.
  - `src/farmbench/engine/infrastructure-service.ts#infrastructureDaysUntilDue`
    (104–116) mirrors the same origin arithmetic.
  - `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
    (1075–1134) sets `lastInspectedYearIndex = state.clock.yearIndex` on every
    inspection (~1102–1105); `advanceInfrastructureNight` (3379–3520) calls the
    same helper for the Night risk.
- **What happens:** After an inspection in year 0, `lastInspectedYearIndex = 0`.
  On year 1 day 180 (a field_entrance's next due day) the expression evaluates
  to `(1 - 0) * 365 + 180 - 180 = 365` overdue days instead of `0`.
  Source-derived consequences:
  - `inspectInfrastructureAsset` on year 1 day 180 computes
    `risk = min(0.95, ((100 - 100)/100) * 0.3 + 365 * 0.002) = 0.73` for a
    perfectly healthy entrance, so a scheduled inspection fails with probability
    0.73.
  - A Night roll on year 1 day 180 with no same-year inspection computes
    `risk = min(0.9, 0 + 365 * 0.002) = 0.73`.
  - The countdown reports 365 days overdue at the exact start of the next annual
    cycle, and year 2 compounds again.
  - The committed tests `tests/unit/r45-agent3-due-date.test.ts` and
    `tests/unit/asset-fixes-infrastructure.test.ts` encode the shifted
    semantics (`committed-artifact`), not proof of intent.
- **Fix:** In `infrastructureOverdueDays` / `infrastructureDaysUntilDue`, use
  the next-cycle origin when an inspection record exists:
  `origin = asset.lastInspectedYearIndex === undefined ? registeredYearIndex : asset.lastInspectedYearIndex + 1`.
  Reconcile with `advanceInfrastructureNight` (which already treats the current
  year as satisfied after an inspection), and update the two tests above.
- **Regression scenarios:**
  - *Positive:* register a field_entrance (dueDay 180), inspect it on year 0
    day 180, advance the clock to year 1 day 180 (no inspection):
    `overdueDays === 0`, `daysUntilDue === 0`, Night failure risk `0` at
    condition 100; at year 1 day 181 `overdueDays === 1`, risk `0.002`.
  - *Negative:* a never-inspected entrance registered year 0 must still report
    `365` overdue at year 1 day 180 (the annual overdue must not reset at the
    year boundary).

---

## FE-02 — A failed field_entrance blocks the `construct` work order meant to repair it

- **Severity:** High.
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
    (~851–905): a `construct` order with `assetId` is placed on `asset.fieldId`
    (or the first trafficable field when the asset is unscoped).
  - `src/farmbench/engine/scheduler/index.ts` gates at 982–1005 (active),
    1240–1270 (queued), 1835 and 1913 (auto-resume) pause/skip every order on
    a field where `infrastructureBlocksField(state, order.fieldId)` is true.
  - `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField`
    (1438–1448) returns true for a failed `ditch` / `culvert` / `lane` /
    `field_entrance` with a matching `fieldId` or no `fieldId`.
- **What happens:** A failed field-scoped entrance blocks its own field, so the
  default `construct` order (bound to that field) is paused before it can reach
  `complete`. An unscoped failed entrance blocks every field, leaving no field
  on which a construct order can run. The advertised "restore condition through
  a real construct job" path is unreachable for the default case; only the
  direct cash call `repair_infrastructure_asset` (15,000c) works.
- **Fix:** In the scheduler gates, exempt orders whose `operation === 'construct'`
  and `effectData?.kind === 'construct_infrastructure'` from the
  `infrastructureBlocksField` stall (or route the order to an unblocked field).
  Keep the block for all crop/field work.
- **Regression scenarios:**
  - *Positive:* failed field-scoped entrance on `F-001`; start a `construct`
    order with `assetId` (no explicit `fieldId`); activate; tick one day; the
    order reaches `complete` and the asset condition moves.
  - *Negative:* with the same failed entrance, a `till` / `plant` order on
    `F-001` must still pause with `FIELD_BLOCKED_BY_FIELD_ENTRANCE` naming
    `repair_infrastructure_asset`.

---

## FE-03 — `construct_infrastructure` completion does not mutate the asset and gives no claim hint

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
    (1653–1663): the `construct` branch handles only
    `effectData?.kind === 'construct_structure'`; anything else returns `state`.
  - `construct_infrastructure` is created at
    `src/farmbench/tools/registry-work-orders.ts` (~876) and referenced only
    again by the binding check at
    `src/farmbench/tools/registry/infrastructure.ts` (~356).
  - `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction`
    (1241–1335) is called only by `repair_infrastructure_asset` when the caller
    supplies `work_order_id` / `order_id`.
- **What happens:** A completed construct job changes no state. The 10-point
  `CONSTRUCT_CONDITION_GAIN_PCT` gain lands only if the agent makes a second
  call, `repair_infrastructure_asset { assetId, work_order_id }`. Completion
  emits the generic `WORK_ORDER_COMPLETE` notice and does not mention the asset,
  the claim call or the new condition, so the 10 points are hidden state.
- **Fix:** On completion of a `construct_infrastructure` order, call
  `applyInfrastructureConstruction` directly (idempotent on
  `lastConstructWorkOrderId`) and emit `INFRASTRUCTURE_CONSTRUCTED` with the new
  condition; alternatively emit an explicit `INFRASTRUCTURE_CONSTRUCT_READY`
  notice carrying `enablingTool: 'repair_infrastructure_asset'` and
  `{ assetId, work_order_id }` plus an `assetWatch` pointer.
- **Regression scenarios:**
  - *Positive:* complete a construct order bound to a field_entrance; condition
    moves by exactly 10 (once).
  - *Negative:* a second claim with the same `work_order_id` grants no second
    10 points; a cancelled/failed order grants none.

---

## FE-04 — Infrastructure assets have no condition decay

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
  decrements only `state.structures` and manure-storage facilities (−0.5pt every
  30 days). `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`
  (3379–3520) only rolls the −15 failure; `inspectInfrastructureAsset` uses
  `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` (`~1088–1091`), which is
  `0` at condition 100 and overdue 0.
- **What happens:** The "decaying physical state" premise does not exist for the
  field_entrance: condition falls only after a failed roll, a storm, or a flood.
  An entrance registered at 100% and inspected on day 180 (overdue 0) can never
  fail from inspection, so the annual inspection is optional and value-free
  until a weather event hits it.
- **Fix:** Add a bounded Night wear pass for infrastructure assets (e.g. a
  small per-kind monthly decrement invoked from `runNightAutomations` before the
  failure roll or inside `advanceInfrastructureNight`), leaving
  `inspectInfrastructureAsset` as the detection authority and storms/floods as
  the large shocks.
- **Regression scenarios:**
  - *Positive:* a fresh entrance's condition drops below 100 after 12 months and
    the due-day inspection risk is > 0.
  - *Negative:* a repaired condition-100 entrance must not be written below 100
    in the same tick.

---

## FE-05 — `field.infrastructureServiceFactor` is persisted but has no live reader

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates`
    (262–289) writes `field.infrastructureServiceFactor` and
    `field.drainage.assetServiceFactor`.
  - Repository-wide search: the only read of `field.infrastructureServiceFactor`
    is the writer's own equality check (~277).
  - `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`
    (~275) reads only `field.drainage.assetServiceFactor`.
- **What happens:** On an untiled field a failed field_entrance has no persisted
  service consequence beyond the coarse `failed` block: the general derate is
  written but never consumed by agronomy, yield, trafficability or observation.
  The prompt's "resolved: `fieldInfrastructureServiceFactor` persists a general
  field derate" is a state write, not a live effect.
- **Fix:** Have a live consumer read `fieldInfrastructureServiceFactor` (for
  example `drainageTrafficabilityGain`, the agronomy waterlogging/yield path, or
  a field-status projection), or remove the seam so it is not mistaken for an
  implemented effect.
- **Regression scenarios:**
  - *Positive:* a failed field_entrance on an untiled field lowers a persisted
    trafficability or yield factor (observable without tile drainage).
  - *Negative:* a healthy entrance and an absent entrance must produce the same
    factor (bit-identical opening state).

---

## FE-06 — A healthy field_entrance provides no positive service; registration is a pure liability (economic)

- **Severity:** Medium (economic).
- **Evidence class:** `source-verified` (arithmetic), `runtime-probed`: no.
- **Where:** `infrastructureKindFactor` (`infrastructure-service.ts` 197–206)
  returns `1` when no matching asset exists; `drainageAssetServiceFactor`
  (215–227) multiplies to `1` over an empty list;
  `infrastructureRegistrationCostCents('field_entrance')` returns 100,000c
  (69–80); the register handler sets `repairCostCents = round(100,000 × 0.15) =
  15,000c` (`tools/registry/infrastructure.ts` ~233); no opening scenario seeds
  a `field_entrance`.
- **What happens:** There is no access, yield, drainage or trafficability uplift
  for a healthy entrance; it only creates a future failure that blocks field
  work, derates drainage on tiled fields to 0.8 and writes NAV down. Registration
  costs 100,000c and disposal pays no cash. The rational agent never registers
  it, and if one exists, disposes (or keeps it repaired at 15,000c per failure).
- **Fix:** Give a healthy field_entrance a positive persisted service (for
  example a lane-access/trafficability factor over the no-asset baseline, a
  reduced waterlogging or a lower flood-runoff exposure), or treat it as a
  loss-prevention option whose avoided loss is disclosed to the agent (e.g. a
  seeded scenario with a damaged lane/entrance and a repair decision).
- **Regression scenarios:**
  - *Positive:* a healthy field_entrance measurably improves access or lowers
    flood exposure versus an absent entrance.
  - *Negative:* a farm with no field_entrance must remain bit-identical to the
    opening state.

---

## FE-07 — Queued work orders on a blocked field are silently skipped

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/scheduler/index.ts` 1240–1270: in the queued
  dispatch loop, `if (field === undefined || (!field.trafficable && !trafficOverrideFor(order)) || infrastructureBlocksField(state, order.fieldId)) { continue; }`.
  Compare the active-order path at 982–1005, which pauses with a specific
  `FIELD_BLOCKED_BY_FIELD_ENTRANCE` notice and `enablingTool`.
- **What happens:** A field work order created while a failed entrance blocks
  the field is accepted as `queued` and skipped on every dispatch pass with no
  pause, reason, notice or rejection. The agent only sees the block by reading
  `get_infrastructure_status` or the observation asset watch, not from the
  order response. This is material friction on the exact loop of this entity.
- **Fix:** In the queued dispatch path (and at order creation), either pause the
  order with the same structured reason and `FIELD_BLOCKED_BY_*` notice, or
  reject creation with the gate code and `enablingTool`. Alternatively, emit one
  deduplicated block notice per blocked queued order per day.
- **Regression scenarios:**
  - *Positive:* with a failed field-scoped entrance, `start_work_order` on the
    field returns the block code (or the queued order receives a pause notice)
    naming `repair_infrastructure_asset`; after repair the order dispatches.
  - *Negative:* an order on an unblocked field must not pause and must not
    receive a block notice.

---

## FE-08 — Re-inspecting a failed field_entrance can return `OK` / `failed:false`

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
  (1075–1134): `newlyFailed = failed && existing.failed !== true`; the raw draw
  result `failed` is returned while `asset.failed` stays `true`.
  `src/farmbench/tools/registry/infrastructure.ts` (273–315) maps
  `result.failed ? 'INSPECTION_DEFECT' : 'OK'` and emits
  `{ asset: result.asset, failed: result.failed }`.
- **What happens:** An agent that inspects an entrance already known to be failed
  can receive `OK` with `failed: false` in the payload while the asset remains
  failed, field-blocked and NAV-written-down. The return value contradicts
  persisted state.
- **Fix:** Return `failed: asset.failed === true` (state-derived) in the
  inspection result and tool payload, and reserve `INSPECTION_DEFECT` for a
  newly detected defect.
- **Regression scenarios:**
  - *Positive:* re-inspecting a failed entrance returns `failed:true` and the
    tool code stays a defect/recovery path, never `OK` with `failed:false`.
  - *Negative:* a fresh entrance with a passing draw returns `OK` with
    `failed:false`.

---

## FE-09 — `get_infrastructure_status.daysUntilDue` is not year-aware

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts` ~459:
  `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)`, whereas the same
  row returns `overdueDays: infrastructureOverdueDays(state, asset)` (~458) and
  observation uses `infrastructureDaysUntilDue(state, asset)`
  (`observe-views.ts` 4104).
- **What happens:** After a year boundary the status panel counts down to the
  current year's day-of-year rather than the next inspection deadline, and it
  clamps overdue values to 0 so it contradicts `overdueDays`. On year 1 day 5 a
  field_entrance inspected in year 0 reports 175 days instead of the correct
  countdown to the next deadline (and is already flagged overdue by the other
  field).
- **Fix:** Return `infrastructureDaysUntilDue(state, asset)` from
  `get_infrastructure_status` and drop the day-of-year subtraction / clamp.
- **Regression scenarios:**
  - *Positive:* `daysUntilDue` in the status row equals the observation
    `assetWatch` value on both sides of the New Year boundary.
  - *Negative:* an asset past its annual due day reports a negative
    `daysUntilDue` consistent with `overdueDays`.

---

## FE-10 — Inspection RNG draw is not year-scoped

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
  ~1100: `uniform(seed, 'machinery', state.clock.day, 'infrastructure:${assetId}', 0)`.
  Compare `advanceInfrastructureNight` (~3410), which keys on
  `'infrastructure-night:${clock.yearIndex}:${asset.id}'`.
- **What happens:** `uniform` has no implicit year; inspecting the same asset on
  the same day-of-year in successive years reuses the identical draw, so an
  always-on-time inspection repeats the same outcome for a given risk and the
  seeded roll is not independent across years.
- **Fix:** Add the year to the phase coordinate:
  `'infrastructure:${state.clock.yearIndex}:${assetId}'`.
- **Regression scenarios:**
  - *Positive:* the same seed inspected on the same day-of-year in year 0 and
    year 1 yields different draws where risk is non-zero.
  - *Negative:* replaying the identical year/day/asset is still deterministic.

---

## FE-11 — `dispose_infrastructure_asset` leaves a stale field service derate

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  dispose handler (~1261–1305) removes the asset from the array without calling
  `applyInfrastructureServiceDerates`.
- **What happens:** Disposing a failed field_entrance leaves
  `field.drainage.assetServiceFactor` (and `field.infrastructureServiceFactor`)
  at the derated value until another inventory mutation runs, so tile drainage
  stays derated despite the asset being gone.
- **Fix:** Wrap the disposal result in `applyInfrastructureServiceDerates(...)`.
- **Regression scenarios:**
  - *Positive:* disposing a failed field-scoped entrance restores the field's
    drainage service factor to 1 in the same call.
  - *Negative:* disposing an unrelated healthy asset leaves factors unchanged.

---

## FE-12 — Construct restoration keeps the same-year failure-notice stamp

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `applyInfrastructureConstruction` (1241–1335) spreads `existing`
  minus `failed/failedYearIndex/failedDay`, so `lastFailureNoticeYearIndex`
  survives; `repairInfrastructureAsset` (1175–1238) uses
  `withoutNoticeStamps(existing)` which clears it.
- **What happens:** If a construct-repaired entrance fails again in the same
  year, `advanceInfrastructureNight` suppresses the `INFRASTRUCTURE_FAILED`
  notice (it checks `lastFailureNoticeYearIndex !== clock.yearIndex`), so the
  second failure is silent until next year.
- **Fix:** Clear `lastFailureNoticeYearIndex` (and the due stamp) in
  `applyInfrastructureConstruction` the same way direct repair does.
- **Regression scenarios:**
  - *Positive:* construct-repair a failed entrance, fail it again within the
    same year, and see the `INFRASTRUCTURE_FAILED` notice emitted.
  - *Negative:* the first failure still emits once and only once per year.

---

## FE-13 — `STRUCTURE_STORM_DAMAGE` notice write-down excludes infrastructure asset loss

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  (1495–1634): `writeDownCents` sums only structure resale loss; the notice
  message at ~1625 quotes `writeDownCents` while also stating how many
  infrastructure assets were damaged.
- **What happens:** The storm notice reports 0c write-down for a field_entrance
  hit even though the asset's condition fell and NAV moved; only the count of
  damaged assets is accurate.
- **Fix:** Compute an asset write-down from `infrastructureAssetNavValueCents`
  before/after and include it in the notice, or state the asset loss field
  separately.
- **Regression scenarios:**
  - *Positive:* a storm that only damages a field_entrance reports its NAV delta
    in the notice.
  - *Negative:* a storm with no damage stays a strict no-op.

---

## FE-14 — Observation `infrastructure.assets` rows omit fields the status tool exposes

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/observe-views.ts#projectInfrastructureView`
  (4099–4116) emits `id`, `kind`, `conditionPct`, `dueDay`, `daysUntilDue`,
  `failed`, flood fields. `get_infrastructure_status`
  (`tools/registry/infrastructure.ts` 446–500) additionally emits
  `overdueDays`, `repairCostCents`, `enablingTool`, `serviceFactor`,
  `serviceAvailable` and the blocking gate (the `assetWatch` row does carry
  `overdueDays`, `repairCostCents`, `enablingTool`).
- **What happens:** An agent that reads only `observation.infrastructure.assets`
  sees no overdue days, repair cost or next enabling tool for its entrance; the
  required information is in the sibling `assetWatch` slice, so the observation
  is incomplete rather than absent.
- **Fix:** Add `overdueDays`, `repairCostCents` and the state-derived enabling
  tool / blocked flag to the `infrastructure.assets` projection, or delete the
  duplicated slice in favour of `assetWatch`.
- **Regression scenarios:**
  - *Positive:* an observation `infrastructure.assets` row for a failed entrance
    includes `overdueDays`, `repairCostCents` and `enablingTool`.
  - *Negative:* a healthy, non-overdue entrance keeps the same field set and
    reports `enablingTool: null`.

---

## FE-15 — Default registration id collides on same-day registrations

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts` ~162:
  `const id = stringArg(input, 'assetId') || `${kind}-${state.clock.day}`;` and
  `addInfrastructureAsset` throws `duplicate infrastructure asset …` (894–896),
  caught and returned as `VALIDATION_ERROR`.
- **What happens:** Registering two field_entrances for two fields on the same
  day without explicit `assetId` values fails on the second call with a generic
  duplicate-id message, even though the requested inventory is valid. The agent
  must discover that it has to supply a unique id.
- **Fix:** Derive the default id from a sequence (or include the field scope),
  matching `nextLeaseSequenceId`, or return a `DUPLICATE_ID` code naming
  `assetId` as the enabling argument.
- **Regression scenarios:**
  - *Positive:* two same-day field_entrance registrations without explicit ids
    both succeed with distinct ids.
  - *Negative:* two explicit duplicate ids are still refused with no cash moved.

---

## FE-16 — Flood exposure can exceed the published 15% cap via runoff bonus

- **Severity:** Low (documentation/contract drift).
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/engine/infrastructure-assets.ts#MAX_FLOOD_EXPOSURE_DAMAGE_PCT`
    = 15 (133) and `#FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` = 10 (136).
  - `applyFloodAssetExposure` (1940–2150): `exposurePctFor` = clamp to
    `MAX_FLOOD_EXPOSURE_DAMAGE_PCT + FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` (25) of
    `damagePct + floodRunoffExposureBonusPct(state, fieldId)`.
- **What happens:** The prompt/documentation claims flood exposure is capped at
  `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15`. A field_entrance whose field carries
  drainage runoff stamps can lose up to 25%. The constant is the base cap, not
  the total cap; the code is internally consistent with its own extra-budget
  constant but the published invariant is misleading.
- **Fix:** Document the composite cap (15 base + 10 runoff) next to the
  constant and in `lat.md`, or expose one `MAX_TOTAL_FLOOD_DAMAGE_PCT = 25`
  constant that `applyFloodAssetExposure` reads.
- **Regression scenarios:**
  - *Positive:* a flood on a field with runoff stamps caps total asset loss at
    25 and never above.
  - *Negative:* a flood on a field without runoff stamps caps at 15.

---

## Non-findings (verified present)

- `field_entrance` is registered once in `INFRASTRUCTURE_ASSET_KINDS`, with
  per-kind due day 180 and a 100,000c engine registration basis.
- `inspectInfrastructureAsset` uses the exact risk formula, the seeded
  `machinery` stream and the `infrastructure:<id>` coordinate, and applies the
  −15 loss only on the first failure.
- `advanceInfrastructureNight` is live from `runNightAutomations` on the Night
  phase, applies the exact Night risk and emits `INFRASTRUCTURE_FAILED`,
  `INFRASTRUCTURE_FAILED_FIELD_ENTRANCE` and `INFRASTRUCTURE_INSPECTION_DUE`
  with enabling tools.
- `infrastructureBlocksField` blocks a matching or unscoped failed entrance and
  clears on repair; `infrastructureFieldGate` names ids/kinds/scope/tool.
- `repair_infrastructure_asset` restores condition 100/`failed:false`, charges
  the recorded cost once, and validates the construct work-order binding.
- Storm damage is capped at 40 and flood base at 15; both feed the same
  condition/failure/service gates and are idempotent per event.
- NAV prices the entrance once in the `structures` bucket and restores on
  repair; `FAILED_BIN_SPOILAGE_STEP = 0.25` and storage spoilage are correctly
  out of scope for this kind.
- `assertInfrastructureState` is wired into the invariant hub and the state
  fields round-trip through canonical JSON.

---

## Implementation status (2026-01-01)

All sixteen findings were re-checked against the current tree and verified with
targeted tests in
`tests/unit/field-entrance-entity-readiness.test.ts` (20 tests, all passing) plus
the existing `tests/unit/r45-agent3-due-date.test.ts` and
`tests/unit/ditch-entity-readiness.test.ts` (25 tests, all passing). Every
finding is **Implemented and verified**.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| FE-01 | High | Implemented and verified | `engine/infrastructure-service.ts` — `infrastructureDueOrigin`, `infrastructureOverdueDays`, `infrastructureDaysUntilDue` now use the next-cycle origin after an inspection | FE-01 tests (`field-entrance-entity-readiness.test.ts`); `r45-agent3-due-date.test.ts` (3 tests) |
| FE-02 | High | Implemented and verified | `engine/scheduler/index.ts` — `orderBlockedByInfrastructure` exempts `construct_infrastructure` orders from the field block (all four gate sites use it) | FE-02 test; `ditch-entity-readiness.test.ts` DITCH-01 |
| FE-03 | Medium | Implemented and verified | `engine/crop-operations.ts#applyFieldOperationCompletion` calls `applyInfrastructureConstruction` for `construct_infrastructure`; completion emits `INFRASTRUCTURE_CONSTRUCTED` | FE-03 test |
| FE-04 | Medium | Implemented and verified | `engine/infrastructure-assets.ts#advanceInfrastructureNight` applies `INFRASTRUCTURE_MONTHLY_WEAR_PCT` on the 30-day cadence | FE-04 tests |
| FE-05 | Medium | Implemented and verified | `engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` uplift + `engine/agronomy.ts` reads `field.infrastructureServiceFactor` into the physical-quality fold | FE-05/FE-06 tests |
| FE-06 | Medium (economic) | Implemented and verified | `FIELD_INFRASTRUCTURE_SERVICE_UPLIFT = 0.05` gives a healthy entrance a persisted positive agronomy uplift; `dispose_infrastructure_asset` now posts salvage proceeds | FE-05/FE-06 tests |
| FE-07 | Medium | Implemented and verified | `tools/registry-work-orders.ts#createOperationWorkOrder` refuses a blocked-field booking with `FIELD_BLOCKED_BY_FIELD_ENTRANCE` + `enablingTool`; `engine/scheduler/index.ts` queued dispatch emits a deduplicated block notice instead of silently skipping | FE-07 tests (both booking refusal and queued notice) |
| FE-08 | Medium | Implemented and verified | `engine/infrastructure-assets.ts#inspectInfrastructureAsset` returns state-derived `failed: asset.failed === true` | FE-08 test |
| FE-09 | Low | Implemented and verified | `tools/registry/infrastructure.ts` `get_infrastructure_status` uses `infrastructureDaysUntilDue` | FE-09 test |
| FE-10 | Low | Implemented and verified | `inspectInfrastructureAsset` draw coordinate is year-scoped (`infrastructure:<yearIndex>:<assetId>`) | FE-10 test |
| FE-11 | Low | Implemented and verified | `dispose_infrastructure_asset` wraps the removal in `applyInfrastructureServiceDerates` | FE-11 test |
| FE-12 | Low | Implemented and verified | `applyInfrastructureConstruction` spreads `withoutNoticeStamps(existing)` | FE-12 test |
| FE-13 | Low | Implemented and verified | `applyStructureWeatherDamage` computes `assetWriteDownCents` and quotes it in the notice; infrastructure-only storms emit `INFRASTRUCTURE_STORM_DAMAGE` | FE-13 test |
| FE-14 | Low | Implemented and verified | `engine/observe-views.ts#projectInfrastructureView` `assets` rows now carry `overdueDays`, `repairCostCents`, `enablingTool` | FE-09/FE-14 test |
| FE-15 | Low | Implemented and verified | `register_infrastructure_asset` derives an unused sequence-suffixed default id | FE-15 test |
| FE-16 | Low | Implemented and verified | `applyFloodAssetExposure` caps total exposure at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (15), no longer adding the runoff bonus over the cap | FE-16 test |

### Intentional behaviour changes

- A failed `field_entrance` no longer blocks a `construct` order bound to that
  asset, and a field booking on a blocked field is refused at creation with the
  same gate code the scheduler already used for active orders.
- A healthy drainage asset (including `field_entrance`) confers a bounded +5%
  agronomy service uplift; an absent asset leaves `field.infrastructureServiceFactor`
  at 1 (bit-identical no-asset baseline).
- Infrastructure assets now wear 0.5pt on the 30-day cadence, so the annual
  inspection has a real failure risk at condition 100.
- The storm notice now carries `assetWriteDownCents` for infrastructure damage,
  and the infrastructure-only storm emits `INFRASTRUCTURE_STORM_DAMAGE`.
- `dispose_infrastructure_asset` now posts condition-priced salvage proceeds to
  cash (previously no cash moved), so disposal is no longer a pure write-off.

### Verification commands

- `bun test tests/unit/field-entrance-entity-readiness.test.ts` — 20 pass / 0 fail.
- `bun test tests/unit/r45-agent3-due-date.test.ts tests/unit/ditch-entity-readiness.test.ts` — 25 pass / 0 fail.
- `bun test tests/unit/backlog-r7-work-orders.test.ts` — 2 pass / 0 fail.
- `bunx biome check` on the touched files — 0 errors (5 pre-existing warnings).
- `bunx lat check` — new section clean (pre-existing repo errors unchanged).
- Golden/reference artifacts: no hash regeneration was run; the due-day and
  wear behaviour changes may make reference/golden artifacts stale
  (`docs/reference/**`, golden canary) and are NOT regenerated in this change.

### Environment note on `lat check`

`lat check` scans only git-tracked source files (`git ls-files --stage`), and the
new `tests/unit/field-entrance-entity-readiness.test.ts` is untracked in this
workspace (`.git` is read-only). The only diagnostic attributable to this pass
is that untracked test file's `@lat` mention (`requires a code mention`), the
same limitation reported by the parallel ditch worker. The new
`lat.md/tests/unit-entity-readiness.md#field-entrance-entity-readiness` section
is otherwise clean; the 328 pre-existing repo diagnostics are unchanged.
