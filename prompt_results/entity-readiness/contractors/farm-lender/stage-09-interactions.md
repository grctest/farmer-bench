# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Functional.** Credit touches ledger, collateral, liens and sale eligibility; it does not mutate field or herd biology, and the sale gate is shared across outlets.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Sale guard is called from grain/marketing outlets | `src/farmbench/engine/market-system.ts:1562`, `marketing-contracts.ts:1168`, `perennial-blocks.ts:1192,1367`, `registry/markets.ts:201,752,992`, `markets-tool-sell-spot.ts:233`, `markets-specialty.ts:954` | source-verified |
| Machinery/structures/leases outlets guarded | `registry/machinery.ts:1506`, `machinery-auction.ts:183,415`, `structures.ts:215`, `leases.ts:1077` | source-verified |
| Manure and diversification outlets guarded | `registry/manure.ts:90`, `diversification.ts:88` | source-verified |
| Lot-level shared decision for spot/elevator/direct | `lender.ts#lienSaleStatusForLot`; `registry/market-channels.ts:714,781,815,1007`, `logistics.ts:1492` | source-verified |
| Fish sales derive lots from inventory, ignoring caller id | `lender.ts#fishLienSaleGuard:931-941`; `registry/crop-animal-expansion.ts:671` | source-verified |
| Pledging does not mutate crop inventory | `finance-credit.ts#pledge_collateral` only writes applications/funds/notices | source-verified |
| Credit has no field/herd biology dependency | `lender.ts` imports clock, credit, food-safety, fuel-pricing, insurance, ledger, state types only | source-verified |

## Trace

Sell tool -> lot/asset id -> `lienSaleGuard` or `lienSaleStatusForLot` -> `isCollateralPledged` + `hasLienRelease` -> refusal or sale -> ledger. Pledge -> applications/funds -> same guard.

## Notes

- The guard coverage is broad but was verified by call-site enumeration, not by exercising every outlet. `LIEN_LOCK_MODE` is `memo_only` for default-settlement liens, while explicit pledges are refused at the tool layer (`transaction-friction.ts:370-390`).
- No hidden machine or labour capacity dependency was found in the credit path.
