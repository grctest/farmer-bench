# Stage 6 — Sale and profit — honey farmer

**Verdict: Not verifiable (runtime). Evidence: source-verified for wiring; committed-artifact for reference.**

`sell_product honey_extracted` through spot/auction/processor channels must enforce buyer standing/capacity, oversupply/carryover, lot holds, residue/traceability, caller-price rejection and one cash/receivable/NAV posting.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Exposed | `tools/registry/markets.ts#marketsToolEntries`, `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | registered | source-verified |
| Standing | `engine/buyer-standing.ts#getBuyerStanding/#buyerStandingBlock` | single counterparty accessor; `BUYER_SUSPENDED` blocks before quote (v6 remediation) | source-verified |
| Buyer channels | `engine/apiary-gates.ts`, `engine/apiary-booking-fee.ts`, `engine/direct-channels.ts` | capacity/standing enforced | source-verified |
| Sale blocks | `engine/food-safety.ts#apiarySaleBlocked`, `honeyTradeBlocked` | every outlet calls it (`markets.ts:727`, `market-channels.ts:731`, `community.ts:336`, `registry-livestock-sales.ts:419`) | source-verified |
| Settlement | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | engine quote; one posting; NAV reconciles | source-verified |
| Reference | `README.md:3` | mixed driver unprofitable seeds 1–3 | committed-artifact |

## Trace

- **Exposed / reachable / executed:** all channels wired; suspended buyers and held lots fail closed before quote.
- **Effective:** grade/standing/residue derived from state; caller price ignored.
- **Settled / durable:** integer-lb lots, unique ids, balanced ledger, NAV after tick/year boundary.
- **Repeatable:** second harvest/sale cycle mechanically available.
- **Economic:** no apiary-only margin published; persona profitability **not established** (HNY-01).

## What works
All-outlet sale-block parity, buyer standing, engine pricing and once-only posting.

## What is broken or missing
HNY-01 (High) economics evidence; HNY-02/HNY-03 observability gaps from stage 5.

## How to fix
With operator approval, run a seed-1 apiary-only season with two harvest/sale cycles and assert balanced ledger and positive NAV; record as runtime-probed.
