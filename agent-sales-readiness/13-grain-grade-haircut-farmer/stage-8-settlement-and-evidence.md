# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows grade-discount value actually landing in cash, receivables, NAV or buyer standing. **Partly yes**: the value flow is real in source and the seed-1 dispatcher probe succeeded, but neither the committed reference year nor any driver isolates grade as a decision variable, and every fixed seed is unprofitable, so a grade-aware agent cannot demonstrate an edge.

## What works

- **F-12 — the fixed-seed probe ran successfully (contrary to the shared brief's EIO expectation).** `/workspace/.tools/bun -e` with `createRun({seed:'1'})` → `createSession` → `invokeTool`: `get_market_prices` returned `OK` (corn 460c, soybean 1150c, wheat 600c), `get_observation` returned `OK`, two `end_phase` calls reached phase `evening`, and `sell_spot` with `priceCents: 999999` returned `INVALID_SALE` "spot price is engine-controlled". No EIO or `Input/output error` occurred with this binary. No live model provider was used.
- **F-01 — settlement is real.** `settledLotPriceCents` → `qualityAdjustedPriceCents` → `sellSpotLot` (`src/farmbench/engine/markets.ts:376-501`) debits `cash` (or `receivables` for deferred pay, `marketing-contracts.ts:784-809`), credits `crop_sales`, and decrements lot book value; `recordSaleReputation` updates buyer standing (`markets.ts:539-543`, `logistics.ts:892`, `reputation.ts:154`). [[lat.md/finance#Ledger]] [[lat.md/events-markets#Markets and prices]]
- **Deterministic reference artifact exists.** `docs/reference/scripted-year-baseline.json` records a full 365-day `scripted_farm_year` run for seeds 1/2/3 with opening NAV 26,586,000c and terminal NAVs 20,951,406 / 21,485,675 / 21,657,222c; `scripts/check-reference-year.ts` re-verifies NAVs, profit and lot counts ([[lat.md/validity-evidence#Baselines]]).
- The scripted driver does dry and sell graded grain through public tools (`src/farmbench/runner/scripted.ts:565-603`), and scoring is deterministic/dual-basis (`src/farmbench/engine/scoring.ts:585`, [[lat.md/scoring#NAV and outcomes]]).

## What is broken or missing for an AI agent

- **F-11 — no fixed seed is profitable and no grade scenario isolates the edge.** The artifact records profitCents −5,634,594 (seed 1 = **−$56,345.94**), −5,100,325 and −4,928,778 with `profitable:false` on all three and one harvested lot. `[[lat.md/validity-evidence#Baselines]]` states fixed household/rent costs and realized yields still need calibration and `scripts/check-reference-year.ts` does not enforce a profitability floor. `scripted.ts:565-603` dries wet grain to pass the moisture gate, not to optimize grade, and no lifecycle driver/scenario family varies grade ([[lat.md/runner-scripts#Lifecycle drivers]]).
- **No grade-to-cash reconciliation artifact.** The reference artifact records only NAV/profit/lot count, not grade distribution, applied `gradeDiscountRate`, settlement ticket nets or buyer standing changes; there is no evidence that a better grade produced more cash on any seed.
- **F-02/F-08 — observability and quote mismatch remain.** With no grade in `buildObservation` and `get_market_offers` showing the un-reputed market price, an agent cannot prove from public reads that its haircut was applied correctly even though cash moved.
- **F-04 — the only visible grade figure is advisory.** `data.gradeDiscountCents` (`logistics.ts:976`) is computed on an already-discounted price and is not the cash delta, so an agent auditing cash against that number will find a discrepancy.

## How to fix

1. Add a `grain_grade_haircut` lifecycle driver/scenario that sells otherwise identical lots at two grades on `--seed 1` and asserts the worse grade yields lower cash/NAV and a different `gradeDiscountRate`, publishing its score band beside the reference artifact.
2. Extend `docs/reference/scripted-year-baseline.json` (and `scripts/check-reference-year.ts`) with grade, applied rate, ticket net, buyer standing delta and cash/receivable deltas for each sale, so grade-to-cash is auditable from the committed evidence.
3. Rebalance fixed obligations/yield and enforce a published profitability floor; re-run the seed-1 probe once runtime is available to verify a grade-aware agent beats a naive planter. [[lat.md/validity#Calibration and performance]]

## Evidence

Source-verified + real probe + committed artifact: `docs/reference/scripted-year-baseline.json`; `scripts/check-reference-year.ts`; `scripted.ts:565-603`; `scoring.ts:585`; `markets.ts:376-501,539-543`; `logistics.ts:892,976`; `reputation.ts:154`. Seed-1 probe results are recorded in this folder's [README.md](README.md) and [findings-and-fixes.md](findings-and-fixes.md) (F-09, F-12). [[lat.md/validity-evidence#Baselines]] [[lat.md/agent-readiness#Agent readiness audits]]
