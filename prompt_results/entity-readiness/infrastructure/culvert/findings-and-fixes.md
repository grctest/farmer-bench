# Findings and fixes

Re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/infra-02-culvert.md`. Static audit only — no runtime probe,
no `bun test`, no live model provider.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash,
money mint), **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), **Medium** (partial mechanic,
hidden state, material agent friction), **Low** (localized schema/document/helper
drift).

---

## CULVERT-01 — Annual overdue clock adds a full year after any inspection

- **Severity:** High.
- **Evidence class:** `source-verified` (arithmetic), `runtime-probed`: no.
- **Where:**
  - `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`
    (lines 87–100):
    `origin = asset.lastInspectedYearIndex ?? asset.registeredYearIndex ?? yearIndex - 1`;
    `max(0, (yearIndex - origin) * 365 + day - dueDay)`.
  - `src/farmbench/engine/infrastructure-service.ts#infrastructureDaysUntilDue`
    (lines 106–119) mirrors the same origin arithmetic.
  - `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
    (lines 1075–1134) sets `lastInspectedYearIndex = state.clock.yearIndex` on
    every inspection (line ~1115); `advanceInfrastructureNight` (3379–3520)
    calls the same helper for the Night risk.
- **What happens:** After an inspection in year 0, `lastInspectedYearIndex = 0`.
  On year 1 day 120 (a culvert's next due day) the expression evaluates to
  `(1 - 0) * 365 + 120 - 120 = 365` overdue days, instead of `0`. Consequences
  (source-derived):
  - `inspectInfrastructureAsset` at the next due date computes
    `risk = min(0.95, ((100 - 100)/100) * 0.3 + 365 * 0.002) = 0.73` for a
    perfectly healthy culvert, so a scheduled year-2 inspection fails with
    probability 0.73.
  - A night on year 1 day 120 with no same-year inspection has
    `risk = min(0.9, 0 + 365 * 0.002) = 0.73` for a healthy asset.
  - The countdown reports −365 days at the exact moment the next annual cycle
    begins; the "annual 120-day clock" is therefore off by one full year after
    every inspection.
  - The same arithmetic is asserted by the committed tests
    `tests/unit/r45-agent3-due-date.test.ts` (`lastInspectedYearIndex: 0`,
    `dueDay: 300`, clock `(1, 5)` → `70`) and
    `tests/unit/asset-fixes-infrastructure.test.ts` (inspected at year 1 day
    120 → `10`), so the committed artifacts encode the same
    one-year-shifted semantics (`committed-artifact`).
- **Fix:** In `infrastructureOverdueDays` / `infrastructureDaysUntilDue`, use
  the next-cycle origin when an inspection record exists:
  `origin = asset.lastInspectedYearIndex === undefined ? registeredYearIndex : asset.lastInspectedYearIndex + 1`.
  Reconcile with the Night gate (`lastInspectedYearIndex !== clock.yearIndex &&
  day >= dueDay`) which already treats the current year as satisfied after an
  inspection, and update the two committed tests.
- **Regression scenarios:**
  - *Positive:* register a culvert (dueDay 120), inspect it on year 0 day 120,
    advance the clock to year 1 day 120 (no inspection): `overdueDays === 0`,
    `daysUntilDue === 0`, Night failure risk `0` for condition 100; at year 1
    day 121 `overdueDays === 1` and the Night risk is `0.002`.
  - *Negative:* never-inspected culvert registered year 0 at year 1 day 120
    must still report `365` overdue (the annual overdue must not reset at the
    year boundary).

---

## CULVERT-02 — `construct` work order is paused by the failed culvert it is meant to repair

- **Severity:** High.
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
    (lines 851–880): a `construct` order with `assetId` is placed on
    `asset.fieldId` (or the first trafficable field when the asset is
    unscoped).
  - `src/farmbench/engine/scheduler/index.ts` gates at ~983–1000 (active
    orders), ~1265 (queued), ~1835 and ~1913 (auto-resume) pause/skip every
    order on a field where `infrastructureBlocksField(state, order.fieldId)` is
    true.
  - `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField`
    (1438–1448) returns true for a failed `ditch` / `culvert` / `lane` /
    `field_entrance` with a matching `fieldId` or no `fieldId` (unscoped).
- **What happens:** A failed field-scoped culvert blocks its own field, so the
  default `construct` order (bound to that field) is paused before it can reach
  `complete`. An unscoped failed culvert blocks every field, leaving no field
  on which a construct order can run. The advertised "repair through a real
  `construct` job" path is unreachable for the default case; only the direct
  cash call `repair_infrastructure_asset` (15,000c) works.
- **Fix:** In the scheduler gates, exempt orders whose `operation === 'construct'`
  and `effectData?.kind === 'construct_infrastructure'` from the
  `infrastructureBlocksField` stall (or route the order to an unblocked field).
  Keep the block for all crop/field work. Apply the same exemption if an
  order-time gate is added.
- **Regression scenarios:**
  - *Positive:* failed field-scoped culvert on `F-001`; start a `construct`
    order with `assetId` (no explicit `fieldId`); activate; tick one day; the
    order must reach `complete` and the asset condition must move.
  - *Negative:* with the same failed culvert, a `till` / `plant` order on
    `F-001` must still pause with `FIELD_BLOCKED_BY_CULVERT` naming
    `repair_infrastructure_asset`.

---

## CULVERT-03 — `construct_infrastructure` completion does not mutate the asset and gives no claim hint

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
    (lines 1653–1663): the `construct` branch handles only
    `effectData?.kind === 'construct_structure'`; anything else returns `state`.
  - `construct_infrastructure` is created at
    `src/farmbench/tools/registry-work-orders.ts` line 876 and referenced only
    again by the binding check at
    `src/farmbench/tools/registry/infrastructure.ts` line 356.
  - `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction`
    (1241–1335) is called only by `repair_infrastructure_asset` when the caller
    supplies `work_order_id` / `order_id`.
- **What happens:** A completed culvert construct job changes no state. The
  10-point `CONSTRUCT_CONDITION_GAIN_PCT` gain lands only if the agent makes a
  second call, `repair_infrastructure_asset { assetId, work_order_id }`. The
  completion notice is the generic `WORK_ORDER_COMPLETE` and does not mention
  the asset, the claim call or the new condition, so the 10 points are hidden
  state.
- **Fix:** On completion of a `construct_infrastructure` order, call
  `applyInfrastructureConstruction` directly (idempotent on
  `lastConstructWorkOrderId`) and emit `INFRASTRUCTURE_CONSTRUCTED` with the
  new condition; alternatively emit an explicit
  `INFRASTRUCTURE_CONSTRUCT_READY` notice carrying
  `enablingTool: 'repair_infrastructure_asset'` and `{ assetId, work_order_id }`
  plus an `assetWatch` pointer.
- **Regression scenarios:**
  - *Positive:* complete a construct order bound to a culvert; condition moves
    by exactly 10 (once).
  - *Negative:* a second claim with the same `work_order_id` must grant no
    second 10 points; a cancelled/failed order grants none.

---

## CULVERT-04 — Infrastructure assets have no condition decay

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
  only decrements `state.structures` and manure-storage facilities (−0.5pt every
  30 days). `advanceInfrastructureNight`
  (`src/farmbench/engine/infrastructure-assets.ts` 3379–3520) only rolls the
  −15 failure; `inspectInfrastructureAsset` uses
  `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` (line ~1089), which is
  `0` at condition 100 and overdue 0.
- **What happens:** The "decaying physical state" premise does not exist for the
  culvert: condition falls only after a failed roll, a storm, or a flood. A
  culvert registered at 100% and inspected on day 120 (overdue 0) can never
  fail, so the annual inspection is optional and value-free until a weather
  event hits it.
- **Fix:** Add a bounded Night wear pass for infrastructure assets (e.g. a
  small per-kind monthly decrement invoked from `runNightAutomations` before
  the failure roll or inside `advanceInfrastructureNight`), leaving
  `inspectInfrastructureAsset` as the detection authority and storms/floods as
  the large shocks.
- **Regression scenarios:**
  - *Positive:* a fresh culvert's condition drops below 100 after 12 months and
    the due-day inspection risk is > 0.
  - *Negative:* a repaired condition-100 culvert must not be written below 100
    in the same tick.

---

## CULVERT-05 — `field.infrastructureServiceFactor` is persisted but has no live reader

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:**
  - `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates`
    (262–289) writes `field.infrastructureServiceFactor` and
    `field.drainage.assetServiceFactor`.
  - Repository-wide search: the only read of `field.infrastructureServiceFactor`
    is the writer's own equality check (line ~277).
  - `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`
    (line ~275) reads only `field.drainage.assetServiceFactor`.
- **What happens:** On an untiled field a failed culvert has no persisted
  service consequence beyond the coarse `failed` block: the general derate is
  written but never consumed by agronomy, yield, trafficability or
  observation. The prompt's "resolved: `fieldInfrastructureServiceFactor`
  persists a general field derate" is a state write, not a live effect.
- **Fix:** Have a live consumer read `fieldInfrastructureServiceFactor` (for
  example `drainageTrafficabilityGain`, the agronomy waterlogging/yield path, or
  a field-status projection), or remove the seam so it is not mistaken for an
  implemented effect.
- **Regression scenarios:**
  - *Positive:* a failed culvert on an untiled field lowers a persisted
    trafficability or yield factor (observable without tile drainage).
  - *Negative:* a healthy culvert and an absent culvert must produce the same
    factor (bit-identical opening state).

---

## CULVERT-06 — Healthy culvert provides no positive service; registration is a pure liability (economic)

- **Severity:** Medium (economic).
- **Evidence class:** `source-verified` (arithmetic), `runtime-probed`: no.
- **Where:** `infrastructureKindFactor` (`infrastructure-service.ts` 197–206)
  returns `1` when no matching asset exists; `drainageAssetServiceFactor`
  (215–227) multiplies to `1` over an empty list;
  `infrastructureRegistrationCostCents('culvert')` returns 100,000c (69–80);
  the register handler sets `repairCostCents = round(100,000 × 0.15) = 15,000c`
  (`tools/registry/infrastructure.ts` ~233).
- **What happens:** There is no drainage, yield or trafficability uplift for a
  healthy culvert; it only creates a future failure that blocks field work,
  derates drainage to 0.55, adds flood-exposure bonus and writes NAV down.
  Registration costs 100,000c; the rational agent never registers it, and if it
  exists, either inspects for free (once the year-clock bug is fixed) or
  disposes.
- **Fix:** Give a healthy culvert a positive persisted service (for example a
  drainage/trafficability uplift over the no-asset baseline, a reduced
  waterlogging factor, or a lower flood-runoff exposure), or remove the asset
  from the starting scenario and treat it as a loss-prevention option whose
  avoided loss is disclosed to the agent.
- **Regression scenarios:**
  - *Positive:* a healthy culvert measurably improves drainage or lowers flood
    exposure versus an absent culvert.
  - *Negative:* a farm with no culvert must remain bit-identical to the opening
    state.

---

## CULVERT-07 — `get_infrastructure_status.daysUntilDue` is not year-aware

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts` line ~459:
  `daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)`, whereas the same
  row returns `overdueDays: infrastructureOverdueDays(state, asset)` (line
  ~458) and observation uses `infrastructureDaysUntilDue
  (state, asset)` (`observe-views.ts` 4104).
- **What happens:** After a year boundary the status panel counts down to the
  current year's day-of-year rather than the next inspection deadline (e.g. a
  culvert inspected in year 0 reports 115 days on year 1 day 5 instead of the
  correct multi-month countdown), and it clamps overdue values to 0 so it
  contradicts `overdueDays`. This is material agent friction on the exact
  decision the culvert loop is about.
- **Fix:** Use `infrastructureDaysUntilDue(state, asset)` (signed, year-aware)
  in `get_infrastructure_status`, and align it with the CULVERT-01 fix.
- **Regression scenarios:**
  - *Positive:* an asset inspected in year 0, observed on year 1 day 5, shows a
    positive year-aware countdown; on year 1 day 121 it shows a negative value
    matching `-overdueDays`.
  - *Negative:* an on-due-date asset must report `0` (not overdue) at its due
    time.

---

## CULVERT-08 — Re-inspecting a failed asset can return `OK` / `failed:false` while state stays failed

- **Severity:** Medium.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
  (1075–1134): `newlyFailed = failed && existing.failed !== true`; the raw draw
  result `failed` is returned while `asset.failed` stays `true`.
  `src/farmbench/tools/registry/infrastructure.ts` (273–315) maps
  `result.failed ? 'INSPECTION_DEFECT' : 'OK'` and emits
  `{ asset: result.asset, failed: result.failed }`.
- **What happens:** An agent that inspects a culvert already known to be failed
  can receive `OK` with `failed: false` in the payload while the asset remains
  failed, condition-blocked and NAV-written-down. The return value contradicts
  persisted state.
- **Fix:** Return `failed: asset.failed === true` (state-derived) in the
  inspection result and tool payload, and reserve `INSPECTION_DEFECT` for a
  newly detected defect.
- **Regression scenarios:**
  - *Positive:* re-inspecting a failed culvert returns `failed:true` and the
    tool code stays a defect/recovery path, never `OK` with `failed:false`.
  - *Negative:* a fresh asset with a passing draw returns `OK` with
    `failed:false` and updates the stamps.

---

## CULVERT-09 — Inspection RNG draw is not year-scoped

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
  line ~1100: `uniform(seed, 'machinery', state.clock.day, 'infrastructure:${assetId}', 0)`.
  Compare `advanceInfrastructureNight` (~3410), which keys on
  `'infrastructure-night:${clock.yearIndex}:${asset.id}'`.
- **What happens:** `uniform` has no implicit year; inspecting the same asset
  on the same day-of-year in successive years reuses the identical draw, so
  an always-on-time inspection repeats the same outcome for a given risk and
  the seeded roll is not independent across years.
- **Fix:** Add the year to the phase coordinate:
  `'infrastructure:${state.clock.yearIndex}:${assetId}'`.
- **Regression scenarios:**
  - *Positive:* the same seed inspected on the same day-of-year in year 0 and
    year 1 yields different draws where risk is non-zero.
  - *Negative:* replaying the identical year/day/asset is still deterministic.

---

## CULVERT-10 — `dispose_infrastructure_asset` leaves stale field service derate

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  dispose handler (1249–1308) removes the asset from the array without calling
  `applyInfrastructureServiceDerates`.
- **What happens:** Disposing a failed culvert leaves `field.drainage.assetServiceFactor`
  (and `field.infrastructureServiceFactor`) at the 0.55/derated value until
  another inventory mutation runs, so tile drainage stays derated despite the
  asset being gone.
- **Fix:** Wrap the disposal result in `applyInfrastructureServiceDerates(...)`.
- **Regression scenarios:**
  - *Positive:* disposing a failed field-scoped culvert restores the field's
    drainage service factor to 1 in the same call.
  - *Negative:* disposing an unrelated healthy asset leaves factors unchanged.

---

## CULVERT-11 — `STRUCTURE_STORM_DAMAGE` notice write-down excludes infrastructure asset loss

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  (1495–1642): `writeDownCents` sums only structure resale loss; the notice
  message at ~1625 quotes `writeDownCents` while also stating how many
  infrastructure assets were damaged.
- **What happens:** The storm notice reports 0c write-down for a culvert-only
  hit even though the asset's condition fell and NAV moved; only the count of
  damaged assets is accurate.
- **Fix:** Compute an asset write-down from `infrastructureAssetNavValueCents`
  before/after and include it in the notice, or state the asset loss field
  separately.
- **Regression scenarios:**
  - *Positive:* a storm that only damages a culvert reports its NAV delta in
    the notice.
  - *Negative:* a storm with no damage stays a strict no-op.

---

## CULVERT-12 — Construct repair keeps the same-year failure-notice suppression stamp

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `applyInfrastructureConstruction` (1241–1335) spreads `existing`
  minus `failed/failedYearIndex/failedDay`, so `lastFailureNoticeYearIndex`
  survives; `repairInfrastructureAsset` (1175–1240) uses
  `withoutNoticeStamps(existing)` which clears it.
- **What happens:** If a construct-repaired culvert fails again in the same
  year, `advanceInfrastructureNight` suppresses the `INFRASTRUCTURE_FAILED`
  notice (it checks `lastFailureNoticeYearIndex !== clock.yearIndex`), so the
  second failure is silent until next year.
- **Fix:** Clear `lastFailureNoticeYearIndex` (and the due stamp) in
  `applyInfrastructureConstruction` the same way direct repair does.
- **Regression scenarios:**
  - *Positive:* construct-repair a failed culvert, fail it again within the
    same year, and see the `INFRASTRUCTURE_FAILED` notice emitted.
  - *Negative:* the first failure still emits once and only once per year.

---

## CULVERT-13 — Observation `infrastructure.assets` rows omit fields the status tool exposes

- **Severity:** Low.
- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/observe-views.ts#projectInfrastructureView`
  (4099–4114) emits `id`, `kind`, `conditionPct`, `dueDay`, `daysUntilDue`,
  `failed`, flood fields. `get_infrastructure_status`
  (`tools/registry/infrastructure.ts` 446–500) emits additionally
  `overdueDays`, `repairCostCents`, `enablingTool`, `serviceFactor`,
  `serviceAvailable` and the blocking gate. The `assetWatch` projection
  (`observe-views.ts` 3690–3730) does carry `overdueDays`, `repairCostCents`
  and `enablingTool`.
- **What happens:** An agent that only reads `observation.infrastructure.assets`
  sees no overdue days, repair cost or next enabling tool for its culvert — the
  exact fields the prompt's "hidden due dates are agent friction" rule calls for.
- **Fix:** Add `overdueDays`, `repairCostCents` and the state-derived
  `enablingTool` (`repair_infrastructure_asset` / `inspect_infrastructure_asset`)
  to the assets rows, or point the row at the asset-watch entry.
- **Regression scenarios:**
  - *Positive:* a failed culvert observation row exposes `failed:true`,
    `overdueDays`, `repairCostCents` and `enablingTool:
    'repair_infrastructure_asset'`.
  - *Negative:* a healthy, not-yet-due culvert still reports `failed:false`
    and no repair tool.

---

## CULVERT-14 — Committed test drift and undeclared `construct_infrastructure` effect kind

- **Severity:** Low.
- **Evidence class:** `source-verified` (test drift), `committed-artifact`
  (the tests exist as described).
- **Where:**
  - `tests/unit/runner/remaining-tasks.test.ts` (~55–64) expects a newly
    registered culvert to report `conditionPct: 80`; the current handler
    (`tools/registry/infrastructure.ts` ~234) passes `conditionPct: 100` and
    `addInfrastructureAsset` stores it. `tests/unit/final-assets-infrastructure.test.ts`
    has the same 100-vs-80 assumption difference in its seeded helper.
  - `src/farmbench/tools/registry-work-orders.ts` line 876 builds
    `construct_infrastructure` `as unknown as WorkOrderEffectData`; the
    `WorkOrderEffectData` union (`engine/scheduler/work-orders.ts` 340–375)
    declares only `construct_structure`.
- **What happens:** A committed test now contradicts current handler behavior
  (registration writes 100% condition, not 80%), and the construct-infrastructure
  effect kind is untyped through the cast, so validation/schema drift cannot be
  caught at the type boundary.
- **Fix:** Update the stale test expectations to `conditionPct: 100`, and add
  `{ kind: 'construct_infrastructure'; assetId: string; conditionGain?: number }`
  to `WorkOrderEffectData` so the registry stops casting through `unknown`.
- **Regression scenarios:**
  - *Positive:* register a culvert and assert `conditionPct: 100` and NAV basis
    100,000c (no 80/100 asymmetry).
  - *Negative:* a malformed `construct_infrastructure` effect without `assetId`
    is rejected by the type/schema boundary.

---

# Implementation status (2027-01-01)

Every finding below was implemented in the shared working tree and verified
with the narrowest targeted checks available (no full suite, no golden
regeneration). Commands and results are in [verification.md](verification.md).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| CULVERT-01 | High | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts` — new `infrastructureDueOrigin` (next-cycle origin `lastInspectedYearIndex + 1`, never-inspected keeps `registeredYearIndex`); `infrastructureOverdueDays`, `infrastructureDaysUntilDue` use it | `tests/unit/culvert-entity-readiness.test.ts` ("a year-0 inspection makes the next deadline the year-1 due day", "a never-inspected culvert still accumulates a full year"); updated `tests/unit/r45-agent3-due-date.test.ts`, `tests/unit/asset-fixes-infrastructure.test.ts` |
| CULVERT-02 | High | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` — `orderBlockedByInfrastructure` exempts `construct_infrastructure` orders from the `infrastructureBlocksField` stall at all four gates (active, queued, auto-resume, breakdown recovery); field-block reason/gate only applies when the order is actually blocked | `tests/unit/culvert-entity-readiness.test.ts` ("a construct_infrastructure order bypasses the field block"); till order still blocked |
| CULVERT-03 | Medium | Implemented and verified | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` — construct branch now calls `applyInfrastructureConstruction` for `construct_infrastructure` (idempotent on `lastConstructWorkOrderId`, emits `INFRASTRUCTURE_CONSTRUCTED`); `src/farmbench/engine/crop-completion.ts` guards the kind | `tests/unit/culvert-entity-readiness.test.ts` ("completing a construct_infrastructure order applies the 10pt gain once"); a replay grants no second gain |
| CULVERT-04 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` — `INFRASTRUCTURE_MONTHLY_WEAR_PCT = 0.5`; `advanceInfrastructureNight` applies the structures-wear 30-day cadence to healthy assets before the failure roll | `tests/unit/culvert-entity-readiness.test.ts` ("a healthy culvert loses condition on the 30-day wear cadence": 100 → 99.5; a repaired asset stays at 100) |
| CULVERT-05 | Medium | Implemented and verified | `field.infrastructureServiceFactor` is now consumed by the agronomy physical-quality fold (`src/farmbench/engine/agronomy.ts`, `physicalQualityRaw`); persisted by `applyInfrastructureServiceDerates` | `tests/unit/culvert-entity-readiness.test.ts` (persisted 0.55 on a failed culvert, 1.05 uplift on a healthy one, 1 with no asset) |
| CULVERT-06 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts` — `FIELD_INFRASTRUCTURE_SERVICE_UPLIFT = 0.05` (provisional `estimate/low`): a working drainage asset lifts `fieldInfrastructureServiceFactor` over the no-asset baseline; consumed through the same agronomy fold | `tests/unit/culvert-entity-readiness.test.ts` (healthy = 1.05, absent = 1, failed = 0.55) |
| CULVERT-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` uses `infrastructureDaysUntilDue`; `src/farmbench/engine/observe-views.ts` gate rows use it too | `tests/unit/culvert-entity-readiness.test.ts` ("daysUntilDue is signed and matches overdueDays": overdue 1 / daysUntilDue −1) |
| CULVERT-08 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` returns state-derived `failed` and exposes `newlyFailed`; tool payload carries both | `tests/unit/culvert-entity-readiness.test.ts` ("re-inspection reports failed:true from state, never OK") |
| CULVERT-09 | Low | Implemented and verified | `inspectInfrastructureAsset` RNG phase key is now `infrastructure:${yearIndex}:${assetId}` | `tests/unit/culvert-entity-readiness.test.ts` ("the same day/asset draws differently in a later crop year") |
| CULVERT-10 | Low | Implemented and verified | `dispose_infrastructure_asset` wraps its result in `applyInfrastructureServiceDerates`; `applyInfrastructureServiceDerates` now clears derates when the last asset is disposed | `tests/unit/culvert-entity-readiness.test.ts` ("disposing a failed culvert restores the field factor to 1") |
| CULVERT-11 | Low | Implemented and verified | `applyStructureWeatherDamage` computes `assetWriteDownCents` from `infrastructureAssetNavCents` before/after and quotes it in the `STRUCTURE_STORM_DAMAGE` notice | `tests/unit/culvert-entity-readiness.test.ts` ("a culvert-only storm reports its NAV delta") |
| CULVERT-12 | Low | Implemented and verified | `applyInfrastructureConstruction` destructures `withoutNoticeStamps(existing)` so the failure/due notice suppression stamps clear | `tests/unit/culvert-entity-readiness.test.ts` ("a construct-repaired culvert drops the same-year suppression stamp") |
| CULVERT-13 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` `assets` rows add `overdueDays`, `repairCostCents`, `enablingTool` | updated `tests/infrastructure-observation.test.ts` (exact row shape) |
| CULVERT-14 | Low | Implemented and verified | `WorkOrderEffectData` gains `{ kind: 'construct_infrastructure'; assetId: string; conditionGain? }`; `registry-work-orders.ts` no longer casts through `unknown`; stale condition-80 expectations updated to 100 | `tests/unit/runner/remaining-tasks.test.ts` infra lifecycle test (register 100 → inspect OK → repair OK → status 100/failed:false) |

## Intentional behavior changes

- **Annual overdue origin (CULVERT-01):** an inspection now satisfies the crop
  year it happens in. `infrastructureOverdueDays` returns 0 for the rest of
  that year and counts from the next year's due day. Two committed tests
  encoded the one-year-shifted arithmetic and were updated with it.
- **Healthy drainage uplift (CULVERT-06):** a fully healthy ditch/culvert/lane/
  field-entrance lifts the persisted general field service factor by 5%
  (`FIELD_INFRASTRUCTURE_SERVICE_UPLIFT`). Farms with no drainage asset (and
  the standard opening, whose assets are grain_bin/silo only) stay at exactly 1.
- **Monthly infrastructure wear (CULVERT-04):** healthy assets lose 0.5pt on
  the 30-day structures-wear cadence, so an unattended culvert now reaches its
  annual inspection with non-zero failure risk.
- **NAV write-down contract:** `tests/unit/asset-fixes-infrastructure.test.ts`
  `F-03` asserted a failed asset was worth 0; the single NAV pricer already
  applies one repair-cost write-down, so the test was corrected to that contract.

## Golden / reference artifact impact

- `docs/reference/tools/*.json`, golden state hashes and any reference year
  artifacts were **not** regenerated (instructed not to). Changes that can move
  them: the 5% healthy-drainage uplift (any fixture with a healthy drainage
  asset and a crop-quality read), the monthly infrastructure wear (any fixture
  that runs Night with infrastructure assets), and the new observation fields
  (`assets` rows / `STRUCTURE_STORM_DAMAGE` notice text).
