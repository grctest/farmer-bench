# 56 Verification

Runtime **not re-probed** (no tests/lint/typecheck/lat check/scripts/providers). Claims: source-verified / historical (VS-01, VS-02 prompt notes) / committed-artifact (README reference).

## Symbol existence (source-verified)
- `observeToolEntries` w/ `get_variety_ranking` (`registry/observe.ts:1584`), `get_market_offers` in same entries; `rankVarieties`, `varietiesForCrop`, `rankVarietiesCanonical`, `remainingSeasonGddForDay`, `seededFrostRiskForDay`, `seedLotPlantingEligibility` (`engine/varieties.ts` — all present).
- `inputsToolEntries` w/ `order_input` (`registry/inputs.ts:158`); `placeInputOrder`, `seedOrderDepositCents`, `seedOrderRefugeCheck`, `refugeOrderGate`, `supplierOrderFill`, `SUPPLIER_STRIKE_PROBABILITY`, `INPUT_STOCK_CAPS`, `cancelInputOrder`, `relicenseSeedLot` (`engine/input-market.ts` — present; note prompt §4 asserted `SUPPLIER_PRICE_SHOCK_PROBABILITY` in input-market — constant exists per lat doc, live pricing via supply-shock records).
- `seedProductIdForVariety`, `varietyIdFromSeedProductId`, `varietyOrderAvailability`, `varietySeedCostCentsPerAcre` (`catalog/varieties.ts:63,73,142,188` — present).
- `fieldWorkToolEntries` w/ `plant_field` (`registry/field-work.ts:269`); `createPlantingWorkOrder` (`registry-work-order-planting.ts:498`); `maybeActivateCropWorkOrder` (`registry-work-orders.ts:2520`); `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts:269`); `applyCropWorkOrderCompletion` (`crop-completion.ts`).
- `refugeComplianceMet`, `REFUGE_REQUIRED_PCT`, `cleanoutHoursRequired`, `stewardshipAudit`, `seedSkuGateMet` (`specialty-contracts.ts:208,363,375,378,600` — present); `specialtyMarketToolEntries` w/ `file_specialty_document`, `record_isolation` (`registry/markets-specialty.ts:589,727`); `relicense_seed` (`registry/inputs.ts:516`).
- `soilClassYieldMultiplier`, `SOIL_CLASS_YIELD_MULT`, `compactionUplift`, `compactionYieldFactor`, `LIME_STALE_SEASONS`, `limeStalenessYieldFactor`, `stoneDamageProbability` (`soil-grading.ts` — present); `yieldPotential` (`yield.ts:17`); `soilMemoryYieldFactor` — **no live caller found** in planting/scheduler path (advisory, stage 6).
- `seedRateSeedsPerAcre` (`catalog/seed-populations.ts:203`); `fieldDecisionProjection` (`observe-alerts.ts:2902`, consumed `observe.ts:3322`); `noticeEnablingTool` (`observe-alerts.ts:3392`); `postLedgerEntry`, `computeNav:782`, `assertStateInvariants` — present.

## Live-caller spot checks (source-verified)
- Ranking: single production caller of `rankVarietiesCanonical` in planting path is the `plant_field` response; the tool itself bypasses it.
- Variety effect: `effectData.varietyYieldFactor` → completion `yieldPotential` multiply (`crop-completion.ts:1012`).
- Refuge persisted-acres writer: only `placeInputOrder` seedIdentity (stage 3 deadlock trace).

## Disposition of prompt-note items
- VS-01: **still open** (High in this audit).
- VS-02: **premise stale** — auto-bind implemented; residual defects re-filed as VS-02 (Medium, description/partial-arg).
- "Resolved since audit: none" (historical): consistent with VS-01 still open; VS-02 partially resolved by bindRunnable, not credited in prompt note.

## To upgrade
Operator-authorised fixed-seed dispatcher probe: rank→order(catalog variety)→deliver→plant→complete→harvest→NAV, twice across a year boundary, including a signed refuge programme first-order attempt.
