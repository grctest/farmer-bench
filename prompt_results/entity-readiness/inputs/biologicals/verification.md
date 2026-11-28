# Verification — `mycorrhizal_inoculant / seed_treatment`

All rows re-derived from current `src/` during this re-run. No runtime command, dispatcher probe, test suite or live provider was run; no operator authorization for a probe was given.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| AMENDMENT_PROFILES | soil-amendments.ts:25-62 | read by applySoilAmendment and factor helpers | source-verified |
| applySoilAmendment | soil-amendments.ts:142 | apply_soil_amendment handler | source-verified |
| amendmentUptakeFactor / amendmentWaterFactor | soil-amendments.ts:342,358 | agronomy.ts:1271,1506; status tool | source-verified |
| amendmentNitrogenCreditPerTick | crop-nutrients.ts:38 | agronomy → applyNutrientFlux | source-verified |
| amendmentAlerts | soil-amendments.ts:251 | observe-views.ts | source-verified |
| ProductCatalogSchema / loadProductCatalog | products.ts:177,211 | catalog load | source-verified |
| TOOL_REGISTRY / providerVisibleTools / exportToolSchemas | registry.ts:578,736,802 | dispatcher/export | source-verified |
| availableToolsForState | registry.ts:714 | dispatcher.ts:496 | source-verified |
| invokeTool | dispatcher.ts:835 | public dispatcher | source-verified |
| runTick | tick.ts:80 | per-tick settlement | source-verified |
| postLedgerEntry / accountBalanceCents | ledger.ts:141,203 | all amendment charges | source-verified |
| assertStateInvariants | state/invariants.ts:106 | commit boundary | source-verified |
| scoreFarmRun / computeNav | scoring.ts:968,757 | NAV/scoring | source-verified |
| buildObservation | observe.ts:2377 | alerts/opportunities | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and line citations in this folder.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none. No dispatch, `bun test`, check chain or model call.
- **historical:** prior audit content treated as unverified and rewritten from source.

## Explicit non-claims

- No claim that a fixed-seed 365-day dispatcher run reaches terminal state.
- No claim of mycorrhizal_inoculant / seed_treatment-attributable profitability for seed 1001 or any other seed.
- No claim that catalog purchase is consumable by the application work order (it is not).
- No claim that a timing/window contrast exists beyond stacking and expiry.
