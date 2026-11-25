# Step 3 — Planned split map

Every entry below is a **proposal**. Nothing was applied. Line numbers are current-source evidence from the AST scan in [step-1](step-1-inventory.md). Each hub keeps its old filename, all `@lat:` backlinks, and `export { … } from './leaf.ts'` re-exports so callers and barrels are unchanged.

## 3.1 `src/farmbench/engine/observe-views.ts` (2,088 → hub ~120 lines)

| New file | Symbols moved (current lines) |
|---|---|
| `engine/observe-views-constants.ts` | `MAX_OBSERVED_NOTICES` (`:3`), `NEAR_TERM_DEADLINE_DAYS` (`:6`), `TERMINAL_WORK_ORDER_STATUSES` (`:8-12`) |
| `engine/observe-views-sales.ts` | `SALES_SLICE_PRUNE_ORDER` (`:216-230`), `boundSalesSlices` (`:238-248`), `grainStorageView` (`:255-303`), `buildSalesObservationSlices` (`:310-828`, 519 lines) |
| `engine/observe-views-context.ts` | `winterisationFreezeForecast` (`:831-861`), `workOrderGateView` (`:863-907`), `buildObservationContext` (`:909-1666`, 758 lines) |
| `engine/observe-views-tail.ts` | `buildObservationTail` (`:1668-2088`, 421 lines) — imports sales leaf; `import type { … }` for the context result to avoid a runtime cycle |

Hub `observe-views.ts` becomes `export { … } from` the four leaves. `engine/observe.ts:1053-1072` is unchanged. `function-size` hazard: never inline the sales helper into `buildObservationContext` (758 + 519 > 800).

## 3.2 `src/farmbench/tools/registry/finance.ts` (2,019 → hub ~180 lines)

`financeToolEntries` (`:152-2019`) is one array of 20 tools. Split into six `readonly OrderedToolDefinition[]` leaves, preserving each entry's `order` and relative order (registry hash and `reference:check` depend on it):

| Leaf | Tools (current `name:` lines) |
|---|---|
| `finance-lending.ts` | `borrow_operating_line` (156), `repay_operating_line` (188), `request_emergency_micro` (215), `refinance_loan` (298) |
| `finance-upkeep.ts` | `defer_upkeep` (397), `get_upkeep` (518), `complete_upkeep` (571) |
| `finance-outlook.ts` | `get_upcoming_obligations` (663), `project_cash_flow` (717) + `upcomingNamedDeadlines` helper (`:115-147`) |
| `finance-credit.ts` (existing) | `get_credit_status` (782), `get_lender_status` (877) — append to existing leaf, do not create a duplicate |
| `finance-programs.ts` | `get_fsa_payment` (1011), `file_acreage_report` (1078) |
| `finance-coop.ts` | `get_coop_equity` (1171), `join_coop` (1210), `coop_capital_call` (1280), `schedule_coop_capital_call` (1368), `record_coop_failure` (1473), `leave_coop` (1510) |
| `finance-income.ts` | `post_custom_offer` (1572), `record_ancillary_income` (1625) + `OWNER_ANCILLARY_HOURS_AVAILABLE` (`:105`, used at `:1735`) |

Hub keeps `// @lat:` at `:149-150` and spreads the arrays in the exact original order, including `...financeCreditToolEntries`, `...financeFilingsToolEntries`, `...financeTaxToolEntries` at `:100-102` (do not move these spreads). `tools/registry.ts:35,146` unchanged.

## 3.3 `src/farmbench/tools/registry/advanced-systems.ts` (1,784 → hub ~60 lines)

| Leaf | Tool constants (current lines) |
|---|---|
| `advanced-systems-options.ts` | `optionsTool` (`:111-176`), `openOptionTool` (`:568-748`), `settleOptionTool` (`:750-883`) |
| `advanced-systems-forward.ts` | `rollForwardContractTool` (`:885-1030`), `cancelForwardContractTool` (`:1032-1175`), `claimForceMajeureTool` (`:1177-1268`) |
| `advanced-systems-ecosystem.ts` | `ecosystemTool` (`:178-221`), `enrollEcosystemTool` (`:1270-1397`), `verifyEcosystemTool` (`:1399-1467`), `settleEcosystemTool` (`:1469-1550`) |
| `advanced-systems-readouts.ts` | `managementZonesTool` (`:1552-1651`), `geneticsTool` (`:1653-1665`), `climateTool` (`:1667-1698`), `humanBaselinesTool` (`:1700-1721`), `competitorsTool` (`:1723-1759`) |
| existing `advanced-systems-negotiation.ts` | `negotiationTool`, `openNegotiationTool`, `makeNegotiationOfferTool`, `settleNegotiatedSaleTool`, `supplyShocksTool` — fold in rather than duplicate |

Hub keeps `advancedSystemsToolEntries` (`:1763-1784`) and the `// @lat:` at `:1761`. `tools/registry.ts:184-186` filter on `get_delegation_status` must stay verbatim.

## 3.4 `src/farmbench/runner/dispatcher.ts` (1,648 → hub ~120 lines)

Dependency order is `types → envelope → session → invoke`; never reverse it.

| New file | Symbols (current lines) |
|---|---|
| `dispatcher-types.ts` | `SessionPersistence` (`:221-227`), `SessionOptions` (`:230-239`), `ToolSession` (`:243-295`), `ToolEnvelopeBase` (`:298-319`), `ToolFailureData` (`:322-331`), `ToolEnvelope` (`:334-338`), `SessionOperatorTelemetry` (`:501-522`), `BatchCall` (`:1550-1554`) |
| `dispatcher-envelope.ts` | `isSuccessfulEnvelope` (`:341-345`), `isFailedEnvelope` (`:348-352`), `envelope` (`:584-619`), `rejectedToolEnvelope` (`:629-639`), `envelopeAfterBudgetClosure` (`:704-716`), `stripUndefinedValues` (`:745-759`), `hasUndefinedArg` (`:762-772`) |
| `dispatcher-session.ts` | `createSession` (`:355-441`), `shouldIncludeYesterday` (`:444-459`), `chargeSessionRound` (`:462-476`), `availableToolsForSession` (`:479-493`), `sessionState` (`:496-498`), `sessionOperatorTelemetry` (`:525-557`), `snapshotCached` (`:560-578`) |
| `dispatcher-invoke.ts` | `closePhaseAtRoundLimit` (`:642-701`), `clampSleepToHorizon` (`:724-736`), `idempotencyKey` (`:775-793`), `invokeTool` (`:798-820`), `invokeToolInternal` (`:823-869`), `invokeToolCore` (`:881-1528`, 648 lines), `availableTools` (`:1531-1547`), `invokeBatch` (`:1557-1648`) |

Keep `ownerExposureForTool` (`:165-193`) and `withCurrentRoundMetadata` (`:196-218`) with `dispatcher-invoke.ts`; keep `EMPLOYED_GATED_TOOLS` (`:146-155`) in a leaf or the hub, never duplicated. Hub retains all three `// @lat:` backlinks (`:241`, `:795-796`). `public/ops-runner.ts:51-63` and `api-manifest.json` must remain byte-identical.

Hazard: `chargeSessionRound` is a path-qualified unused-export baseline key (`scripts/unused-exports-baseline.json:209`); re-export from the old path.

## 3.5 `src/farmbench/engine/scheduler/index.ts` (1,632 → hub ~620 lines)

| New file | Symbols (current lines) |
|---|---|
| `engine/scheduler/qualification.ts` | `SPRAY_REQUIRED_CERTIFICATION` (137), `HAUL_MIN_SKILL` (140), `WPS_REQUIRED_CERTIFICATION` (143), `FIELD_WORK_MIN_SKILL` (185), `SPECIALTY_FOR_OPERATION` (`:188-207`), `slipForOperator` (`:154-181`), `operatorQualifiedForOperation` (`:218-281`), `isHaulOperation` (`:284-288`), `boundTruckSlots` (`:291-301`), `observedConditionsForOrder` (`:310-333`) |
| `engine/scheduler/resume-policy.ts` | `availableSlotsFor` (`:842-852`), `preemptQueuedOrder` (`:858-894`), `resumeWeatherPausedOrders` (`:897-1107`), `availableOperatorIds` (`:1110-1120`), `forcedWorkWeatherContext` (`:1123-1144`), `applyResumeDecisionPlan` (`:1205-1249`) |
| `engine/scheduler/cost-posting.ts` | `postWorkOrderCosts` (`:1155-1197`) |

Keep in hub: `SchedulerResult` (125), `failCropSettlement` (99), `runScheduler` (`:343-839`), `SchedulerSystemOptions` (1252), `createSchedulerSystem` (`:1259-1632`) — `scheduler/README.md:7` names `index.ts` the coordinator. `slipForOperator` and `isHaulOperation` are unused-export baseline keys (`:140-141`).

## 3.6 `src/farmbench/tools/livestock/registry-livestock.ts` (1,593 → hub ~200 lines)

| New file | Symbols (current lines) |
|---|---|
| `registry-livestock-collect-helpers.ts` | `RAW_MEAT_COLLECT_PRODUCTS` (`:215-223`), `resolveProductUnitDraw` (`:231-258`), `decrementProductUnits` (`:261-277`) |
| `registry-livestock-feed.ts` | `feedLivestock` (`:289-563`, 275) |
| `registry-livestock-collect.ts` | `collectLivestock` (`:566-896`, 331) |
| `registry-livestock-water.ts` | `waterLivestock` (`:899-1207`, 309) |
| `registry-livestock-sell.ts` | `cullQuoteForHerd` (`:1213-1244`), `CULL_CLASS_DISCOUNT` if present, `sellLivestock` (`:1255-1574`, 320), `DEADSTOCK_REJECTION_CODE` (`:91-95`) |

Hub keeps `manageLivestock` (`:99-202`), its `// @lat:` (`:97`), `LIVESTOCK_ACTION_HANDLERS` (`:1576-1583`), `LivestockActionHandler` (`:279-286`), and the four re-export groups at `:1585-1593` consumed by `livestock.ts`, `foundation.ts`, `advanced-systems.ts:67`. Move `CULL_CLASS_DISCOUNT` (`:1247`) with `sellLivestock` (used at `:1297-1298`). Resolve `DEADSTOCK_REJECTION_CODE` (`:91-95`, read at `:1399,1432`) as a dependency-free code leaf + hub re-export to avoid a leaf↔hub cycle.

## 3.7 `src/farmbench/validity/calibration.ts` (1,552 → hub ~260 lines)

| New file | Symbols (current lines) |
|---|---|
| `calibration-revenue.ts` | `CropRevenue`, `CalibrationRecord`, `REVENUE_GUARDRAIL`, `catalogCropRevenueCents`, `calibrateCatalogRevenue`, `summarizeCalibration`, `RunCalibrationSweepOptions`, `RunCalibrationSweep`, `runCalibrationSweep` (`:25-203`) |
| `calibration-taxonomy.ts` | `CalibrationDomain`, `B2_CALIBRATION_DOMAINS`, `D2_CALIBRATION_DOMAINS`, band types (`:206-308`) — keep `CalibrationBand` re-exported for `calibration-bands-late.ts:6` |
| `calibration-bands-core.ts` | `CALIBRATION_BANDS` rows (`:309-1117`) minus the `...LATE_CALIBRATION_BANDS` spread position; spread stays in the hub at its current relative position |
| `calibration-band-ops.ts` | `assertCalibrationBand`, `assertCalibrationBands`, `evaluateCalibrationBand`, `evaluateCalibrationBands`, `summarizeCalibrationBands`, `calibrationAcceptanceGate` (`:1120-1289`) |
| `calibration-deviations.ts` | deviation types, `CALIBRATION_DEVIATION_REVIEWS`, `CALIBRATION_REVIEW_AS_OF`, `deviationReviewFor` (`:1350-1482`) |
| `calibration-evidence.ts` | `calibrationEvidence` (`:1491-1541`), `bandSource` (`:1544-1552`) |

Retarget the 13 narrow links in `lat.md/validity.md:23,25`. `bandSource`, `calibrateCatalogRevenue`, `summarizeCalibration` are unused-export baseline keys (`:225-227`).

## 3.8 `src/farmbench/engine/weather.ts` (1,535 → hub ~300 lines)

| New file | Symbols (current lines) |
|---|---|
| `weather-daily.ts` | `DailyWeather`, `NEUTRAL_RELATIVE_HUMIDITY_PCT`, `nextFieldRainAccumulator`, `MONTHLY_NORMALS`, `weatherMonthForRunDay`, `DailyWetState`, `wetChainUniforms`, `dailyWetStatesForSeed`, `wetStateForDay`, `convectiveCellForDay`, `dailyWeather` (`:56-404`) + `// @lat:` at `:54` |
| `weather-forecast.ts` | `relativeHumidityForDay`, `validateRelativeHumidityPct`, `validateDailyWeather`, `forecastWeather`, `forecastWeatherWithConfidence` (`:413-581`) + `// @lat:` at `:130` |
| `weather-climate.ts` | `FieldLocation`, `FieldWeatherProfile`, `ClimateRegime`, `fieldWeather`, `fieldWeatherProfileForField`, `weatherForField`, `climateRegimeForYear`, `climateRegimeSequence`, `CLIMATE_REGIME_SHAPE`, `climateRegimeStateForYear`, `advanceClimateState`, `createClimateSystem`, `applyClimateRegime` (`:584-984`) + `// @lat:` at `:610,710` |
| `weather-hazards.ts` | `FrostHarvestGate`, `frostHarvestGate`, `fieldLocationFromId`, `hailSwathIntensity`, `hailDamageForField`, `driftDepositionFactor`, `driftSetbackDistanceM`, `weatherYear` (`:1067-1271`) |
| `weather-intervals.ts` | `forecastInterval`, `tightenForecastInterval`, `ForecastIntervalCoverage`, `forecastIntervalCoverage` (`:1279-1395`) |

Keep in hub: `applyClimateRegimeState`, `weatherForRunDay`, `REGIME_SOLAR_WIND`, `amesSolarAnchorGapForRun`, the `export{}` re-export block at `:1528-1535`. `wetStateForDay` and `amesSolarAnchorGapForRun` are unused-export baseline keys (`:199-200`). All 4 `@lat:` backlinks must move with their symbols.

## 3.9 `src/farmbench/tools/registry-work-orders.ts` (1,529 → hub ~430 lines)

| New file | Symbols (current lines) |
|---|---|
| `registry-work-order-fertilizer.ts` | `createFertilizerWorkOrder` (`:422-885`, 464) |
| `registry-work-order-spray.ts` | `createSprayWorkOrder` (`:888-1201`, 314) |
| `registry-work-order-irrigation.ts` | `createIrrigateWorkOrder` (`:1204-1303`), `createWinteriseIrrigationWorkOrder` (`:1306-1403`) |

Hub keeps `ZoneLike` (`:63-67`), `createZonedTerminateWorkOrder` (`:83-164`), `createOperationWorkOrder` (`:183-419`), `createTerminateWorkOrder` (`:1406-1439`), the `withActivationView` import from `registry-work-order-activation.ts` (`:72`, used at `:1470-1518`), `maybeActivateCropWorkOrder` (`:1447-1527`), both `// @lat:` (`:177-178`) and re-exports at `:179-180`. Do **not** extract the hub builders (§2.4).

## 3.10 `src/farmbench/catalog/source-register.ts` (1,509 → hub ~120 lines)

| New file | Symbols (current lines) |
|---|---|
| `source-register-types.ts` | `SourceConfidence` (`:3`), `SourceRecord` (`:6-24`), `SourceCoverage` (`:27-32`) |
| `source-register-data-*.ts` | `SOURCE_REGISTER` rows (`:40-1314`) grouped by `owner` into 3–4 files; hub spreads them in original order |
| `source-register-required.ts` | `REQUIRED_SOURCE_CONSTANT_IDS` (`:1321-1409`) |

Hub keeps `assertSourceRecord`, `assertSourceRegister`, `findSource`, `aggregateCoverage`, `summarizeProvenance` (`:1412-1509`) and the `// @lat:` at `:34`. Verify row order by canonical hash of the assembled array. `validity/calibration.ts:4-9` and `lat.md/catalog-domains.md:17` need no change.

## 3.11 `src/farmbench/tools/registry/machinery.ts` (1,508 → hub ~160 lines)

`machineryToolEntries` (`:180-1508`) holds 8 tools. Split by tool group, not by arbitrary line cuts:

| Leaf | Tools (current `name:` lines) |
|---|---|
| `registry-machinery-acquisition.ts` | `get_machinery_status` (184), `buy_machine` (309), `sell_machine` (511) + helpers `nextMachineId` (83), `CONTRACTOR_SERVICES` (92), `bookedCrewDaysForWeek` (105), `contractorContext` (121), `parseAcquisitionOptions` (136) only if shared |
| `registry-machinery-maintenance.ts` | `schedule_maintenance` (639), `lease_machine` (683) |
| `registry-machinery-contractor.ts` | `get_contractor_market` (845), `hire_contractor` (888–~1430, ~543 lines), `cancel_contractor_booking` (1431) |

Hub keeps the `// @lat:` at `:177-178`, spreads the three arrays in the original order and keeps the four existing sibling imports at `:70-77`. `tools/registry.ts:59,166` unchanged.

## 3.12 `src/farmbench/engine/crop-completion.ts` (1,507 → hub ~130 lines)

| New file | Symbols (current lines) |
|---|---|
| `crop-establishment.ts` | `RESIDUE_FACTOR_BY_CROP` (`:114-130`), `BUSHEL_LB` (`:133-142`), `seedLotEstablishmentFactor` (155), `resolvedSeedLotForHarvest` (199), `resolvedSeedGerminationPct` (220), `ResolvedVarietyTraits` (248), `resolveVarietyTraits` (255), `plateMeterEstablishmentFactor` (300) |
| `crop-plant-completion.ts` | `residueKgHaForHarvest` (331), `harvestDelayDays` (352), `estimateHarvestMoisture` (363), `findMaturityOrdinal` (412), `applyPlantCompletion` (`:435-737`, 303) |
| `crop-harvest-completion.ts` | `applyHarvestCompletion` (`:740-1341`, 602) |

Hub keeps `applyCropWorkOrderCompletion` (`:1344-1445`) with the `// @lat:` at `:1343`, and `advanceFieldCrop` (`:1448-1507`). `lat.md/crops.md:17` keeps resolving.
