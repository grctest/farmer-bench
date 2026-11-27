# Stage 6 — Decay-to-price

Verdict: **Not functional**. Grade discounts are caller-proof for known grades, but the table has no florist rows and no decayed bunch lot reaches a settlement path.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No florist grade argument or outlet |
| Reachable | Fail | No graded bunch lot |
| Executed | Fail | No sale settlement for bunches |
| Effective | Fail | Warm-held bunches earn no visible discount |
| Observable and recoverable | Fail | No grade/price readout |
| Settled and durable | Fail | No cash from a flower lot |
| Repeatable and economical | Fail | No comparison of cool vs warm lot prices |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Settled lot pricing is live | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123` | Prices persisted grade/value; no flower lot | source-verified |
| Grade table is closed | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS:46`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:19` | Beef/grain/produce grades; no `florist_a/b/c/cull` | source-verified |
| Sale ticket builder lives elsewhere | `src/farmbench/engine/elevator.ts#buildSettlementTicket:842` | Grain ticket; prompt's `market-sale-paths.ts#buildSettlementTicket` citation is stale | source-verified |
| Design intent requires grade-to-price | `lat.md/enterprise-economics.md:29`, `lat.md/marketing-channels.md:11` | Grade premiums reach cash generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Spot/direct sale tools are generic; no bunch lot id is admissible.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower outlet.
3. **Handler.** Sale handlers resolve known lots/products; no flower lot.
4. **Engine mutation.** `settledLotPriceCents:123` never sees a decayed flower grade.
5. **Scheduler / Night caller.** No flower sale order.
6. **Persisted state + invariants.** No grade to persist.
7. **Observation / alert.** No price schedule for florist grades.
8. **Ledger / NAV settlement.** `postLedgerEntry:141` books no flower revenue.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCOOL-05 (High) and FCOOL-12 (Low). Fix: add ordered florist rows to `grade-discounts.ts#GRADE_DISCOUNTS:19` and route bunches through `settledLotPriceCents:123` at every outlet; prevent a cull being sold as grade a. See `findings-and-fixes.md`.
