# Stage 2 — Bunch revenue by grade — flower budget

Verdict: **Partial**. Grades and settlement haircuts are live, but no integrated per-cut bunch revenue result is exposed; the budget helper infers revenue from ledger memo suffixes. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Grade ladder with cull | source-verified | `flower-contract.ts:29-37` | present |
| Grade/lot settlement live | source-verified | `market-sale-paths.ts#settledLotPriceCents` | present |
| Revenue inferred from memo suffix | source-verified | `flower-enterprise.ts#cropRevenueCents:33-48` | FBE-02 |
| No bunch-revenue tool | source-verified | registry grep | FBE-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `sell_direct`, `sell_spot`, florist channels |
| Exact schema | no caller price admitted at florist outlets |
| Registration / availability | markets channels domain |
| Handler | settles persisted graded lot |
| Engine mutation | cash/receivable posting |
| Scheduler/Night caller | sale handler (synchronous) |
| Persisted state / invariants | lot grade, `crop_sales` credit |
| Observation / alert | settlement ticket |
| Ledger / NAV settlement | one posting per sale |
| Exact source symbols | `settledLotPriceCents`, `buildSettlementTicket`, `cropRevenueCents` |
| Evidence class | source-verified |

## Findings raised here
FBE-02 recurs: grade settlement is live but there is no per-cut bunch revenue budget result reachable by the agent.
