# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/scenario-prompts/31-drydown-moisture-farmer.md`.

Evidence basis: `source-verified` only. seed: not run; rulesetId: `realism_v1`; opening: default `buildStartingState`; horizon: 365 days.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) / **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) / **Medium** (partial mechanic, hidden state, material agent friction) / **Low** (localized schema/document/helper drift).

---

## DD-01 — High — On-farm dryer fee ignores moisture points

**Evidence:** source-verified.

- `src/farmbench/tools/registry/storage.ts#dryingRateCentsPerBu` reads the **per-moisture-point** catalog field `elevator_drying_fee_cents_per_bu_per_point` and returns its midpoint (corn 6).
- `src/farmbench/engine/drying.ts#dryingCostCents(wetBushels, rateCentsPerBu)` computes `wetBushels × rateCentsPerBu`.
- `src/farmbench/engine/drying.ts#estimateDrying` assigns `dryingCostCents: dryingCostCents(quantityBu, rateCentsPerBu)` — no multiplication by `moisturePointsRemoved`.
- The elevator path (`src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment`) computes `quantity × feeRate × points`, i.e. the same catalog rate multiplied by points.

**Impact:** for 1,000 bu at 22% → 15% (7 points), on-farm drying costs 6,000 c versus 42,000 c at the elevator. Per point removed, on-farm drying is ~7× cheaper and costs the same for 1 point as for 10. That is exactly the moisture-math margin the persona optimises; it makes the dry-then-sell branch artificially dominant and contradicts the catalog's published unit.

**Fix:** in `src/farmbench/engine/drying.ts#estimateDrying`, charge `quantityBu × rateCentsPerBu × moisturePointsRemoved` (or add a clearly named `dryingCostCentsPerPoint` and use it), and keep `dryingRateCentsPerBu` describing per-point. Also update the legacy expectations that pin `estimateDrying(100, 20, 15, 8).dryingCostCents === 800` in `tests/unit/engine/drying.test.ts` and the 800 c fixture in `tests/unit/runner/dispatcher.test.ts`.

**Regression scenarios:**
- Positive: `estimateDrying(1000, 22, 15, 6)` → `dryingCostCents === 42000`, `moisturePointsRemoved === 7`; a 1-point dry costs 1/7 of a 7-point dry.
- Negative: `estimateDrying(1000, 15, 15, 6).dryingCostCents === 0`; `estimateDrying(1000, 14, 15, 6).dryingCostCents === 0`; a `dry_batch` at target returns `ALREADY_DRY` with no fee.

---

## DD-02 — Medium — `aerate` can dry a lot that is not in a bin

**Evidence:** source-verified.

- `src/farmbench/engine/drying.ts#aerationStorageServiced` returns `state.structures.some(bu && condition > failed)` when `lot.storageStructureId` is undefined.
- `src/farmbench/engine/drying.ts#aerateGrainLot` therefore accepts a freshly harvested, out-of-bin (staged outdoor) lot and runs the fan.
- `src/farmbench/engine/observe-alerts.ts#storageAerationAlerts` only alerts lots with `storageStructureId !== undefined`.

**Impact:** hidden state — the agent can dry a lot that has no bin, bypassing the `store_grain` step, while the aeration opportunity alert stays silent.

**Fix:** in `src/farmbench/engine/drying.ts#aerationStorageServiced`, require `lot.storageStructureId` to resolve to an in-service `bu` structure; otherwise return false so `aerateGrainLot` returns `PRECONDITION_FAILED` with `{ enablingTool: 'store_grain' }`.

**Regression scenarios:**
- Positive: a lot with `storageStructureId` pointing at a healthy `bu` silo aerates and posts fan cost.
- Negative: an unstored harvest lot returns `PRECONDITION_FAILED` naming `store_grain` and changes neither moisture nor cash.

---

## DD-03 — Medium — Storage readout equilibrium uses daily-mean air, aeration uses phase air

**Evidence:** source-verified.

- `src/farmbench/tools/registry/observability.ts#getStorageStatus` computes `airTemperatureC = (weather.tMinC + weather.tMaxC) / 2`.
- `src/farmbench/engine/storage-logistics.ts#storageAirForDay` (called by `aerateStorage` with `state.clock.phase`) uses `airTemperatureForPhase`: night uses `tMinC`, afternoon uses `tMaxC`.

**Impact:** `get_storage_status.equilibriumMoisturePct` and the `storage:aeration:<lot>` alert can recommend a fan run the actual aeration call will not reproduce (or vice versa), especially morning/night.

**Fix:** replace the daily-mean calculation in `getStorageStatus` with the same `storageAirForDay({}, weather, state.clock.phase)` helper (it is already imported/usable from `storage-logistics.ts`), so read and mutation share one air authority.

**Regression scenarios:**
- Positive: on a day with a wide diurnal swing, `get_storage_status.equilibriumMoisturePct` equals the `equilibriumMoisturePct` returned by `manage_storage action=aerate` at the same clock phase.
- Negative: at night the readout equals the night air equilibrium, not the daily mean.

---

## DD-04 — Low — `grainStorageRiskReadout.status` hard-codes 15%

**Evidence:** source-verified.

- `src/farmbench/engine/drying.ts#grainStorageRiskReadout` sets `status` with `moisturePct > 15 ? 'wet_holding' : 'dry_safe'` instead of the crop's catalog `safe_storage_moisture_pct.max`.

**Impact:** soybean (safe max 13%) at 14% reads `dry_safe`; barley/oat crops with lower ceilings also mislabel. Cosmetic to the numeric index but misleading in the per-lot status.

**Fix:** resolve the ceiling via `dryingGateForCrop(lot.productId)?.safeMaxPct ?? 15` and use it in the `status` predicate.

**Regression scenarios:**
- Positive: a 14% soybean lot reports `wet_holding`; a 12% soybean lot reports `dry_safe`.
- Negative: a 14% corn lot (safe max 15) still reports `dry_safe`.

---

## DD-05 — Low — `harvest_field` advertises `forecastMinC` but ignores it

**Evidence:** source-verified.

- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` declares `forecastMinC` in the harvest schema and its description says "forecastMinC may provide the forecast used for that gate".
- `src/farmbench/tools/harvest-gates.ts#harvestFrostOutcome` derives the forecast only from `dailyWeather(seed, day)` / `forwardHarvestForecastMinC`; `registry-work-order-harvest.ts` never reads the caller key and does not echo it in `ignoredArgs`.

**Impact:** the agent may believe it can set the frost-gate forecast; the key is silently dropped. This is the *safe* direction (caller cannot clear frost risk) but is a schema/document honesty gap.

**Fix:** remove `forecastMinC`/`forecast_min_c` from the `harvest_field` schema and description, or read it and echo it in `ignoredArgs` with `forecastSource: 'seeded'`. Prefer the latter for forward compatibility.

**Regression scenarios:**
- Positive: `harvest_field` with `forecastMinC: 20` still gates a frost-tender crop on the seeded forecast and returns `forecastMinC` in `ignoredArgs`.
- Negative: with no `forecastMinC`, the gate is unchanged.

---

## DD-06 — Low — Dryer fuel "litres" vs calibrated "gallons" unit drift

**Evidence:** source-verified.

- `src/farmbench/tools/registry/storage.ts#resolveDryer` defaults `fuelLitresPerBu` to `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU = 0.02`, numerically the calibrated **gallons** midpoint (`dryingFuelGalPerBuPerPoint() = 0.02`), and `planDryerBatch` multiplies it by points to produce `fuelLitres`.
- `src/farmbench/engine/automation-effects.ts` sets `fuelLitresPerBu: state.dryer?.fuelLitresPerBu ?? DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (gallons into a litres field).
- `dryBatch` burns `dried.estimate.fuelGallons` from the calibrated gallons rate, not `plan.fuelLitres`, so the reported plan and the burned fuel can disagree.

**Impact:** no user-visible cash error today (the burned fuel comes from `estimate.fuelGallons`), but the planner and the readout disagree in unit and magnitude.

**Fix:** make `DryerBatchPlan.fuelLitres` derive from the same `dryerBatchFuelGallons` authority multiplied by `DRYER_LITRES_PER_GALLON`, or expose `fuelGallons` consistently; fix `automation-effects.ts` to convert gallons → litres when writing `fuelLitresPerBu`.

**Regression scenarios:**
- Positive: for a 1,000 bu, 7-point batch, `plan.fuelLitres` equals `dryerBatchFuelGallons(1000, 7) × DRYER_LITRES_PER_GALLON`.
- Negative: an oversized `availableHours` does not change the fuel rate.

---

## Resolved

### DD-07 — Resolved — V31-01 (`resolveAerationHumidity` had no production caller)

`src/farmbench/engine/storage-logistics.ts#storageAirForDay` now imports and calls `src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity`, and `src/farmbench/tools/registry/storage.ts#aerateStorage` invokes `storageAirForDay` (via `aerateGrainLot`). The helper is live; the prior Low is closed.

### DD-08 — Refuted — V31-04 (`targetMoisturePct`/`availableHours` missing from schema)

`src/farmbench/tools/input-schema-fallbacks.json` `tools.manage_storage` contains both `targetMoisturePct` and `availableHours`; `src/farmbench/tools/registry/storage.ts#dryBatch` reads both (`Object.hasOwn(input,'targetMoisturePct')`, `numberArg(input,'availableHours', PROVISIONAL_DRYER_AVAILABLE_HOURS)`). Refuted as of the current tree.

---

## Notes

- No Critical finding was found in the source path; runtime failure modes (seed harness crash) were not probed.
- No source, test, catalog, config, `lat.md/` or prior-report file was modified.

---

## Implementation status

Implemented and verified on 2026-12-31. Ruleset `realism_v1`; opening `buildStartingState`; horizon 365 days. Status per finding:

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| DD-01 | High | **Implemented and verified** | `src/farmbench/engine/drying.ts#dryingCostCents`, `#estimateDrying` | `tests/unit/engine/v6-drydown-moisture-farmer.test.ts` (1,000 bu × 7 pts × 6 c = 42,000; 1-pt = 6,000; at/below target = 0); `tests/unit/engine/drying.test.ts`, `tests/unit/engine/moisture-shrink-drying-settlement.test.ts`, `tests/unit/runner/dispatcher.test.ts` — pass | The on-farm drying fee now scales with moisture points removed (`quantityBu × rateCentsPerBu × moisturePointsRemoved`), matching the catalog's per-bu-per-point rate and the elevator path. Pinned legacy fixtures updated (800→4,000; 57,165→81,165). |
| DD-02 | Medium | **Implemented and verified** | `src/farmbench/engine/drying.ts#aerationStorageServiced`; `src/farmbench/tools/registry/storage.ts#aerateStorage` | `tests/unit/engine/v6-drydown-moisture-farmer.test.ts`: unstored lot → `PRECONDITION_FAILED`, `enablingTool: store_grain`, moisture and cash unchanged; bin-linked lot still aerates — pass | Aeration now requires the lot's own `storageStructureId` to resolve to an in-service `bu` structure; a staged outdoor lot must be stored first. |
| DD-03 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/observability.ts#getStorageStatus` (now uses `storageAirForDay` with `state.clock.phase`) | `tests/unit/engine/v6-drydown-moisture-farmer.test.ts`: at a wide-diurnal-swing day and night phase, `get_storage_status.equilibriumMoisturePct` and `airTemperatureC` equal the `manage_storage action=aerate` values — pass | The readout now uses the same phase-air authority as the aeration mutation. |
| DD-04 | Low | **Implemented and verified** | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` | `tests/unit/engine/v6-drydown-moisture-farmer.test.ts`: 14% soybean → `wet_holding`, 12% soybean → `dry_safe`, 14% corn → `dry_safe` — pass | Status band now uses the crop's catalog `safe_storage_moisture_pct.max` (fallback 15), so oilseeds/lower-ceiling grains are classified correctly. |
| DD-05 | Low | **Implemented and verified** | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` and `#createZonedHarvestWorkOrder`; `src/farmbench/tools/registry/field-work.ts` harvest description | `tests/unit/engine/v6-drydown-moisture-farmer.test.ts`: `harvest_field` with `forecastMinC` returns `ignoredArgs: ['forecastMinC']` and `forecastSource: 'seeded'` — pass | A caller `forecastMinC` is echoed as ignored instead of silently dropped; the seeded forecast remains authoritative for the frost gate. |
| DD-06 | Low | **Implemented and verified** | `src/farmbench/tools/registry/storage.ts#PROVISIONAL_DRYER_FUEL_LITRES_PER_BU` (now exported, derived from gallons × `DRYER_LITRES_PER_GALLON`), `#resolveDryer`; `src/farmbench/engine/automation-effects.ts#autoGrainDrying` | `tests/unit/engine/v6-drydown-moisture-farmer.test.ts`: provisional litre rate equals `dryerBatchFuelGallons(1000, 7) × DRYER_LITRES_PER_GALLON` and `planDryerBatch.fuelLitres` agrees — pass | Dryer fuel is now a single litres-per-bushel-per-point unit in the provisional default and automation default; the planner litres match the gallons authority. |
| DD-07 | Resolved | **Re-verified (still resolved)** | `src/farmbench/engine/storage-logistics.ts#storageAirForDay` → `resolveAerationHumidity`; called by `aerateStorage`/`aerateGrainLot` | source-verified; `tests/unit/engine/v6-drydown-moisture-farmer.test.ts` exercises the aeration path | None |
| DD-08 | Refuted | **Re-verified (still refuted)** | `src/farmbench/tools/input-schema-fallbacks.json` (`manage_storage` includes `targetMoisturePct`, `availableHours`); `src/farmbench/tools/registry/storage.ts#dryBatch` reads both | source-verified | None |

### Unrelated pre-existing failures observed

`tests/unit/engine/drying.test.ts` "a staged wet lot is priced by wet holding, not open air" (shrink-loss mismatch, untouched code) and `tests/unit/ambient-humidity-aeration-farmer.test.ts` (3 tests: two `refuel_dryer` VALIDATION_ERROR and one aeration air-temperature expectation) fail on untouched paths and are outside this report's finding scope. They were not fixed.
