# Stage 4 — Settings, moisture and calibration

**Stage verdict: Partially functional** — moisture-derived settlement and combustion risk are live; the baler calibration interval exists and has a live quality debit, but no bale density/size setting is persisted on the machine or lot, and a duplicate machinery-side calibration branch is dead.

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `manage_forage {action:'schedule', operation:'bale_forage'}` + `createOperationWorkOrder` (effect `forage_field`); `calibrate_equipment {kind:'baler'}` via `calibrateToolEntry`; `configure_machine` for settings. | source-verified |
| Registration / availability | `CALIBRATION_KINDS` includes `baler`; `CALIBRATION_INTERVAL_DAYS.baler = 365` (planter 365, sprayer 180, combine 365, tyres 365). `calibrateToolEntry` requires a catalog-applicable `kind`. | source-verified |
| Handler | `forage.ts#applyForageWorkOrderCompletion` (live bale settlement authority), `#baleForage`, `#beginForageCut`/`#advanceCuring`; `machinery-system.ts#applyCalibrationConsequences` (duplicate notice branch). | source-verified |
| Engine mutation | Moisture read from windrow (`windrow.moisturePct`), not a caller label. `WET_BALING_SEVERE_MOISTURE_PCT = 22` (alfalfa catalog). `moistureFactor = moisture ≤ safe max ? 1 : 0.75`; combustion risk derived from moisture above the safe band ceiling. | source-verified |
| Scheduler / Night caller | `machinery-system.ts#applyCalibrationConsequences` runs each tick (line ~665); `forage.ts#advanceForageNight` applies nightly combustion/spoilage. | source-verified |
| Persisted state / invariants | `state.extendedSystems.forage.fields[]` windrow (cutDay, moisturePct, status curing/ready/baled), `lots[]` with `moisturePct`, `qualityPct`, `combustionRiskPct`, `grade`; `machine.calibrationDays['baler']`. Invariants bound moisture/quality fields. | source-verified |
| Observation / alert | `buildObservation` → `projectForageWindrows` discloses moisture, safe band 15–18%, `daysToBaleWindow`; `combustionRiskReadouts` publishes persisted risk with `manage_storage` enabling tool; `BALER_UNCALIBRATED` / `MOWER_UNCALIBRATED` notices. | source-verified |
| Ledger / NAV | Wet-bale combustion loss posts `losses` debit / `inventory` credit once per hit (`forage.ts#advanceForageNight:857–874`); bale storage cost posted at intake; no caller-supplied price enters settlement. | source-verified |

## Gate assessment

- **Exposed / Reachable** ✅ — the agent sees windrow moisture and forecast before baling; cut alfalfa at 20–30% must cure to the safe band; a generic bale_forage order is refused until a `manage_forage` windrow plan exists.
- **Executed** ✅ — `baleForage` refuses `moisture ≥ 22` with `WET_BALING_COMBUSTION_RISK`; below-severe but above-band bales are minted with a `combustionRiskPct`; a wet lot takes a nightly seeded combustion draw plus quality dock.
- **Effective** ✅ — moisture changes value (0.75 factor) and risk; calibration debit changes quality (6% when overdue) through the live forage path.
- **Observable / recoverable** ✅ — safe band, `daysToBaleWindow`, combustion risk and enabling tools published; blocked bale requeues after drying (`scheduler/index.ts#requeueBlockedWorkOrder`).
- **Settled / durable / repeatable** ✅ — combustion once per lot-night, balanced loss posting; persisted moisture/quality survive ticks.
- **Technical caveat** ⚠️ — no persisted bale density/size setting (BH-BALE-SETTINGS); `L-<order.id>` calibration lookup is dead (BH-DEAD-CAL-BRANCH). Both are Medium, not core-loop blockers because the live quality debit exists.

## Evidence matrix

| Claim | Value | Source |
|---|---|---|
| Harvest moisture (alfalfa) | 20–30% | `forage.ts#FORAGE_CROPS.alfalfa.cutMoistureBandPct` (catalog-derived) |
| Safe storage band | 15–18% | `forage.ts#FORAGE_CROPS.alfalfa.safeMoistureBandPct` |
| Severe bale refusal | ≥22% → `WET_BALING_COMBUSTION_RISK` | `forage.ts#WET_BALING_SEVERE_MOISTURE_PCT`, `#baleForage:1015–1017` |
| Combustion max loss | 20%/night, 0.02 + risk/400 share | `forage.ts#FORAGE_COMBUSTION_MAX_LOSS_SHARE`, `:840–849` |
| Calibration kinds/interval | baler 365 d; published set matches prompt | `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` |
| Live baler quality debit | 6% when overdue | `forage.ts#applyForageWorkOrderCompletion:1356–1368`, `calibration.ts#balerCalibrationLossPct` |
| Dead duplicate lookup | `L-${order.id}` never minted (live id `L-FORAGE-...`) | `machinery-system.ts:1412–1416`; `core/ids.ts#canonicalForageInventoryLotId` |
| No density/size field | absent in current source | grep of `src/farmbench/engine`, `src/farmbench/tools` |

**Resolved since prior audit:** BH-WET-FUEL — `scheduler/index.ts#reverseWorkOrderCosts` reverses the cure-blocked bale's posted fuel/wear; the baler has no tank to drain. Verified, not re-reported.

Back to the [pack index](README.md).
