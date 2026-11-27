# Stage 6 — Caller-proof pricing at every outlet

Verdict: **Not functional** for flowers. Existing outlets ignore caller prices for processed goods, which is the right pattern, but the flower line has no grade rows or product ids, so no florist bunches or bouquets can be priced at any outlet.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower product id or grade price |
| Reachable | Fail | No graded lot to sell |
| Executed | Fail | No flower sale call |
| Effective | Fail | Grade a cannot earn more than b/c; cull cannot be refused |
| Observable and recoverable | Fail | No price schedule readout |
| Settled and durable | Fail | No flower cash |
| Repeatable and economical | Fail | No two-grade price comparison |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Direct outlet is caller-proof | `src/farmbench/tools/registry/market-channels.ts#sell_direct:290` | Description states caller prices ignored; settles processed goods | source-verified |
| Product outlet is caller-proof | `src/farmbench/tools/registry/markets.ts#sell_product:639` | Same rule for processed goods | source-verified |
| Finished-good gate is live | `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate:342` | Lineage/withdrawal checks for processed_* lots | source-verified |
| Grade table lacks florist rows | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:19`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123` | No flower grades/prices | source-verified |
| Design intent requires caller-proof price | `lat.md/enterprise-economics.md:29`, `lat.md/marketing-channels.md:29` | Settlement ignores caller labels generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `sell_direct:290`/`sell_product:639` accept product ids; no flower product.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no florist outlet.
3. **Handler.** Sale handlers price known products; flower product absent.
4. **Engine mutation.** No flower cash or standing move.
5. **Scheduler / Night caller.** No flower sale order.
6. **Persisted state + invariants.** No flower lot to validate.
7. **Observation / alert.** No florist price schedule.
8. **Ledger / NAV settlement.** `postLedgerEntry:141` books no flower revenue.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FGRD-04 (High). Fix: add florist grade/product rows to `GRADE_DISCOUNTS:19` and `finishedGoodPriceCentsPerKg:145`, keep every outlet's no-caller-price rule, and verify a cull is unsellable as a premium grade. See `findings-and-fixes.md`.
