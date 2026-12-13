# Verification - variety-selection farmer

## What was done

- Read the non-test `lat.md/` docs, `README.md` and `CHANGELOG.md`.
- Traced the variety loop in current source: ranking tool -> rankers, ordering -> input market, planting -> work orders -> stand, stewardship -> specialty identity, soil grading -> yield, settlement and NAV.
- Re-derived prior findings; VS-02 dropped as resolved, VS-01 re-verified and narrowed.

## What was not done (and why)

- No `bun test`, full `check` chain or `lat check` (re-run rules).
- No live model provider and no dispatcher probe: runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` edits; only this target folder was written.

## Fixed setup record

Seed `1`; ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`); canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`); 365-day / 1,460-tick horizon. Recorded for a future authorized probe; none was run.

## Evidence classes

- **source-verified** - all stage rows and findings.
- **committed-artifact**, **runtime-probed** - none.
- **historical** - prior audit ids as hints only.

## Environment limitations

No mount `EIO` encountered.

## Source map

- Tools: `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_variety_ranking`, `get_market_offers`), `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`order_input`, `cancel_input_order`, `relicense_seed`), `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`plant_field`), `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`.
- Engine: `src/farmbench/engine/varieties.ts#rankVarieties`, `#rankVarietiesCanonical`, `#seedLotPlantingEligibility`; `src/farmbench/catalog/varieties.ts#seedProductIdForVariety`, `#varietyIdFromSeedProductId`, `#varietyOrderAvailability`, `#varietySeedCostCentsPerAcre`, `#rankCatalogVarieties`; `src/farmbench/engine/input-market.ts#placeInputOrder`, `#cancelInputOrder`, `#seedOrderDepositCents`, `#seedOrderRefugeCheck`, `#refugeOrderGate`, `#supplierOrderFill`, `#INPUT_STOCK_CAPS`; `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet`, `#REFUGE_REQUIRED_PCT`, `#cleanoutHoursRequired`, `#stewardshipAudit`, `#seedSkuGateMet`; `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `#SOIL_CLASS_YIELD_MULT`, `#compactionUplift`, `#compactionYieldFactor`, `#LIME_STALE_SEASONS`, `#limeStalenessYieldFactor`, `#stoneDamageProbability`; `src/farmbench/engine/yield.ts#yieldPotential`, `#soilMemoryYieldFactor`; `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`.
- Work orders: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `#resolveVarietyTraits`, `#clampVarietyGddTarget`.
- Cross-cutting: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Not covered

Runtime dispatcher behavior, seed-level profitability and full-year completion were not probed.
