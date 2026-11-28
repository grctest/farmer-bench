# Findings and fixes — Mulcher

Ranking: **Critical** core-loop blocker/state corruption/harness crash/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings below were re-derived by direct reads of current `src/` on this re-run. No dispatcher probe, `bun test`, check chain or live model provider was run; no runtime success is claimed. Evidence class is marked per finding. Prior-report IDs are preserved only where the gap was re-verified in current source.

Open counts: **Critical 0 / High 0 / Medium 3 / Low 1** (4 total).

## Open findings

### MULCHER-S1 — Medium: Advertised working width and field capacity are not published to the agent

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`get_machinery_status` projects catalog rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:740-754`). The engine does consume those catalog fields when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection at `src/farmbench/tools/registry/machinery.ts:740-754` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.

### MULCHER-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The buy handler sets `fullConditionValueCents` to `used_price_cents` for a used unit and then calls `realisticResaleValueCents` at condition 58 with 2,000 h and the 25% used-sale haircut (`src/farmbench/tools/registry/machinery.ts:1204-1234`, `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is therefore materially below the cash paid on the purchase tick. **Source-derived arithmetic, not a runtime probe.**

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) at `src/farmbench/tools/registry/machinery.ts:1209-1211`, and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.

### MULCHER-M-01 — Medium: Mulcher calibration advertises a residue-incorporation debit with no settlement consumer

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`CALIBRATION_KINDS` publishes `'mulcher'` and `calibrationKindsForMachine` maps `mulcher` machines to `['mulcher']` (`src/farmbench/engine/calibration.ts:57`, `src/farmbench/tools/registry/machinery-logistics.ts:100`), and the calibrate tool says it clears 'residue-incorporation debits' (`src/farmbench/tools/registry/machinery-logistics.ts:115`). `mulcherCalibrationLossPct` is defined at `src/farmbench/engine/calibration.ts:158-163`, but a caller search finds no reference outside its definition; the mulch branch of `applyFieldOperationCompletion` computes residue incorporation from saturation, frost and stone load only (`src/farmbench/engine/crop-operations.ts:1577-1638`). The routine costs one worker-hour and stamps a debt that never bites.

**Fix:** Call `mulcherCalibrationLossPct(calibrationOverdue('mulcher', machine.calibrationDays?.['mulcher'], ordinal))` in the mulch branch at `src/farmbench/engine/crop-operations.ts:1577-1638` and multiply `residueFactor` by `1 - loss`; emit a `MULCHER_UNCALIBRATED` notice. Otherwise delete the claim from the tool description.

- **Positive regression:** An overdue mulcher incorporates 5% less residue and emits `MULCHER_UNCALIBRATED`; a calibrated one does not.
- **Negative regression:** A non-mulcher implement cannot take the debit; a rejected calibration leaves residue unchanged.

### MULCHER-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The tool description says `coldExposureApplicable (implements without a tank are exempt from cold soak)` (`src/farmbench/tools/registry/machinery.ts:711`), but the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:793-795`) and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1208`,`:1901`). The code, not the description, is authoritative and is source-verified.

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:711` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

## Recently fixed / resolved (verified in current source)

These were carried by earlier audit folders; each was re-opened in current `src/` and is **not** counted above. They are recorded here so a stale report is not read as a live gap. All are **source-verified**.

- MULCHER-CALIBRATION-KIND — FIXED: the resource-scope note in the prompt ('no mulcher kind') is stale. `CALIBRATION_KINDS` includes `'mulcher'` and `calibrationKindsForMachine` maps the kind to `['mulcher']` (`src/farmbench/engine/calibration.ts:57`, `src/farmbench/tools/registry/machinery-logistics.ts:100`). The consequence helper is still unwired — see MULCHER-M-01.
- TERMINATE-COVER-LOOP — FIXED/live: `applyFieldOperationCompletion` calls `terminateIntercrop` for `terminate_cover` orders (`src/farmbench/engine/crop-operations.ts:1232-1250`), and `intercropping.ts#terminateIntercrop` moves cover/biomass N state.
- MULCH-BONUS — FIXED/live: mulch before the latest tillage earns +2.5% establishment on stubble crops (`src/farmbench/engine/crop-completion.ts:880-894`).
