# Stage 5 — Best and worst field conditions

**Stage verdict: Fully functional** (persisted weather/soil condition drives wear, rate, grounding, refusal and grade; the agent sees the gates before committing).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `weatherWearMultiplier` and `machineGrounded` use persisted condition | source-verified | `machinery.ts#weatherWearMultiplier` (179) reads soil water fraction/temperature/trafficOverride; `#machineGrounded` (722) = `condition < GROUNDED_CONDITION (40)` |
| `machineWorkRateFactor` scales cut rate with condition | source-verified | `machinery.ts#machineWorkRateFactor` (375): 0 below 40, 0.8–0.9 for 40–69, 1.0 at 70+; consumed by scheduler progress (index.ts:1111–1114) |
| Trafficability gate and priced mud override | source-verified | `scheduler` pauses on untrafficable ground unless `trafficOverride`; `forcedWorkWeatherContext` + `weatherWearMultiplier` FORCED multiplier (1.5) and `terrainFuelUplift` (0.1) |
| Bloom-stage and cut-window gate at completion | source-verified | `flower-contract.ts#flowerHarvestReady` (130): flowering + cutsThisYear < expected + catalog window; rechecked in `applyFlowerHarvestCompletion` (1402–1412) |
| Rain/frost/heat affect grade, not just an alert | source-verified | `flower-quality.ts#flowerHarvestGrade` (delay, disease, damage, hot flowering days via `FLOWERING_HEAT_RULES`), `weather.ts` flower rain sensitivity (cut_flowers 2, sunflower_flowers 2) |
| Trafficability, bloom stage, forecast and cooler availability reach observation | source-verified | `observe.ts`/`observe-views.ts` field view exposes `flowerCutting` {cutsThisYear, expectedCutsPerYear, gddToNextCut, enablingTool harvest_field}, `predictedFloweringDay`, `floweringHotDays`, `trafficable`; `observe-alerts.ts#flowerCoolerAlerts` |

## Complete trace

- **Public tool/action and exact schema.** `get_observation`, `get_fields`, `get_field_status`, `get_forecast`, `get_crop_guide`, `get_machinery_status`; booking via `harvest_field` with optional `zoneId`/`zones[]`, `trafficOverride` on the work order.
- **Registration and availability predicate.** Observation tools are phase `'*'`; `harvest_field` is phase M/A/E from `fieldWorkToolEntries`; no hidden forecast oracle — weather is the shared seeded stream.
- **Handler → engine mutation.** None at read time. At completion, `applyFlowerHarvestCompletion` rechecks `flowerStandHarvestReady`; `harvestQualityOverlay` and `flowerHarvestGrade` derive grade from persisted stand health and weather; `applyMachineWear` at night prices mud/frozen/forced wear via `weatherWearMultiplier`.
- **Scheduler/Night caller.** `runScheduler` applies `machineWorkRateFactor` to progress hours; night `createMachinerySystem` applies condition loss and cold exposure from persisted weather; `trafficOverride` is booked into work-order effect data and priced.
- **Persisted state and invariants.** `field.soil.waterFraction/temperatureC/trafficable`, `field.cropStand.stage/cumulativeQuality/flowerCutting`, `machine.condition/mudWorkHours/weatherWearDeltaPct`, lot `storageQuality.flowerQuality`; invariants validate cut counters (`state/invariants.ts:1141–1147`).
- **Observation/alert.** Bloom window readiness, GDD to next cut, predicted flowering day, hot-day count, trafficability and cooler status are disclosed; a cooler outage or full cooler emits a notice with an enabling tool.
- **Ledger/NAV settlement.** Wear and mud/fuel uplifts post through `postWorkOrderCosts`; quality changes the graded lot's `valueCentsPerUnit`, which is what sale settlement consumes.
- **Exact source symbols.** `machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`, `#machineGrounded`, `#machineWorkRateFactor`, `#GROUNDED_CONDITION`, `#COLD_WEAR_MULTIPLIER`; `flower-contract.ts#flowerHarvestReady`, `#flowerCutWindowAllows`; `flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`; `crop-completion.ts#applyFlowerHarvestCompletion`; `observe-views.ts` flowerCutting view (3395–3412); `observe-alerts.ts#flowerCoolerAlerts`.

## Notes

- Worst case (mud/frost/rain on open blooms) is consequential: mud/frost multiply wear and burn, forced work is priced, untrafficable work pauses by default, and rain/hot-bloom damage lowers the persisted grade before the lot is minted.
- Best case (dry trafficable bloom block, cool dry holding forecast) is reachable: a serviceable cooler stamps its setpoints onto the held lot (`applyFlowerHarvestCompletion` 1542–1549), feeding flower-quality Night decay with cooler conditions rather than `NO_COOLER_*` fallbacks.

Back to the [pack index](README.md).
