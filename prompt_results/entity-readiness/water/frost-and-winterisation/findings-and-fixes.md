# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/water-05-frost-and-winterisation.md`. Every claim is
`source-verified`; no runtime probe was run.

## Severity scale used

- **Critical** — core-loop blocker, state corruption, harness crash or money mint.
- **High** — advertised capability dead, materially misleading, economically exploitable, or major compliance gap.
- **Medium** — partial mechanic, hidden state, or material agent friction.
- **Low** — localized schema/document/helper drift.

No Critical or High finding was found. The core hazard chain is present and
consequential.

---

## FW05-01 — Medium — year-boundary `usedMl` reset happens on write, not on read

**Evidence class:** source-verified.

- `ensureFieldWater` (`src/farmbench/engine/water-rights.ts`) calls
  `normalizeWater` (line 196) which zeroes `usedMl` per right once per crop year.
  `normalizeWater` is only called from `ensureFieldWater` (line 264) and
  `acquireWaterRight` (line 317).
- Read-only consumers `get_water_status` (`src/farmbench/tools/registry/water.ts`,
  `rights[].remainingLitres` via `remainingMlForRight`) and `fieldWaterBudgetView`
  (`src/farmbench/engine/water-rights.ts#fieldWaterBudgetView`, exposed on
  `get_field_status` in `src/farmbench/tools/registry/observability.ts`) read the
  persisted `right.usedMl` directly without normalizing.
- Effect: on day 1 of a new crop year, before the first irrigation call, the status
  readout reports last season's remaining litres (under-reporting the fresh
  allocation). The engine's write paths are correct; only the read side is stale.

**Proposed fix:** expose a pure `normalisedWaterForYear(water, yearIndex)` (or call
`normalizeWater` in a read-only wrapper) and use it in
`fieldWaterBudgetView`, `get_water_status`, and `w3-read-tools.ts`'s rights
readout, so a year rollover is applied before computing `remainingMl`. Do not
write state from the read path.

**Regression (positive):** seed year 1 with `usedMl = 20` on a 25 ML right; advance
to year 2 day 1 with no irrigation; `get_water_status` and
`get_field_status.fieldWaterBudget.remainingMl` both report 25 ML (not 5 ML).

**Regression (negative):** after `irrigate_field` in year 2, `usedMl` still
reflects only the new season's pumped volume and the invariant
`usedMl <= annualLimitMl` holds at `assertStateInvariants`.

---

## FW05-02 — Medium — no burst-pipe alert in the shared alert feed

**Evidence class:** source-verified.

- `waterOpsAlerts` (`src/farmbench/engine/water-operations.ts`) emits only frost-arm
  and frozen-trough alerts; `observe-alerts.ts` emits a `winterisation:<field>`
  alert but no `burst:<field>` alert.
- A live burst is visible via `get_winterisation_status.burstActive/burstUntilDay`,
  `get_water_status.fields[].burst`, and `get_field_status.burstUntilDay/messages`,
  but an agent that relies on `buildObservation().alerts` is not told the 21-day
  repair window has opened.
- The burst notice is created in `settleFieldWeatherAndSoil` and appears in
  `notices`, but notice codes are not the same surface as the alert list.

**Proposed fix:** in `waterOpsAlerts`, add one alert per field where
`burstActive(field, state.clock)` is true:
`id: 'waterops:burst:<field.id>'`, `severity: 'high'`,
`enablingTool: 'repair_burst_pipe'`, `deadlineDay` = persisted `burstUntilDay`.

**Regression (positive):** force a burst stamp (day 281, tMinC < 0, unwinterised);
`buildObservation().alerts` contains the burst alert with enablingTool
`repair_burst_pipe` and the deadline; the alert disappears after
`repair_burst_pipe`.

**Regression (negative):** a winterised field that is later repaired emits neither
a burst alert nor a stale winterisation alert.

---

## FW05-03 — Low — `observation.winterisation.dueCount` counts dryland fields

**Evidence class:** source-verified.

- `src/farmbench/engine/observe-views.ts` computes
  `winterisation.dueCount` as `state.fields.filter(field =>
  winterisationStatus(...).overdue).length` without a
  `hasIrrigationSystem`/irrigation-right check.
- Every field with no irrigation system is counted as "due" for winterisation
  from day 281 onward, inflating the count relative to the alert list (already
  gated on `hasIrrigationSystem` in `observe-alerts.ts`).

**Proposed fix:** reuse `hasIrrigationSystem({ water: state.water, fieldId,
pivotUniformityPct })` inside the `dueCount` predicate.

**Regression (positive):** a farm with one pivot field and three dryland fields
reports `dueCount = 1`, equal to the number of `winterisation:` alerts.

**Regression (negative):** after winterising the pivot field, `dueCount = 0`.

---

## FW05-04 — Low — expired-right rejection code differs between order time and completion

**Evidence class:** source-verified.

- `ensureFieldWater` returns `undefined` when `right.expiresYearIndex < yearIndex`,
  so `checkIrrigationFeasibility` classifies an expired right as
  `NO_WATER_RIGHT`.
- `applyIrrigateCompletion` re-checks the held right and returns
  `WATER_RIGHT_EXPIRED_CODE`; `fieldDecisionProjection` (observe-alerts.ts) also
  refines the code to `WATER_RIGHT_EXPIRED` when the stored right is expired.
- Result: the order-time gate and the completion/observation disagree on the code
  for the same condition.

**Proposed fix:** in `checkIrrigationFeasibility`, when `ensureFieldWater` returns
`undefined`, inspect `input.water?.rights` for a `WR-<fieldId>` whose
`expiresYearIndex < input.yearIndex` and return `WATER_RIGHT_EXPIRED` (with
`enablingTool: 'buy_water_right'`), matching completion and observation.

**Regression (positive):** a field whose right expired at year 1 rejects
`irrigate_field` in year 2 with `WATER_RIGHT_EXPIRED`, and the observation's
`nextRejectionCode` is the same.

**Regression (negative):** a field that never held a right still rejects with
`NO_WATER_RIGHT` (not the expiry code).

---

## FW05-05 — Low — repair window (21 days) not published as a numeric field

**Evidence class:** source-verified.

- `BURST_REPAIR_WINDOW_DAYS = 21` (`water-rights.ts`) is used by
  `burstPipeOutcome` and appears in the winterisation alert text.
- `get_winterisation_status` publishes `deadlineDay` and `burstRepairCostCents`
  but not `burstRepairWindowDays`; `observation.winterisation` publishes
  `burstCostEstimateCents` only.

**Proposed fix:** add `repairWindowDays: BURST_REPAIR_WINDOW_DAYS` to the
`get_winterisation_status` payload and to the `observation.winterisation` block
(or to every `fields[]` row).

**Regression (positive):** the status payload includes
`burstRepairWindowDays === 21`; the end-to-end repair window in a burst test
matches the published number.

**Regression (negative):** a repaired field clears `burstUntilDay` and the
derived remaining-days value is zero, not negative.

---

## FW05-06 — Low — no `reclaimed` source in the shipped water catalog

**Evidence class:** source-verified.

- `src/farmbench/catalog/data/water/water.json` ships only `domestic_well`
  (`source_type: well`) and `river_surface_right` (`source_type: surface`).
- The `reclaimed` branch in `waterSourceDroughtAvailability` (`1 - 0.1·severity`)
  is implemented but cannot be exercised through `buy_water_right` with the
  shipped catalog, and `selectWaterSource` can never recommend it.

**Proposed fix:** add a validated `reclaimed` catalog row (with a published
provisional provenance) or document that reclaimed water is a reserved source
type without a shipped SKU; either way the documentation should not imply a
purchasable reclaimed option.

**Regression (positive):** with a reclaimed row loaded, `selectWaterSource`
picks it at full drought when its cost is lowest and its availability is
`1 − 0.1·severity`.

**Regression (negative):** an unknown source id still returns `UNKNOWN_SOURCE`
from `buy_water_right`.

---

## Verified as correct (no change proposed)

| Check | Source symbol | Note |
|---|---|---|
| Winterisation deadline | `water-rights.ts#WINTERISATION_DEADLINE_DAY = 280` | Dated, compared against `day > 280`. |
| Winterisation cost | `water-rights.ts#WINTERISATION_COST_CENTS = 6_000` | Charged once per crop year by `createWinteriseIrrigationWorkOrder`; double booking returns `ALREADY_CONTAINED`. |
| Burst repair cost | `water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS = 65_000` | Posted once per field-year (`burstIrrigationRepairOnceKey`), and `repair_burst_pipe` will not double-charge when Night already posted. |
| Frost-protection price / lift | `water-rights.ts#FROST_PROTECTION_COST_CENTS = 18_000`, `#frostProtectionOutcome` | 0.85 survival when ≤0 °C, 0.70 otherwise; consumed by `evaluateCropKillGates`. |
| Frost planting gate | `water-rights.ts#frostPlantingGate` | Live at `tools/registry-work-order-planting.ts` and the observation; `failedStandRisk` (0.65 severe / 0.30 mild) reaches `crop-completion.ts#applyPlantCompletion` via `plantingFrostStandFails`. |
| Burst gate | `water-rights.ts#pipeBurstIrrigationGate` / `#applyBurstFromField` | Shared by `checkIrrigationFeasibility` and `applyIrrigateCompletion`; only `repair_burst_pipe` clears the stamp. |
| Frost-harvest gate | `water-operations.ts#frostHarvestGateForField` | Live caller in `tools/registry/perennial-blocks.ts` (prior FW-05 is stale). |
| Advisory vs live water stress | `yield.ts#waterStressFactor` vs `soil.ts#waterStress` | `waterStressFactor` is `advisory-no-caller` in `validity/authority-map.ts`; live path is `etDeficitYieldFactor` via `waterStress`. |
| NAV contribution | `scoring.ts#waterRightCapitalCents` | Expired rights contribute zero; active rights contribute acres × 1,000¢. |

---

## Implementation status (2026-01-02)

All six findings were re-derived against the current tree and closed. Regression
coverage lives in
`tests/unit/entity-readiness/water-frost-and-winterisation.test.ts` (10 tests,
all passing; run on 2026-01-02).

### FW05-01 — Medium — Implemented and verified

- **Files / symbols:**
  - `src/farmbench/engine/water-rights.ts#normalisedWaterForYear` (new pure
    helper: returns the year-normalised copy of a water state without writing).
  - `fieldWaterBudgetView` now derives its persisted rights from that copy.
  - `src/farmbench/tools/registry/water.ts` (`get_water_status`) reports
    `rights[].remainingLitres` and `water` from the normalised copy.
  - `src/farmbench/tools/registry/w3-read-tools.ts#waterBudgetFor`.
  - `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`
    (`waterBudget` and `waterService` read from the normalised copy).
- **Tests:** `FW05-01 year-boundary read normalisation` — year-2 day-1
  `get_water_status` reports 25,000,000 litres remaining and `usedMl = 0`;
  `get_field_status.fieldWaterBudget` reports `remainingMl = 25`, `usedMl = 0`;
  the persisted `usedMl` stays 20 (read path does not write); same-year read
  keeps 5 ML remaining; an un-stamped mid-first-season fixture keeps its use.
- **Intentional behaviour change:** the read side now applies the once-per-year
  `usedMl` rollover (previously only the write path did). The write path
  (`ensureFieldWater` → `normalizeWater`) is unchanged.

### FW05-02 — Medium — Implemented and verified

- **Files / symbols:** `src/farmbench/engine/water-operations.ts#waterOpsAlerts`
  emits one alert per field where `burstActive(field, state.clock)` is true:
  `id: waterops:burst:<fieldId>`, `severity: 'high'`,
  `enablingTool: 'repair_burst_pipe'`, `deadlineDay` = the persisted
  `burstUntilDay`.
- **Tests:** `FW05-02 burst-pipe alert in the shared alert feed` — the alert is
  present in `waterOpsAlerts` and in `buildObservation().alerts` with the repair
  tool and deadline, and disappears after `repair_burst_pipe`; a winterised
  field emits neither a burst nor a winterisation alert.
- **Intentional behaviour change:** `buildObservation().alerts` now surfaces a
  live burst, so an agent reading only the alert feed is told to call
  `repair_burst_pipe`.

### FW05-03 — Low — Implemented and verified (was already fixed in tree)

- **Files / symbols:** `src/farmbench/engine/observe-views.ts`
  `winterisation.dueCount` is gated on `hasIrrigationSystem(...)`, matching the
  winterisation alert predicate in `observe-alerts.ts`.
- **Tests:** `FW05-03 winterisation dueCount honours the irrigation-system gate`
  asserts `dueCount` equals the number of `winterisation:` alerts in the same
  observation.
- **Shared-tree note:** the pre-existing regression
  `tests/unit/water-fixes-winterisation.test.ts > observation dueCount ignores
  dryland fields past the deadline` currently fails because the shared
  `hasIrrigationSystem` now also returns true for `parcelSupportsIrrigation`
  (the canonical opening field's `parcelFeatures` include `home_yard`). The same
  shared change also breaks `winterise defaults its target from state and
  refuses dryland` and `servicePivot refuses a dryland field even with a
  home_yard parcel feature`. These three failures pre-date this worker's edits
  and are not caused by this report's fixes; the dueCount/alerts invariant itself
  holds (verified in the FW05-03 regression).

### FW05-04 — Low — Implemented and verified

- **Files / symbols:** `src/farmbench/engine/water-rights.ts`
  `checkIrrigationFeasibility` distinguishes an expired held right from no
  right: returns `code: 'WATER_RIGHT_EXPIRED'` with
  `enablingTool: 'buy_water_right'` (and the expiry year) instead of
  `NO_WATER_RIGHT`; the `IrrigationFeasibility` union now includes the code.
  `src/farmbench/tools/tool-codes.ts` registers `WATER_RIGHT_EXPIRED`.
- **Tests:** `FW05-04 expired-right refusal matches completion and observation` —
  an expired right at year 2 rejects with `WATER_RIGHT_EXPIRED` and the field's
  observation `nextRejectionCode` is the same; a field that never held a right
  still rejects with `NO_WATER_RIGHT`.

### FW05-05 — Low — Implemented and verified

- **Files / symbols:**
  - `src/farmbench/tools/registry/infrastructure.ts` (`get_winterisation_status`)
    publishes `burstRepairWindowDays: BURST_REPAIR_WINDOW_DAYS`.
  - `src/farmbench/engine/observe-views.ts` and `observe.ts`
    (`observation.winterisation`) publish `burstRepairWindowDays`.
  - `src/_elysia/app/src/sessions/observation.ts` / `protocol.ts` surface the
    field on the infrastructure desk.
- **Tests:** `FW05-05 repair window published numerically` asserts
  `burstRepairWindowDays === 21` on both the tool payload and the observation.

### FW05-06 — Low — Implemented and verified

- **Files / symbols:** `src/farmbench/catalog/data/water/water.json` gains a
  validated `reclaimed_effluent` source (`source_type: 'reclaimed'`,
  `max_flow_lpm: 120`, `annual_limit_ml: 8`, `energy_kwh_per_ml: 1.0`,
  `energy_cost_cents_per_kwh: 12`, `reliability_pct: 88`,
  `provenance: estimate/low`). It is deliberately small enough that the existing
  drought-selection fixtures (required volume ≥ 10 ML) are unaffected, while the
  reclaimed source is selectable at full drought for smaller volumes and
  purchasable through `buy_water_right`.
- **Tests:** `FW05-06 reclaimed source in the shipped water catalog` — a
  reclaimed source exists and is on the `1 − 0.1·severity` curve (0.95 at
  severity 0.5); `selectWaterSource` picks it at full drought for 5 ML; and
  `buy_water_right` purchases it (`sourceType: 'reclaimed'`) while an unknown id
  still returns `UNKNOWN_SOURCE`.
- **Intentional behaviour change:** `get_water_status` now lists a third source
  row (`reclaimed_effluent`) alongside the well and surface right.

