# Stage 6 — Planting calendar: right, too early, too late

**Verdict: Partially functional.** The Aug 25–Oct 5 window, day-290 final-planting date, soil-temperature gate, coverage void, crusting/replant triggers and replant work order are live. The applied optimum (Jan day 274 ≈ Oct 1) disagrees with the catalog optimum (Sep 1–20), winter wheat is excluded from the calibrated Plan 29 curve, and the cross-year planting-to-harvest span has no live scheduler consumer (WW-01).

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| Catalog window Aug 25–Oct 5; optimal Sep 1–20; final day 290 | `winter_wheat.json:11-31`; `timing-curves.ts#FINAL_PLANTING_DAYS:723` (Jan-based day 290 = Oct 17) | source-verified | Exposed | pass |
| `PLANTING_SLOPES` has a winter-wheat autumn optimum | `timing-curves.ts#PLANTING_SLOPES:47-52` (`optimalDay: 274`, Jan-based) | source-verified | Exposed | partial (WW-08) |
| `plantingDateYieldFactor`/`calibratedPlantingYieldFactor` live | `crop-completion.ts:496-503` — winter wheat uses the legacy factor because `calibratedPlantingCropForCrop()` returns null (`timing-curves.ts:305-311`) | source-verified | Executed | pass with caveat (WW-08) |
| `soilTemperatureGate` live (min 4 °C) | `crop-completion.ts:523-530` via `germinationFactor`; `crop-zones.ts:324-330` | source-verified | Executed | pass |
| `finalPlantingCoverage` / `FINAL_PLANTING_VOID_FACTOR (0.7)` live | `crop-completion.ts:507-514`; `timing-curves.ts#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795` | source-verified | Effective | pass |
| Too-early rank growth / too-late vernalization & winter survival | timing lossPerDayEarly=0.002 and lossPerDayLate=0.005 (`timing-curves.ts:49-50`); no explicit rank-growth or vernalization penalty on the late path | source-verified | Effective | partial (WW-08) |
| Replant work order rebinds seed/labour/machine and makes a new stand | `registry-work-order-planting.ts#createPlantingWorkOrder` with `replant: true`; `crop-completion.ts:640-678` writes a new stand; `registry.ts:262-266` requires field/crop/seed_units | source-verified | Executed | pass |
| Insurance prevented-planting uses the day-290 calendar | `registry/programs.ts:538` restricts eligible crops to corn/soybean/winter_wheat; `insurance-engine.ts` reads `finalPlantingDayForCrop` | source-verified | Effective | pass |
| Planting→harvest span is schedulable across the Day-365 boundary | catalog `year_offset=1` is only consumed in `crops.ts` validation; no scheduler consumer; default horizon 365 days | source-verified | Reachable | **fail** (WW-01) |

## Full trace

**Public tool/action + exact schema.** `plant_field` (field_work, `*`) with required alternatives `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits` (`registry.ts#REQUIRED_TOOL_ARGS:262-266`); accepts `variety`, `seedLotId`, `finalPlantingOverride`, `replant`, `machine_id`, `operator`, `trafficOverride`, `growthStageAtApplication` (for split N). Calendar conversion is internal: `janDayOfYearFromRunDay(completedClock.day)` at `crop-completion.ts:495`. (source-verified)

**Registration/availability predicate.** Single registration; `registry.ts:432-441` uniqueness; `providerVisibleTools():520`; `availableToolsForState():498-504`. `plant_field` is available from opening state but refuses a perennial-occupied or untrafficable field (`field-work.ts:102-112`). (source-verified)

**Handler.** `registry-work-order-planting.ts#createPlantingWorkOrder` (seed inventory, cash check at `:683-695`, work-order creation); `crop-completion.ts#applyCropWorkOrderCompletion` settles `plant_crop` via `createCropStand` at `:640-678`. (source-verified)

**Engine mutation.** Writes `field.cropStand` with `plantingDay`/`plantingYear`, `gddTarget` (catalog 1650 or `varietyGddTarget`), `vernalizationIncluded`, population/quality factors, `predictedFloweringDay`; consumes seed inventory and posts seed/operation costs. (source-verified)

**Scheduler/Night caller.** `scheduler/index.ts#runScheduler` (registered in `systems.ts:166`) advances work orders; `agronomy.ts#createAgronomySystem` advances stand GDD each tick and carries `yearIndex` forward at day 365 (`phenology.ts:778-781`). (source-verified)

**Persisted state + invariants.** `CropStand.plantingYear`, `plantingDay`, `qualityHistory[].yearIndex` survive the boundary; `assertStateInvariants` validates stand dates (`state/invariants.ts:571-580`) and quality accumulator day closure (`phenology.ts:347-353`). (source-verified)

**Observation/alert.** `get_field_status` publishes `predictedFloweringDay`, `gddAccrued`, `crustLossPct`, `replantRecommended`, `establishment`, `predictedHarvestMoisture` (`observability.ts:295-357`); `observe-alerts.ts` publishes planting-window and frost deadlines. (source-verified)

**Ledger/NAV settlement.** Seed cost and field operation costs post at order creation/settlement; standing-crop value enters NAV via `crop-valuation.ts#growingCropValueCents` using the stand valuation written at planting (`crop-completion.ts:662-677`). (source-verified)

**Exact source symbols.** `catalog/crops.ts#cropCalendarWindow:178`, `#withinPlantingWindow:192`; `timing-curves.ts#PLANTING_SLOPES:47`, `#plantingDateYieldFactor:138`, `#soilTemperatureGate:179`, `#calibratedPlantingCropForCrop:305`, `#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795`; `registry-work-order-planting.ts#createPlantingWorkOrder`; `crop-completion.ts:495-530,640-678`; `varieties.ts#maturityDay:288`. (source-verified)

**Findings touching this stage.** WW-01 (Critical), WW-08 (Medium), WW-11 (Low). See `findings-and-fixes.md`.
