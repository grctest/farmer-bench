# Stage 7 — Profit (not verifiable)

Component and SCC price effects are source-derivable; no authorized fixed-seed premium-vs-warm-vs-withdrawn comparison was run.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `milkComponentPricing`, `milkSccDiscountFactor`, `tankDumpShare` |
| Reachable | Pass | source-verified | collect/sale handlers |
| Executed | Pass | source-verified | handlers and Night tank tick |
| Effective | Partial | source-verified | price realized from components/SCC; warm-tank discount via dump share; dead skill factor (MC-02) |
| Observable | Pass | source-verified | grade, dump share, codes |
| Settled | Pass | source-verified | cash/ledger; NAV via `scoreFarmRun` |
| Repeatable | Not verifiable | — | no 365-day run; committed reference seeds 1–3 unprofitable (committed-artifact) |

## Trace

Realized price = base x certification premium x welfare multiplier x component/SCC multiplier, less graded dump share. A warm tank at 9 °C dumps the full load but only after the clamped `milkAndBlock` check has passed; a withdrawn or high-SCC lot is rejected earlier. No measured delta between premium, high-SCC, warm and skipped-milking strategies exists.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Price formula components | source-verified | `registry-livestock-sales.ts:970-1000` |
| No counterfactual | — | no probe; `README.md:3` committed-artifact |

Finding: MC-04. No **runtime-probed** claim.
