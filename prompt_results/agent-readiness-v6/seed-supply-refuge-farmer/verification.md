# Verification — seed-supply and refuge farmer

Current-source re-audit 2026-11-29 produced without executing the benchmark. Citations were re-checked against the current tree.

## Design / implementation-map documents read

`lat.md/machinery-labor.md`, `compliance-trade.md`, `events-markets.md`, `enterprise-economics.md`, `catalog-domains.md`, `finance.md`, `scheduler.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test docs, `plans/` and `deferred/` excluded; no live model provider used.

## Source symbols re-verified

`tools/registry/inputs.ts#inputsToolEntries` (order/cancel, `refugeOrderGate` at line 309), `tools/registry/markets.ts#marketsToolEntries`, `registry.ts#TOOL_REGISTRY#exportToolSchemas`, `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME#fallbackArgKeysFor`, `registry-types.ts#TOOL_ARG_ALIASES#normalizeToolArgKeys`, `runner/tool-validation.ts#validateToolArgs`, `runner/dispatcher.ts#invokeTool`, `engine/input-market.ts#macroAdjustedUnitPriceCents#supplierOrderFill#INPUT_STOCK_CAPS#SUPPLIER_PRICE_SHOCK_PROBABILITY#SUPPLIER_STRIKE_PROBABILITY#seedOrderDepositCents#seedOrderRefugeCheck#placeInputOrder#deliverDueInputOrders#programmeRequiresRefuge#refugeRequirementForSeedProduct#refugeOrderGate#requireSeedInventoryForPlantOrder#consumeSeedInventoryForPlantOrder`, `engine/supply-shocks.ts#createSupplyShockSystem#supplyShockPriceMultiplier#rationedSupplyQuantity#activeRationingShock`, `systems.ts#catalogSystemOptions#createStandardSystems`, `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS#REFUGE_REQUIRED_PCT#refugeComplianceMet#stewardshipAudit#postStewardshipFine`, `catalog/seed-populations.ts#seedRateSeedsPerAcre`, `tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, `scheduler/index.ts#runScheduler`, `observe.ts#buildObservation`, `ledger.ts#postLedgerEntry`, `state/invariants.ts#assertStateInvariants`, `state/invariants-advanced-systems.ts#assertAdvancedSystemsState`, `scoring.ts#scoreFarmRun`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the scripted-year baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## Re-verification results

- **M-64-1 open:** `catalogSystemOptions` early-returns for non-`realism_v1` rulesets; no shock system in standard.
- **M-64-2 open:** no `SPECIALTY_PROGRAMME_TERMS` document list contains a `refuge` token; `refugeRequirementForSeedProduct` returns undefined.
- **M-64-3 open:** no planting-time refuge check; the only `refugeOrderGate` caller is order input.
- **L-64-4 open:** no seed lens in `V6_PERSONA_LENS_IDS`.
- **SS-01 / SS-04 closed:** one-time planting seed consumption and engine-derived fills are present.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/systems.ts#catalogSystemOptions (90-101); programs sources have no `refuge` document. New/relevant symbols: `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`.
Changed files: `src/farmbench/engine/systems.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/agronomy.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
