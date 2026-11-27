# Findings and fixes — Subsoiler

Ranking: **Critical** core-loop blocker/state corruption/harness crash/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings below are **source-verified** against current `src/`. No dispatcher probe, `bun test`, check chain or live provider was run; no runtime success is claimed. Published reference figures (if any) are **committed-artifact**, not proof of current behaviour.

Counts: **Critical 0 / High 1 / Medium 3 / Low 1** (5 total).

---

## SUBSOILER-T-01 — High: Cultivator-depth calibration coarsens the seedbed only in the notice, not in till settlement

`applyCalibrationConsequences` emits `CULTIVATOR_DEPTH_UNCALIBRATED` with the message 'Stale cultivator depth gauge adds draft/fuel burn and coarsens the seedbed' (`src/farmbench/engine/machinery-system.ts:1066-1076`). The fuel part is live through `cultivatorDepthFuelUpliftPct`/`calibrationFuelUpliftPct` (`src/farmbench/engine/calibration.ts:371-397`, `src/farmbench/engine/machinery-system.ts:775-795`), but `applyFieldOperationCompletion`'s till branch derives seedbed quality solely from the validated `till_soil` depth/passes and machine condition (`src/farmbench/engine/crop-operations.ts:1336-1515`); no calibration stamp is read. The advertised seedbed penalty is dead.

**Fix:** Pass `calibrationOverdue('cultivator_depth', machine.calibrationDays?.['cultivator_depth'], ordinal)` into the till completion path and multiply `seedbedQuality` by a published bounded factor in `src/farmbench/engine/crop-operations.ts:1353-1355`; keep the notice as the disclosure.

- **Positive regression:** A stale depth gauge lowers `seedbedQuality` and the resulting stand factor; a fresh gauge leaves them unchanged.
- **Negative regression:** A shallow/invalid pass never receives the full seedbed benefit even with a fresh gauge.


## SUBSOILER-S1 — Medium: Advertised working width and field capacity are not published to the agent

`get_machinery_status` projects `equipmentCatalog` rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:728-742`). The engine does consume those catalog fields when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection in `src/farmbench/tools/registry/machinery.ts:728-742` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.


## SUBSOILER-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

The buy handler sets `fullConditionValueCents` to `used_price_cents` for a used unit and then calls `realisticResaleValueCents` at condition 58 with 2,000 h and the 25% used-sale haircut (`src/farmbench/tools/registry/machinery.ts:1192-1222`, `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is therefore materially below the cash paid on the purchase tick. **Source-derived arithmetic, not a runtime probe.**

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) in `src/farmbench/tools/registry/machinery.ts:1197-1222`, and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.


## SUBSOILER-SUB-01 — Medium: High-draft depth does not change tractor fuel burn

The subsoiler's `working_speed_kph: 5` is read for work-order capacity (`src/farmbench/tools/registry-work-orders.ts:741-747`), but `machineFuelBurnL` uses only the power unit's catalog `fuel_l_per_hour` plus calibration and terrain uplift (`src/farmbench/engine/machinery.ts:1280-1304`, `src/farmbench/engine/machinery-system.ts:345-351`). The validated `deep_till` depth/spacing effect in `src/farmbench/engine/crop-operations.ts:1390-1427` never reaches the burn calculation, so a deep high-draft pass and a shallow pass burn the same diesel.

**Fix:** Add a depth/draft uplift derived from the bound `deep_till` effect to `regimeFuelUplift`/`workOrderBurnInput` in `src/farmbench/engine/machinery-system.ts:700-795` and cap it with the published machinery uplift bound.

- **Positive regression:** A 40 cm deep rip burns measurably more than a 25 cm pass; both stay within the published burn cap.
- **Negative regression:** A shallow or legacy till pass keeps the existing burn and cannot claim the deep-draft uplift.


## SUBSOILER-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

The tool description says implements without a tank are exempt from cold soak (`src/farmbench/tools/registry/machinery.ts:697`), but the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:781-783`), and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1196`, `:1889`).

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:697` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

