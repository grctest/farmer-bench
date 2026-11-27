# Stage 7 — Growth and monitoring

**Verdict: Partially functional.** Stand creation and daily GDD/stage/quality advancement are fully wired, predicted flowering is published, and input costs settle into lot value. Stage names are generic (`vegetative`/`flowering` rather than tillering/heading) and `get_field_status` omits projected grain protein (B-05). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| `createCropStand` | `phenology.ts:202`; live `crop-completion.ts:640`, `crop-zones.ts:461` | source-verified | Executed |
| `gddForDay`/`stageForGdd`/`advanceStandDayWithClimate` | `phenology.ts:254,280,739`; agronomy tick `agronomy.ts:551-562` | source-verified | Executed |
| `effectiveGddForDay`/`photoperiodFactor` | `phenology.ts:709,665`; live in `agronomy.ts:562`, `phenology.ts:729` | source-verified | Executed |
| `dailyQualityProduct` stage-gated | `phenology.ts:414`; consumed `:375,637`, `yield.ts:30-32` | source-verified | Effective |
| Stages planted→emergence→vegetative→flowering→grain_fill→mature | `phenology.ts:35-43,279-294`; generic, not tillering/heading | source-verified | Partial (B-12) |
| `predictedFloweringDayFor` published | `phenology.ts:13-33`; `get_field_status:303` | source-verified | Observable |
| `get_field_status` publishes population/stage/water-N stress | `observability.ts:296-305` (`emergedPlantsPerAcre`, `crop.stage`, `waterStressKyStage`, `etDeficitFactor`) | source-verified | Observable |
| Projected grain protein in `get_field_status` | absent; separate `get_malting_n_guidance` `observability.ts:883-968` | source-verified | Gap (B-05) |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (`observability.ts:182-190`), `get_crop_guide` (`:777`), `get_malting_n_guidance` (`:883-890`), `get_zone_detail` (`:378`), `scout_field`; all read-only `phase: '*'`, no prerequisite. `advance_one_day`/sleep advance the clock through `parseSleepRequest`.
- **Registration/availability predicate.** Single registrations; `availableToolsForState` phase/domain only (`registry.ts:498-517`); read-only tools callable in reflection (`tools.md:24`).
- **Handler.** `get_field_status.invoke` maps stand telemetry (`:296-317`); `get_malting_n_guidance.invoke` computes a response surface and seed germination projection (`:911-966`); `buildObservation` (`observe.ts`) assembles alerts/deadlines.
- **Engine mutation.** `advanceStandDayWithClimate` updates `gddAccrued`, `stage`, `cumulativeQuality`, `infectionPressure`, `floweringHotDays`; `applyCropNutrientUptake` draws nutrients (`agronomy.ts:754`); stored crop quality ages at night (`agronomy.ts:1365`).
- **Scheduler/Night caller.** Agronomy tick runs in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-45`), night domain passes (`labor-system.ts#runNightDomainPasses`), `runTick` invariant gate (`:103`).
- **Persisted state + invariants.** `FieldState.cropStand` (population, stage, GDD, quality history, predicted flowering, telemetry), `fieldHistory`; `assertStateInvariants` crop-stand quality-ledger and sensitivity-sum checks (`invariants.ts:11`).
- **Observation/alert.** `get_field_status`/`buildObservation` publish predicted flowering, moisture forecast, stress flags, work-order alerts and enabling tools; protein gap noted; advisories for low population, REI, spray windows.
- **Ledger/NAV settlement.** Growing-crop value (`crop-valuation.ts#growingCropValueCents`), input/fertilizer costs posted at application, `FORCED_LIQUIDATION_HAIRCUTS` growing-crop haircut in `scoring.ts`; no terminal cash until harvest/sale.
- **Exact source symbols.** `phenology.ts#createCropStand:202`, `#stageForGdd:280`, `#dailyQualityProduct:414`, `#advanceStandDayWithClimate:739`, `#predictedFloweringDayFor:13`; `agronomy.ts:551-562,754,1365`; `observability.ts#getFieldStatus:182`, `#getMaltingNGuidance:883`.
- **Evidence class.** `source-verified`. `runtime-probed`: none.

## Gaps carried forward

B-05 (no protein projection on `get_field_status`), B-12 (generic stage vocabulary). Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md).
