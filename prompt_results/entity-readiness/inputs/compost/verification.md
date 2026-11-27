# Verification — `compost`

All rows below were re-derived from current `src/` during this audit. No runtime command, dispatcher probe, test suite or live provider was run; no operator authorization for a probe was given.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| `AMENDMENT_PROFILES` (`compost`) | soil-amendments.ts:25-34 | read by `applySoilAmendment`, factors, crop-nutrients | source-verified |
| `isAmendmentId` | soil-amendments.ts:74-76 | called by tool handler | source-verified |
| `applySoilAmendment` | soil-amendments.ts:142-240 | called by `apply_soil_amendment` handler | source-verified |
| `amendmentUptakeFactor` | soil-amendments.ts:342-355 | agronomy.ts:1271; status tool | source-verified |
| `amendmentWaterFactor` | soil-amendments.ts:358-369 | agronomy.ts:1506; status tool | source-verified |
| `amendmentNitrogenCreditPerTick` | crop-nutrients.ts:38-52 | agronomy.ts:917 → `applyNutrientFlux` | source-verified |
| `amendmentAlerts` | soil-amendments.ts:251-294 | observe-views.ts:269 | source-verified |
| `recordPrepaidAmendment` | soil-amendments.ts:303-339 | crop-completion.ts:1139 | source-verified |
| `ProductCatalogSchema` / `loadProductCatalog` | products.ts:177,211; loader.ts:33,216 | catalog load | source-verified |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` | registry.ts:578,736,802 | dispatcher/export | source-verified |
| `availableToolsForState` | registry.ts:714 | dispatcher.ts:493 | source-verified |
| `assertStateInvariants` | state/invariants.ts:104 | tick.ts / effects.ts | source-verified |
| `scoreFarmRun` | scoring.ts:968 | run scoring | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, all findings, all exact line citations in this folder.
- **committed-artifact:** none relied upon as proof of current behaviour.
- **runtime-probed:** none. No dispatch, no `bun test`, no check chain, no model call.
- **historical:** prior audit content was treated as unverified and rewritten from source.

## Explicit non-claims

- No claim that a fixed-seed 365-day dispatcher run reaches terminal state.
- No claim of compost-attributable profitability for seed 1001 or any other seed.
- No claim that catalog purchase of compost is consumable by an application work order (it is not, F-02).
- No claim that best/worst timing contrast exists beyond stacking/expiry (F-03).

## Evidence-limit note

Filesystem reads were intermittently unavailable during the audit; every symbol marked above was re-read successfully on retry, and no "missing" result was recorded from a failed read.
