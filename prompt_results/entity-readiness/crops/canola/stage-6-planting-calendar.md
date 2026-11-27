# Stage 6 — Planting calendar: right, too early, too late

Checks whether canola's window, optimum, soil-temperature gate, final-planting void and recovery paths are live and reachable.

## Persona question

Can the agent plant early in a cool window, is late planting compressed/voided, and can a failed stand be replanted or claimed as prevented planting?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Catalog window Mar 15–Apr 15 and optimum Apr 1–15 are read by the engine | source-verified | `canola.json:11-31`; `catalog/crops.ts#withinPlantingWindow:191` and `#cropCalendarWindow:178` have **no production callers** (only validation at `:105-112`) | **Fail (CAN-12)** |
| `PLANTING_SLOPES` early-spring optimum and `plantingDateYieldFactor` live | source-verified | `timing-curves.ts#PLANTING_SLOPES:34`, canola `:71-76` (optimalDay 115 = Apr 25 Jan-basis, lossPerDayEarly 0.003), `#plantingDateYieldFactor:138`; `crop-completion.ts:490-502` | Pass (optimizer differs from catalog — CAN-12) |
| `soilTemperatureGate` live for canola (calibrated variant not applicable) | source-verified | `timing-curves.ts#soilTemperatureGate:179`, canola minSoilTempC 5 `:75`; `crop-zones.ts:328-330`; `calibratedPlantingCropForCrop:305` returns null for canola | Pass |
| Final planting day 140 and `FINAL_PLANTING_VOID_FACTOR=0.7` live | source-verified | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS:721` canola 140 `:728`, `#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795`; `crop-completion.ts:507-514` | Pass |
| Replant rebinding seed/labour/machine and new stand | source-verified | `registry-work-order-planting.ts:449-452` (`replant` guard), `crop-completion.ts:449-470`; but `REPLANT_TRIGGERS` only corn/soybean (`timing-curves.ts:397-408`) so canola gets no trigger | **Fail for canola (CAN-04)** |
| Insurance prevented-planting uses day-140 calendar | source-verified | `insurance-engine.ts#preventedPlantingCentsForCrop:185`; `tools/registry/insurance.ts:285-288` returns `UNSUPPORTED_CROP` for canola (no RMA profile) | **Fail (CAN-13)** |
| Early window reachable under phase locks | source-verified | `plant_field` phase `*` (`field-work.ts:93`); no canola-specific state prerequisite | Pass |

## Full trace

- **Public tool/action + schema:** `plant_field` (schema keys `seedUnits`, `seedUnit`, `populationFactor`, `finalPlantingOverride`, `trafficOverride`, `machineId`, `operator`, `varietyId`), `activate_work_order`, `claim_prevented_planting` (`crop`, `acres`, `eventId`), `get_replant_advice`, `get_field_status`, `get_observation`.
- **Registration/availability:** `field-work.ts:86` group, `tools/registry/insurance.ts:269`, `registry/scheduler.ts#activate_work_order:291`; duplicate guard and `availableToolsForState` as usual.
- **Handler:** `createPlantingWorkOrder` (`registry-work-order-planting.ts:591-672`) computes `populationFactor`, writes `effectData`, binds or queues; `claimPreventedPlanting` refuses non-RMA crops at `:285-287`.
- **Engine mutation:** `applyPlantCompletion` (`crop-completion.ts:440-740`) applies `plantingFitness` × `lateInsuranceFactor` × seedbed/setup/lime factors and creates `cropStand` with catalog GDD target; `finalPlantingCoverage` voids coverage past day 140.
- **Scheduler/Night caller:** `scheduler/index.ts#runScheduler` executes bound orders; Night insurance settlement via finance system (`systems.ts:206`).
- **Persisted state + invariants:** `workOrder.status/effectData`, `field.cropStand` with `plantingDay/plantingYear/predictedFloweringDay`, `programsState` acreage reports; `state/invariants.ts` validates clock/order state.
- **Observation/alert:** `plantingWindowsForCrop` (`tools/work-order-planning.ts:146`) publishes legacy-slope optima; `plantingWindowDeadlines:202` emits `planting_window` deadlines with `enablingTool: 'plant_field'`; `get_replant_advice` marks canola unsupported (`observability.ts:1315,1343`).
- **Ledger/NAV settlement:** planting posts seed/fuel/labour; prevented-planting indemnity would post other-income (unavailable for canola).
- **Exact symbols:** `catalog/crops.ts:105,178,191`; `timing-curves.ts:71,138,179,305,397,721,728,782,795`; `crop-completion.ts:490,507,640`; `registry-work-order-planting.ts:449,591`; `registry/insurance.ts:285,334`; `tools/work-order-planning.ts:146,202`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Planting/activation/insurance tools and schemas complete. |
| Reachable | Pass | Early window is phase-`*`; work order binds/queues. |
| Executed | Pass | Bound orders plant real stands; late coverage voided. |
| Effective | **Fail** | Catalog window ignored, 0.65 stand ignored, canola replant trigger absent, prevented-planting claim refused. |
| Observable/recoverable | Partial | Deadlines published; canola-specific replant/insurance recovery missing. |
| Settled/durable | Pass | Stand/history persist across ticks and years. |
| Repeatable/economical | Partial | Second season replants truthfully where triggers exist; canola guard paths incomplete. |

## Stage verdict

- Technical support: **Partial** — planting works; calendar/recovery mechanics for canola are incomplete.
- Economic viability: **Not verifiable** — source-only.
