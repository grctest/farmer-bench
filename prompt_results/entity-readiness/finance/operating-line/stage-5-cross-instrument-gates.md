# Stage 5 — Cross-instrument gates (operating line)

Verdict: **Fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Lien sale gate | `src/farmbench/engine/lender.ts#lienSaleGuard` → shared `lienSaleDecision`; refusal code `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` `pay_off_lien` → `release_lien` | Pass |
| Sale-outlet coverage | 17 non-test call sites of `lienSaleGuard(...)` outside its definition (grep over `src/farmbench`), including `tools/registry/markets.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `machinery.ts`, `machinery-auction.ts`, `structures.ts`, `manure.ts`, `leases.ts`, `diversification.ts`, `market-system.ts`, `marketing-contracts.ts`, `perennial-blocks.ts` | Pass (matches prompt's 17) |
| Covenant constants | `LENDER_COVENANTS` (7 names), `COVENANT_THRESHOLDS` = 500,000¢ / 0.6 / 1.2 / 200,000¢, `COVENANT_CHECK_DAY` = 306 in `src/farmbench/engine/lender.ts` | Pass |
| Covenant evaluation | `#covenantResults` evaluates all seven, including `insurance_maintained` and `no_collateral_sale_without_consent` | Pass |
| Unpledged lots not blocked | `#isCollateralPledged` false → `pledgedSaleAllowed` returns allowed | Pass |

## Trace

- Guard: `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleDecision`, `#pledgedSaleAllowed`.
- Status query: `#lienSaleStatusForLot` (reports `pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`, `code`, `enablingTool`).
- Covenant Night caller: `src/farmbench/engine/finance/lending-night.ts#covenantsNight` → `#checkLenderCovenants`.

## Findings

- **Low (OL-B, informational)**: At the Night covenant check, `covenantInputsFromState(state, navCents)` is called without `cropId`, so `insurance_maintained` is satisfied by any active policy (`cropPolicyActiveFor` returns `activePolicies.length > 0`). A crop-specific sale path can be stricter. This is consistent with the documented comment but means the Night covenant is not per-crop. No mint path.
