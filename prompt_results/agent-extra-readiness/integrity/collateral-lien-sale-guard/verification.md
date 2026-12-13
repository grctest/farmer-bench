# Verification - collateral lien sale guard (re-run)

Source-only re-run. No dispatcher probe, season, or live provider was run; runtime not
re-probed. Evidence classes: source-verified (file:line) and committed-artifact (docs/tests).

## Verified

| Claim | Evidence |
|---|---|
| `lienSaleGuard` is a hard refusal, called at ~20 outlets | `src/farmbench/engine/lender.ts:846-874`; `engine/market-system.ts:1562`; `engine/marketing-contracts.ts:1168`; `engine/perennial-blocks.ts:1192`, `1367`; `tools/registry/markets.ts:201`, `752`, `992`; `machinery.ts:1506`; `machinery-auction.ts:183`, `415`; `leases.ts:1077`; `diversification.ts:88`; `manure.ts:90` |
| `sell_product` passes a product id to the guard | `tools/registry/markets.ts:992`; lots consumed later at `:1017-1046` |
| Pledge marker is keyed by lot id | `tools/registry/finance-credit.ts:859`; `engine/lender.ts:641-651` |
| Pledgeable collateral excludes livestock/land | `engine/lender.ts:710-743`; description `finance-credit.ts:781-783` |
| Borrowing base includes livestock/land | `engine/lender.ts:233-305` |
| Covenant check runs on live state/NAV each Night from day 306 | `engine/lender.ts:1069-1147`; `engine/finance/lending-night.ts:168`; `COVENANT_CHECK_DAY` at `lender.ts:98` |
| Remedy posts a balanced fee and syncs cash | `engine/lender.ts:1112-1136`; `engine/ledger.ts:255` |
| Step-up is applied by interest accrual | `engine/finance/lending-night.ts:74-88` |
| Payoff/release pair is real | `finance-credit.ts:895-954`, `995-1054`; `lender.ts:798-816` |
| Covenant marker written only on blocked sales | `markets.ts:758`; `leases.ts:1083`; `logistics.ts:1495`; `machinery.ts:1512`; `markets-specialty.ts:960` |
| `LIEN_LOCK_MODE` is `memo_only`, `enforced: false` | `engine/transaction-friction.ts:376-390` |
| `withCovenantCapex` has only the machinery caller | `engine/credit.ts:959-976`; `tools/registry/machinery.ts:1291` |

## Not verified

- No pledge, sale attempt, covenant breach or fee was executed: forbidden by the re-run rules.
  Fixed setup if run later: seed 1, pledge a receipted lot, attempt its sale, breach a covenant
  at day 306, and read the cash delta and ledger posting from `get_balance_sheet`.
- No fixed-seed season was run, so no `--seed 1` dispatcher probe result exists in this audit.

## Queries used

- `grep -rn "lienSaleGuard|checkLenderCovenants|covenantRemedy" src/farmbench --include=*.ts`
- `grep -n "lienSaleGuard" src/farmbench/tools/registry/markets.ts`
- `grep -rn "withCovenantCapex" src/farmbench --include=*.ts`
- `grep -rn "COVENANT_COLLATERAL_SALE_MARKER" src/farmbench --include=*.ts`
- `grep -n "LIEN_LOCK_MODE" -r src/farmbench`
- reads of `engine/lender.ts` (guard, pledge, covenant, remedy), `finance-credit.ts`,
  `markets.ts` (`sell_product`), `lending-night.ts`, `transaction-friction.ts`, `credit.ts`.
