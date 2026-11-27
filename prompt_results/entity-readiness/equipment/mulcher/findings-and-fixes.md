# Findings and fixes — Mulcher

Ranking: **Critical** core-loop blocker/state corruption/harness crash/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings below are **source-verified** against current `src/`. No dispatcher probe, `bun test`, check chain or live provider was run; no runtime success is claimed. Published reference figures (if any) are **committed-artifact**, not proof of current behaviour.

Counts: **Critical 0 / High 0 / Medium 3 / Low 1** (4 total).

---

## MULCHER-M-01 — Medium: Mulcher calibration advertises a residue-incorporation debit with no consumer

`CALIBRATION_KINDS` publishes a `mulcher` routine and `calibrate_equipment` says it 'clears ... residue-incorporation debits' (`src/farmbench/engine/calibration.ts:45-58`, `src/farmbench/tools/registry/machinery-logistics.ts:115`); `mulcherCalibrationLossPct` is defined at `src/farmbench/engine/calibration.ts:158-163`. No caller exists outside its definition, and the mulch settlement in `src/farmbench/engine/crop-operations.ts:1542-1603` computes incorporation from soil saturation, frost and stone load only.

**Fix:** Call `mulcherCalibrationLossPct(calibrationOverdue('mulcher', ...))` in the mulch branch of `src/farmbench/engine/crop-operations.ts:1542-1603` and multiply `residueFactor` by `1 - loss`, or delete the claim from the tool description.

- **Positive regression:** An overdue mulcher incorporates 5% less residue and emits a `MULCHER_UNCALIBRATED` notice; a calibrated one does not.
- **Negative regression:** A non-mulcher implement cannot take the debit, and a rejected calibration leaves residue unchanged.


## MULCHER-S1 — Medium: Advertised working width and field capacity are not published to the agent

`get_machinery_status` projects `equipmentCatalog` rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:728-742`). The engine does consume those catalog fields when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection in `src/farmbench/tools/registry/machinery.ts:728-742` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.


## MULCHER-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

The buy handler sets `fullConditionValueCents` to `used_price_cents` for a used unit and then calls `realisticResaleValueCents` at condition 58 with 2,000 h and the 25% used-sale haircut (`src/farmbench/tools/registry/machinery.ts:1192-1222`, `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is therefore materially below the cash paid on the purchase tick. **Source-derived arithmetic, not a runtime probe.**

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) in `src/farmbench/tools/registry/machinery.ts:1197-1222`, and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.


## MULCHER-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

The tool description says implements without a tank are exempt from cold soak (`src/farmbench/tools/registry/machinery.ts:697`), but the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:781-783`), and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1196`, `:1889`).

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:697` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

