# Verification — `crop protection SKUs`

All rows re-derived from current `src/` during this re-run. No runtime command, dispatcher probe, test suite or live provider was run; no operator authorization for a probe was given.

## Symbol / live-caller verification

| Symbol (exact) | Location | Live caller / status | Class |
|---|---|---|---|
| applySprayWorkOrder | engine/crop-operations.ts:970 | spray_field work order | source-verified |
| resistanceFactorAfterSpray | engine/application-constraints.ts:1527 | agronomy.ts:393; pests.ts:841 | source-verified |
| applySprayLabelChecks | tools/work-order-label-checks.ts:91 | work-order-planning.ts | source-verified |
| applySprayToZones | engine/spatial-nutrients-spray-health.ts:812 | zone settlement | source-verified |
| crop_protection.json | catalog/data/products/crop_protection.json | catalog load | source-verified |
| TOOL_REGISTRY / availableToolsForState | tools/registry.ts:578,714 | dispatcher | source-verified |
| postLedgerEntry / assertStateInvariants | ledger.ts:141; state/invariants.ts:106 | settlement | source-verified |
| buildObservation | engine/observe.ts:2377 | alerts | source-verified |

## Claim classification summary

- **source-verified:** all stage facts, findings and line citations in this folder.
- **committed-artifact:** none relied on as proof of current behavior.
- **runtime-probed:** none. No dispatch, `bun test`, check chain or model call.
- **historical:** prior audit content treated as unverified and rewritten from source.

## Explicit non-claims

- No claim that a fixed-seed 365-day dispatcher run reaches terminal state.
- No claim of crop protection SKUs-attributable profitability for seed 1001 or any other seed.
