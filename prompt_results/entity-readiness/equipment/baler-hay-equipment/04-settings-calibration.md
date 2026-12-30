# 4. Settings, moisture and calibration

## Scope

Alfalfa cut at 20–30% must reach a safe 15–18% before baling; the bale order reads actual forage moisture (not a caller label); wet baling raises a spontaneous-combustion risk with a real Night consequence; bale density/size settings persist on the lot; the `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` / `applyCalibrationConsequences` seam for the baler.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Moisture bands published (safe 15–18, cut 20–30) | `src/farmbench/engine/forage.ts#FORAGE_CROPS` (71, from `grainHandlingCatalog` alfalfa `safe_storage_moisture_pct` 15–18, `typical_harvest_moisture_pct` 20–30) | source-verified | Pass (alfalfa target 18, safe 15–18, cut 20–30) |
| Bale reads actual windrow moisture, not caller label | `forage.ts#baleForage` (1054) reads `windrow.moisturePct`; `manage_forage`/`createOperationWorkOrder` never accept a moisture argument | source-verified | Pass |
| Wet windrow refused at completion | `baleForage` (1068) `WET_BALING_SEVERE_MOISTURE_PCT` (22) → `WET_BALING_COMBUSTION_RISK`; below-ready → `PREREQUISITE`; refusal returns a `FORAGE_BALE_BLOCKED` notice and retains the windrow | source-verified | Pass |
| Wet-bale combustion risk stamped and consumed at Night | `baleForage` (`combustionRiskPct` scaled on the safe-band ceiling); `advanceForageNight` (799) `forage.combustion` draw → kg loss + `losses`/`inventory` ledger + `FORAGE_COMBUSTION` notice | source-verified | Pass |
| Wet lot sale gate | `forage.ts#forageLotSaleBlockReason` (320), `haySiloHeatingRisk` (304); called from `src/farmbench/tools/registry/markets.ts` (1248) | source-verified | Pass |
| Bale density / size setting persists on lot | (none found) | source-verified | **Fail — no seam (F-BAL-05)** |
| Calibration kinds include baler (365 d) | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (39), `#CALIBRATION_INTERVAL_DAYS` (76; `baler: 365`), `#balerCalibrationLossPct` (140; 6%) | source-verified | Pass |
| Calibration effect wired to real bale quality | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` (1363; `balerOverdue` × `(1 − balerCalibrationLossPct/100)`) → `baleForage` `settledQuality` | source-verified | Pass (single live authority) |
| Night calibration branch | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1288; baler branch ~1480) looks up `L-${order.id}` | source-verified | **Fail — dead branch (F-BAL-04)** |
| New baler arrives calibrated | `buy_machine` → `deliveredCalibrationDays` (336: plant/spray/harvest only) | source-verified | **Fail — new baler overdue day 1 (F-BAL-06)** |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `manage_forage status` (windrow `moisturePct`, `safeMoistureBandPct`, `cutMoistureBandPct`, `baleWindowDays`); `calibrate_equipment` (`kind: 'baler'`); `manage_forage schedule op=bale_forage`. |
| Registration / availability | `forageToolEntries` (24.85); `calibrateToolEntry` (69); `get_machinery_status` publishes `calibration.overdueKinds`. |
| Handler | `manage_forage schedule` requires a windrow; completion → `applyFieldOperationCompletion` → `applyForageWorkOrderCompletion` → `baleForage`. |
| Engine mutation | `baleForage` stamps `moisturePct`, `qualityPct`, `combustionRiskPct`, `valueCentsPerKg`, `foragePriceFactor`; `advanceForageNight` applies combustion/spoilage. |
| Scheduler / Night caller | `createSchedulerSystem` (completion), `createMachinerySystem` (`applyCalibrationConsequences`), `createLaborSystem` (`advanceForageNight`). |
| Persisted state & invariants | `extendedSystems.forage.lots[]`, `state.inventory` `hay` lot, `machine.calibrationDays`. |
| Observation / alert | `manage_forage status` lots with `combustionRiskPct`; `get_observation` forage lots `heatingRisk`; `FORAGE_COMBUSTION`, `FORAGE_BALE_BLOCKED`, `BALER_UNCALIBRATED` notices. |
| Ledger / NAV settlement | Combustion/spoilage post `losses` debit / `inventory` credit; bale mint multiplies `quantityKg` so NAV moves. |
| Exact source symbol(s) | `src/farmbench/engine/forage.ts#baleForage`, `#applyForageWorkOrderCompletion`, `#advanceForageNight`, `#forageLotSaleBlockReason`; `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#balerCalibrationLossPct`; `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`. |

## Detail

- **Moisture gate** — `baleForage` refuses `windrow.moisturePct >= 22` (`WET_BALING_COMBUSTION_RISK`) and a not-ready windrow (`PREREQUISITE`). The 15–18% safe band drives the price factor (`moistureFactor 0.75` above the ceiling) and the combustion-risk percentage; the windrow's moisture is a persisted state value, never a caller argument.
- **Combustion** — a bale at 18–22% carries a nightly draw; a hit consumes kg and posts a balanced loss + `FORAGE_COMBUSTION` notice. Bales above 22% are refused at sale.
- **Calibration** — 365-day expiry; live seam at `applyForageWorkOrderCompletion`; the Night branch that looks for `L-${order.id}` is dead (F-BAL-04).
- **Bale settings** — no density/size seam exists (F-BAL-05).

## Stage status

**Partially functional (source-verified).** Moisture gate, combustion and a live calibration seam exist; bale density/size is missing and the Night calibration branch is dead. No runtime probe.
