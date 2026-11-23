# Step 3 — Planned split map (PROPOSAL ONLY)

Every boundary below is a **proposed** change. Nothing was applied. Line numbers are from the
current tree; "block" means the enclosing `{ order, tool }` entry or function/declaration at
that location. Each plan keeps the original module path as the import surface: callers and
`public/` barrels keep importing the same names from the same hub file.

## 3.1 `src/farmbench/tools/registry/finance.ts` (2,077 → hub ≈ 60 lines)

| Proposed new module | Symbols that move (current lines) |
|---|---|
| `registry/finance-lending.ts` | `borrow_operating_line` (`:142`), `repay_operating_line` (`:169`), `request_emergency_micro` (`:196`), `refinance_loan` (`:278`) → `financeLendingToolEntries` |
| `registry/finance-taxes.ts` | `pay_estimated_tax` (`:377`), `file_tax_return` (`:435`), `get_fsa_payment` (`:1103`), `file_acreage_report` (`:1170`) → `financeTaxToolEntries` |
| `registry/finance-upkeep.ts` | `defer_upkeep` (`:559`), `get_upkeep` (`:680`), `complete_upkeep` (`:733`) → `financeUpkeepToolEntries` |
| `registry/finance-outlook.ts` | `upcomingNamedDeadlines` helper (`:100-133`), `get_upcoming_obligations` (`:825`), `project_cash_flow` (`:879`), `get_credit_status` (`:940`), `get_lender_status` (`:969`) → `financeOutlookToolEntries` |
| `registry/finance-coop.ts` | `get_coop_equity` (`:1263`), `join_coop` (`:1302`), `coop_capital_call` (`:1372`), `schedule_coop_capital_call` (`:1460`), `record_coop_failure` (`:1565`), `leave_coop` (`:1602`) → `financeCoopToolEntries` |
| `registry/finance-income.ts` | `OWNER_ANCILLARY_HOURS_AVAILABLE` (`:97-98`), `post_custom_offer` (`:1664`), `record_ancillary_income` (`:1717`) → `financeIncomeToolEntries` |

Hub `finance.ts` retains imports, the `// @lat: [[tool-catalog#Tool catalog#Money and risk]]`
and `// @lat: [[tool-domains#Tool domains#Registry groups]]` backlinks (`:135-136`), and the
exported `financeToolEntries` (`:138-2077`) rewritten as one array that spreads the six new
entry arrays **plus** `...financeCreditToolEntries` and `...financeFilingsToolEntries` at the
exact current position (`:273-274`) — between `request_emergency_micro` and `refinance_loan`.
`order` values and entry sequence stay byte-identical so `TOOL_REGISTRY` (`registry.ts:144`)
and `api-manifest.json` are unchanged. No barrel edit: `registry.ts:35` keeps its import.

## 3.2 `src/farmbench/engine/observe-views.ts` (1,929 → hub ≈ 30 lines)

| Proposed new module | Symbols that move (current lines) |
|---|---|
| `engine/observe-views-constants.ts` | `MAX_OBSERVED_NOTICES` (`:3`), `NEAR_TERM_DEADLINE_DAYS` (`:6`), `TERMINAL_WORK_ORDER_STATUSES` (`:8-11`) |
| `engine/observe-views-sales.ts` | `SALES_SLICE_LIMIT` (`:189`), `SALES_SLICE_CHAR_BUDGET` (`:196`), `SALES_SLICE_PRUNE_ORDER` (`:199-213`), `SalesSliceDraft` (`:216-218`), `boundSalesSlices` (`:221-231`), `buildSalesObservationSlices` (`:238-756`) |
| `engine/observe-views-context.ts` | `winterisationFreezeForecast` (`:759-789`), `buildObservationContext` (`:791-1537`) |
| `engine/observe-views-tail.ts` | `buildObservationTail` (`:1539-1929`) |

Dependencies are one-directional: sales ← tail (current call at `:1816`); constants ← both
(`:1495`, `:1677`, `:1701`); context ← tail only via `ReturnType<typeof buildObservationContext>`
(a type-only import, permitted by the cycle gate). Hub `observe-views.ts` re-exports the three
constants and the two public functions, so `engine/observe.ts:1053-1061` needs **no change**.
`observe.ts:1071-1072` keeps the same `buildObservationContext → buildObservationTail` call
sequence. New engine leaves are consumed by the non-barrel hub, satisfying the orphan gate.

## 3.3 `src/farmbench/tools/registry/advanced-systems.ts` (1,795 → hub ≈ 35 lines)

| Proposed new module | Symbols that move (current lines) |
|---|---|
| `registry/advanced-systems-negotiation-tools.ts` | `MAX_NEGOTIATION_FAIR_PRICE_CENTS` (`:68-69`), `negotiationTool` (`:80`), `openNegotiationTool` (`:259`), `makeNegotiationOfferTool` (`:362`), `settleNegotiatedSaleTool` (`:450`) |
| `registry/advanced-systems-options-tools.ts` | `optionsTool` (`:106`), `openOptionTool` (`:578`), `settleOptionTool` (`:760`) |
| `registry/advanced-systems-contracts-tools.ts` | `rollForwardContractTool` (`:895`), `cancelForwardContractTool` (`:1042`), `claimForceMajeureTool` (`:1182`) |
| `registry/advanced-systems-ecosystem-tools.ts` | `ecosystemTool` (`:173`), `enrollEcosystemTool` (`:1281`), `verifyEcosystemTool` (`:1410`), `settleEcosystemTool` (`:1480`) |
| `registry/advanced-systems-readouts.ts` | `PUBLISHED_CONTRACTOR_SERVICES` (`:71-78`), `supplyShocksTool` (`:210`), `managementZonesTool` (`:1563`), `geneticsTool` (`:1664`), `climateTool` (`:1678`), `humanBaselinesTool` (`:1711`), `competitorsTool` (`:1734`) |

Each leaf exports a `readonly OrderedToolDefinition[]`; hub `advanced-systems.ts` keeps its
imports, the `// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]` backlink
(`:1772`) and `advancedSystemsToolEntries` (`:1774-1795`) as a spread of the five arrays in
the **current exact order**. `registry.ts:18, 182-184` is unchanged, including the
`.filter(({ tool }) => tool.name !== 'get_delegation_status')` call. Avoid the existing
filename `advanced-systems-negotiation.ts` (imported at `:66`) when naming the new leaf.

## 3.4 `src/farmbench/tools/livestock/registry-livestock.ts` (1,593 → hub ≈ 100 lines)

| Proposed new module | Symbols that move (current lines) |
|---|---|
| `registry-livestock-collect-helpers.ts` | `LivestockHerd` type (`:204`), `DAILY_COLLECT_PRODUCTS` (`:208-212`), `RAW_MEAT_COLLECT_PRODUCTS` (`:215-223`), `dailyCollectProducts` (`:226-228`), `resolveProductUnitDraw` (`:231-258`), `decrementProductUnits` (`:261-277`), `LivestockActionHandler` type (`:279-286`) |
| `registry-livestock-feed.ts` | `feedLivestock` (`:289-565`) |
| `registry-livestock-collect.ts` | `collectLivestock` (`:566-898`) |
| `registry-livestock-water.ts` | `waterLivestock` (`:899-1212`) |
| `registry-livestock-sell.ts` | `cullQuoteForHerd` (`:1213-1246`), `CULL_CLASS_DISCOUNT` (`:1247-1254`), `sellLivestock` (`:1255-1574`) |

Hub keeps `DEADSTOCK_REJECTION_CODE` (`:91-95`) — read only inside `sellLivestock` at
`:1399, 1432` — plus `manageLivestock` (`:99-202`), its `// @lat: [[tool-plumbing#Tool plumbing#Livestock
tools]]` backlink (`:97`), `LIVESTOCK_ACTION_HANDLERS` (`:1576-1583`) importing the four
handlers, and the four re-export groups (`:1585-1593`). This preserves `livestock.ts:20,48`,
`foundation.ts:699` and `advanced-systems.ts:63` import paths. `DEADSTOCK_REJECTION_CODE` is
read at `:1399, 1432`, both inside `sellLivestock`; if `sellLivestock` moves, pass the code as
an imported symbol from the hub **only if that does not create a cycle** — otherwise keep the
constant in the shared leaf with the other codes and re-export it from the hub.

## 3.5 `src/farmbench/runner/dispatcher.ts` (1,570 → hub ≈ 40 lines)

| Proposed new module | Symbols that move (current lines) |
|---|---|
| `dispatcher-types.ts` (new dependency-free leaf) | `SessionPersistence` (`:218-224`), `SessionOptions` (`:227-236`), `ToolSession` (`:240-274`), `ToolEnvelopeBase` (`:295`), `ToolFailureData` (`:319-328`), `ToolEnvelope` (`:339-343`), `BatchCall` (`:1472-1476`), `IdempotencySession` (`:740-742`) |
| `dispatcher-envelope.ts` | `isSuccessfulEnvelope` (`:346-350`), `isFailedEnvelope` (`:353-357`), `envelope` (`:587`), `RejectionOptions` (`:623`), `rejectedToolEnvelope` (`:630`), `envelopeAfterBudgetClosure` (`:705`), `stripUndefinedValues` (`:746`), `hasUndefinedArg` (`:763`), `idempotencyKey` (`:780-798`) |
| `dispatcher-session.ts` | `sessionPhase` (`:132`), `maxRoundsForPhase` (`:137`), `EMPLOYED_GATED_TOOLS` (`:143`), `OWNER_EXPOSURE_TOOL_KINDS` (`:154`), `ownerExposureForTool` (`:162`), `withCurrentRoundMetadata` (`:193`), `createSession` (`:360`), `chargeSessionRound` (`:465`), `sessionState` (`:500`), `SessionOperatorTelemetry` (`:505`), `sessionOperatorTelemetry` (`:524`), `shouldIncludeYesterday` (`:447`), `availableToolsForSession` (`:482`), `snapshotCached` (`:561`), `closePhaseAtRoundLimit` (`:643`), `clampSleepToHorizon` (`:725`), `availableTools` (`:1453`) |
| `dispatcher-invoke.ts` | `invokeTool` (`:803`), `pushHarnessError` (`:872`), `invokeToolCore` (`:881-1450`), `invokeBatch` (`:1479-1570`) |

Hub keeps both `// @lat:` backlinks (`:238`, `:800-801`) and **re-exports the full public
surface** so `public/ops-runner.ts:51-63` and `api-manifest.json` stay identical. Dependency
order must be `types → envelope → session → invoke → hub`; the hidden private
`invokeToolInternal` (called at `:811`) moves with `invokeTool`. `chargeSessionRound` is in
the unused-export baseline (`scripts/unused-exports-baseline.json:209`) — keep it exported
from the hub path or update the baseline when its defining file changes (see step 2).

## 3.6 `src/farmbench/validity/calibration.ts` (1,552 → hub ≈ 45 lines)

| Proposed new module | Symbols that move (current lines) |
|---|---|
| `calibration-revenue.ts` | `CropRevenue` (`:25`), `CalibrationRecord` (`:33`), `REVENUE_GUARDRAIL` (`:44-48`), `catalogCropRevenueCents` (`:51`), `calibrateCatalogRevenue` (`:92`), `summarizeCalibration` (`:116`) plus the `// @lat: [[validity#Validity#Calibration and performance]]` backlink (`:38`) |
| `calibration-sweep.ts` | `RunCalibrationSweepOptions` (`:136`), `RunCalibrationSweep` (`:143`), `runCalibrationSweep` (`:160`) |
| `calibration-bands-core.ts` | `CalibrationDomain` (`:206`), `B2_CALIBRATION_DOMAINS` (`:227`), `D2_CALIBRATION_DOMAINS` (`:240`), `CalibrationBand` (`:243`), `CalibrationObservation` (`:259`), `CalibrationBandDisposition` (`:267`), `CalibrationBandResult` (`:274`), `CalibrationAcceptanceSummary` (`:291`), `CalibrationAcceptanceGate` (`:301`), and the `CALIBRATION_BANDS` rows at `:309-731` |
| `calibration-band-ops.ts` | `assertCalibrationBand` (`:1120`), `assertCalibrationBands` (`:1144`), `evaluateCalibrationBand` (`:1177`), `evaluateCalibrationBands` (`:1243`), `summarizeCalibrationBands` (`:1252`), `bandSource` (`:1544`) |
| `calibration-deviations.ts` | `CalibrationDeviationDecision` (`:1350`), `CalibrationDeviationReview` (`:1353-1369`), `CALIBRATION_DEVIATION_REVIEWS` (`:1372-1445`), `CALIBRATION_REVIEW_AS_OF` (`:1447`), `deviationReviewFor` (`:1456`), `calibrationAcceptanceGate` (`:1295-1348`) |
| `calibration-evidence.ts` | `calibrationEvidence` (`:1491-1542`) |

Hub keeps the `calibration-coverage.ts` re-export block (`:14-22`), imports
`...LATE_CALIBRATION_BANDS` exactly as at `:12, 732`, and defines `CALIBRATION_BANDS` as
`[...CORE_BANDS, ...LATE_CALIBRATION_BANDS]` in the same order (the spread stays at its
current position, after the `:731` row). Hub must re-export `CalibrationBand` because
`calibration-bands-late.ts:6` imports that type from `./calibration.ts`. The unused-export
baseline keys for `bandSource`, `calibrateCatalogRevenue` and `summarizeCalibration`
(`scripts/unused-exports-baseline.json:225-227`) must be updated in the same change.

## 3.7 `src/farmbench/tools/registry-work-orders.ts` (1,547 → hub ≈ 480 lines)

| Proposed new module | Symbols that move (current lines) |
|---|---|
| `registry-work-order-fertilizer.ts` | `createFertilizerWorkOrder` (`:385-886`) |
| `registry-work-order-spray.ts` | `sprayLegalContext` (`:862-886`), `createSprayWorkOrder` (`:887-1202`) |
| `registry-work-order-irrigation.ts` | `createIrrigateWorkOrder` (`:1203-1304`), `createWinteriseIrrigationWorkOrder` (`:1305-1404`) |

Hub **keeps** `ZoneLike` (`:63-67`), `createZonedTerminateWorkOrder` (`:71-152`),
`createOperationWorkOrder` (`:172-384`), `createTerminateWorkOrder` (`:1405-1438`),
`withActivationView` (`:1441-1457`), `maybeActivateCropWorkOrder` (`:1465-1547`), both
`@lat` backlinks (`:166-167`), and the re-exports at `:168-169`. Moving the zoned-terminate
builder or the shared operation builder would invert the documented hub/leaf direction
(`registry-work-orders.ts:69-70`; `lat.md/tool-plumbing.md:35`) and is **not proposed**.
Hub re-exports the three moved creators so the existing import sites
(`registry-work-order-planting.ts:59`, `-harvest.ts:25`, `-lime.ts:14`, `-forage.ts:24`,
`scheduler.ts:69`, `logistics.ts:71`, `lat.md/compliance-trade.md:65`) are unchanged.

## 3.8 `src/farmbench/catalog/source-register.ts` (1,509 → hub ≈ 120 lines)

| Proposed new module | Symbols that move (current lines) |
|---|---|
| `source-register-types.ts` | `SourceConfidence` (`:3`), `SourceRecord` (`:6-24`), `SourceCoverage` (`:27-32`) |
| `source-register-data-crop-weather.ts` | `SOURCE_REGISTER` rows with weather/soil/phenology/stress owners (subset of `:41-1314`) |
| `source-register-data-market-finance.ts` | rows with finance/markets/insurance/land owners (subset of `:41-1314`) |
| `source-register-data-livestock-apiary.ts` | rows with livestock/dairy/apiary/crop-animal owners (subset of `:41-1314`) |
| `source-register-data-realism-tools.ts` | rows with realism/options/events/tools owners (subset of `:41-1314`) |
| `source-register-required.ts` | `REQUIRED_SOURCE_CONSTANT_IDS` (`:1321-1409`) |

Hub keeps the `// @lat: [[catalog-domains#Catalog domains#Registers and realism data]]`
backlink (`:34`) and the five behavior functions `assertSourceRecord` (`:1412`),
`assertSourceRegister` (`:1449`), `findSource` (`:1461`), `aggregateCoverage` (`:1469`),
`summarizeProvenance` (`:1486`), and defines `SOURCE_REGISTER` as a spread of the four data
arrays **in the original row order**. `calibration.ts:6,9` and `lat.md/catalog-domains.md:17`
keep importing/ linking `SOURCE_REGISTER` from the hub. Data leaves have no imports, so they
are safe dependency-free leaves.

## Cross-cutting re-export rule

In all eight plans the hub file is the **only** re-export point. `src/farmbench/index.ts`,
`src/farmbench/ops-surface.ts`, `src/farmbench/public/**`, `TOOL_REGISTRY`, `api-manifest.json`
and `lat.md` wiki links therefore see identical names and shapes. No new runtime dependency
direction is introduced; any cross-leaf type reference stays `import type`.
