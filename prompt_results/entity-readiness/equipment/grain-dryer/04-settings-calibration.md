# Stage 4: Settings and calibration

**Stage verdict: Partially functional** — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | Provisional 500 bu/h and calibrated 0.018–0.022 gal/bu/point are published in source and partially in `estimateStorage`; no calibration tool. |
| Reachable | PARTIAL | Calibrated rate is used by live settlement; no reachable calibration action. |
| Executed | PARTIAL | `dry_batch` and Night controller consume `dryingFuelGalPerBuPerPoint()` via `dryerBatchFuelGallons`. |
| Effective | PARTIAL | Temperature governs `heatDamageShare` only through persisted dryer state; caller temperature ignored. |
| Observable and recoverable | PARTIAL | Estimate result publishes catalog fuel range and `fuelRateSource: 'calibrated_drying_band'`; no out-of-band rejection. |
| Settled and durable | PASS | Fuel posts once behind `dryerBatchOnceKey`; rate is a catalog constant, durable across ticks. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; band is compile-time, not agent-calibrated. |

## Complete trace

- **Provisional vs calibrated.** `drying.ts#372 PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500`; `calibrated-livestock.ts#668 dryingFuelGalPerBuPerPoint: { min: 0.018, max: 0.022 }`; `dryingFuelGalPerBuPerPoint()` (#688-697) rounds the midpoint (0.02 gal) to 4 dp; `drying.ts#389 DRYER_FUEL_GALLONS_PER_BU_PER_POINT` is a derived alias, not an independent constant. `storage.ts#565` holds a separate provisional 0.02 **L**/bu/point used by `resolveDryer` (GD-FUEL-UNIT).
- **Public tool/action + schema.** `manage_storage` echo-ignores caller `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu`, `dryingTempC`, `exposureHours` (`storage.ts#1225-1231`), so a caller cannot set capacity/fuel/temperature favourably. `estimateStorage` publishes `cropFuelGallonsRange` from catalog `propane_gal_per_bu_per_moisture_point` (#2215-2229) and labels rate provenance.
- **Handler / engine mutation.** `estimateDrying` (#460-509) uses `dryerBatchFuelGallons(quantity, points, dryerFuelGallonsPerBuPerPoint())` (#483-489); `dryGrainLot` and `dryBatch` settle with `dryerFuelCostCents` (#1046-1052) and `dryerBatchFuelGallons`. `planDryerBatch` uses `dryer.fuelLitresPerBu` (#1145-1149, #1180-1184) — the unit split of GD-FUEL-UNIT.
- **Temperature / heat damage.** `effectiveDryingAirTempC` (`drying.ts#1920-1928`) reads only persisted `state.dryer.airTemperatureC`, defaulting to `MAX_DRYING_AIR_TEMP_C = 60` (#1893); caller temperature is ignored. `heatDamageShare` (#1935-1949) returns 0 at ≤60 °C and is applied on the public `dry_batch` path (`storage.ts#1265-1271`, #1344-1359). `dry_bean` uses the 35 °C ceiling (#1902-1912) — but see GD-HEAT-CROP for the Night gap.
- **Settings observable?** `estimateStorage` publishes `maxDryingAirTempC`, `dryingTempC` and `dryingTempSource: 'persisted_dryer_state'` (`storage.ts#1465-1468`); `get_storage_status` publishes equilibrium (`observability.ts#267-284`).
- **Out-of-band handling.** `assertDryerAssetState` (`invariants-extra.ts#1230-1259`) bounds fuel to 0–100 and capacity to 0–100,000 but does **not** enforce the 0.018–0.022 band; no `OUT_OF_BAND` code exists (GD-CALIBRATION).
- **Ledger/NAV.** `dryerFuelCostCents` converts gallons → whole litres at `DRYER_LITRES_PER_GALLON` and prices via `fuelDeliveryCostCents`; `dryerFuelLedgerLines` posts `fuel_expense`/`cash` once per batch (`storage.ts#711-727`, #1428-1436).
- **Evidence class:** source-verified; band constants are committed-artifact.

## Entity-specific checks

- Calibrated value reachable and used by `dryingCostCents`/`dryerBatchFuelGallons`? **Yes** for settlement.
- Temperature governs damage only above 60 °C? **Yes on the public path**; see GD-HEAT-CROP on Night/direct-helper paths.
- Out-of-band setting fails safely? **No** — merely clamped by coarse invariants, not band-checked.
- Caller cannot set favourable capacity/fuel? **Yes** — ignored args.

## Findings

- **GD-FUEL-UNIT — Low** — litres/gallons inconsistency between plan and settlement.
- **GD-CALIBRATION — Low** — no calibration action/band enforcement.
- **GD-HEAT-CROP — Medium** — crop-specific ceiling bypassed on Night/public helper.

Back to the [pack index](../README.md).
