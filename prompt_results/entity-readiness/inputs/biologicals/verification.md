# Verification — `mycorrhizal_inoculant / seed_treatment`

All rows re-derived from current `src/` during this re-run (2026-11-28). No runtime command, dispatcher probe, test suite or live provider was run.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| `AMENDMENT_PROFILES` (both biologicals) | engine/soil-amendments.ts:44-61 | `applySoilAmendment` + factors | source-verified |
| `applySoilAmendment` | soil-amendments.ts:142 | `apply_soil_amendment` handler | source-verified |
| `recordPrepaidAmendment` | soil-amendments.ts:303 | crop-completion.ts `applyPlantCompletion` | source-verified |
| `amendmentUptakeFactor` / `amendmentWaterFactor` | soil-amendments.ts:342,358 | agronomy.ts:1253,1488 | source-verified |
| `amendmentNitrogenCreditPerTick` | crop-nutrients.ts:38 | agronomy.ts:894 (no-op, N=0) | source-verified |
| `amendmentAlerts` | soil-amendments.ts:251 | observe-views | source-verified |
| `MAX_AMENDMENTS_PER_FIELD` / `MAX_AMENDMENT_UPTAKE_FACTOR` | soil-amendments.ts:68,71 | apply + factors | source-verified |
| `ProductCatalogSchema` / `loadProductCatalog` | catalog/products.ts:177,211 | catalog load | source-verified |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | tools/registry.ts:579,741,807,715 | dispatcher/export | source-verified |
| `invokeTool` | runner/dispatcher.ts:901 | public dispatcher | source-verified |
| `runTick` | engine/tick.ts:80 | per-tick settlement | source-verified |
| `postLedgerEntry` / `accountBalanceCents` | engine/ledger.ts:141,208 | charges | source-verified |
| `assertStateInvariants` | engine/state/invariants.ts:115 | commit boundary | source-verified |
| `scoreFarmRun` / `computeNav` | engine/scoring.ts:968,757 | NAV/scoring | source-verified |
| `buildObservation` | engine/observe.ts:2702 | alerts/opportunities | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and citations.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none (no operator authorization).
- **historical:** prior reports rewritten; treated-seed double-charge finding marked resolved.

## Explicit non-claims

- No fixed-seed 365-day dispatcher run success claimed.
- No biological-attributable profitability claimed for any seed.
- No claim that a paid catalog purchase is consumable by the application work order.
- No claim of an out-of-window efficacy contrast.
