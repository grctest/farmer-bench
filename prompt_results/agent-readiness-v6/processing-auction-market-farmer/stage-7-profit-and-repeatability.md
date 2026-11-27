# Stage 7 — Profit and repeatability (not verifiable)

Fee/price seams are source-verified; no authorized 365-day outlet-discipline run or second sale cycle was executed.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | fee/capacity/advice tools |
| Reachable | Partial | source-verified | herd targeting implicit (PA-01) |
| Executed | Pass | source-verified | auction and processor handlers |
| Effective | Pass | source-verified | net proceeds from engine fees, welfare/residue gates |
| Observable | Pass | source-verified | queue, gate codes, advice |
| Settled | Pass | source-verified | once-only cash/receivable settlement |
| Repeatable | Not verifiable | — | no fixed-seed run; committed reference seeds 1–3 unprofitable (committed-artifact) |

## Trace

Processor net = weight-graded payout less fee/shrink with a 14-day receivable; auction net = seeded bid less commission/yardage/shrink with immediate cash. `NO_DELIVERY_SLOT` and `AUCTION_UNSOLD` are non-destructive and retryable. A second sale cycle is mechanically possible but was not probed; wrong routing (PA-01), blocked sales and missed pickups change net cash.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Fee math and retry codes | source-verified | `livestock-processing.ts`, `registry-livestock-depth.ts`, `market-system.ts` |
| No counterfactual | — | no probe; `README.md:3` committed-artifact |

Finding: PA-03. No **runtime-probed** claim.
