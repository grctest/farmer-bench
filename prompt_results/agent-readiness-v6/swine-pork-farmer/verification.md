# 13 Verification (source-only; nothing executed)
Operator constraint honoured: no bash, no tests/lint/typecheck/lat check, no providers, no runtime probe. Seed/ruleset/horizon recorded per-file: seed 1 frame, single ruleset (README.md:13), default opening, 365 d.

## Symbol existence + live-caller checks performed (grep/read)
- Registry: `TOOL_REGISTRY` assembly, `availableToolsForState` registry.ts:745, `providerVisibleTools` :771, `exportToolSchemas` :837, `LIVESTOCK_ONLY_TOOLS` :732. `invokeTool`/`validateToolArgs`/`normalizeToolArgKeys` named in prompt — dispatcher entry exists per lat tool-plumbing:7 (`ToolDefinition.invoke` from TOOL_REGISTRY); line-level dispatcher audit Not verifiable within read budget, not claimed.
- Ration/growth: `SPECIES_RATIONS.swine` livestock-ration.ts:85, `evaluateRation` :210, `SPECIES_GROWTH_CURVES.swine` livestock-growth.ts:75, `weightAtAgeKg` :153 — live tick consumers livestock-cohorts.ts:679, livestock-detail-tick.ts:237.
- `feedForGainKg` calibrated-livestock.ts:144 — **no live caller** (F13-01). `droughtActiveForState` events.ts:474 — many live callers (care.ts:641, agronomy.ts:1173, livestock.ts:371, observe-views.ts:2662) but none is the feedForGainKg path; prompt note re-verified as non-closure.
- Breeding/health: `BREEDING_WINDOWS` livestock-breeding.ts:42, `thiConceptionPenalty` :329, `gestationLossProbability` :342, `applyRoutineProcedure` routine-husbandry.ts:213 (skill gate :236), colostrum followups :1423-1425.
- Sale gate parity: `livestockSaleGate` livestock-sale-gate.ts:405 called from registry-livestock.ts:2510, registry-livestock-sales.ts:372/1286, registry-livestock-depth.ts:277/504, markets.ts:1248, animal-care.ts:1197; `checkLivestockSaleAllowed` livestock-health.ts:199.
- Processing: `processorDeliverySlots` livestock-processing.ts:806, `processorDeliveryAcceptance` :964, `swineCarcassGrade` :357; `PROCESSING_LINES.curing` value-added-processing.ts:127, `processValueAddedBatch` :618, `advanceProcessingNight` :919 with live caller labor-system.ts:831; `settledLotPriceCents` market-sale-paths.ts:396.
- Domains/tick: `activeDomains` active-domains.ts:11, `createStandardSystems` systems.ts:155 (livestock conditional on catalog `animals` :182-184), `CANONICAL_SYSTEM_ORDER` tick.ts:33, `runTick` invariant assert :116-118.

## Not verifiable in this audit
Exported per-action JSON-schema parity (minified `input-schema-fallbacks.json`); exact NAV bucket arithmetic in scoring.ts; dispatcher idempotency keys; any runtime profitability or 365-day completion. No claim is made on those.
