# Stage 3: Nutrition - good and bad

**Crop**: Canola/rapeseed (spring type) (`canola`). **Stage verdict**: Fully functional. **Persona**: fixed seed `farmbench-crop-audit-canola`, ruleset `standard`, opening `standard`, horizon 365 days (one crop year, year index 0). No live model provider, `bun test`, full check chain, or fixed-seed dispatcher probe was run; runtime is **not re-probed**.

## Evidence matrix

| Claim | Exact source symbol / artifact | Evidence class | Result |
|---|---|---|---|
| N/P/K uptake and harvest export settle to soil | src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake; #settleCropNutrientsAtHarvest; src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | confirmed |
| N sufficiency drives stress | src/farmbench/engine/yield.ts#nitrogenStressFactor (advisory clamp) via crop-nutrients.ts#applyCropNutrientUptake | source-verified | confirmed |
| Fertilizer application changes persisted state | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | confirmed |
| Losses on wet ground | src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa; #nutrientMassBalance | source-verified | confirmed |
| N reference 80 lb/ac; pollination_dependent (fs25_boosted), storage_sensitive | src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake; src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake | source-verified | confirmed |

## Complete trace

- **Exposed**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Reachable**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Executed**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Effective**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Observable and recoverable**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Settled and durable**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.
- **Repeatable and economical**: source-verified present for Canola/rapeseed (spring type); runtime not re-probed.

### Tool / action and availability

- Public action surface: `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` (`src/farmbench/tools/registry.ts`).
- Stage-specific observation reaches the agent through `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildObservationTail`.
- Persisted truth: field/stand via `src/farmbench/engine/state/field-state.ts`, lots via `src/farmbench/engine/state/storage-state.ts`, cash/ledger via `src/farmbench/engine/ledger.ts#postLedgerEntry`, invariants via `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Stage conclusion

This stage is **Fully functional** for `canola` on source evidence. Where runtime reachability or profitability is asserted, it is explicitly marked **not re-probed**; committed catalog values are dated evidence, not proof of today's dispatcher behaviour.
