# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav`; `runner/scripted.ts` (sell_land usage at 1294); `docs/reference/scripted-year-baseline.json` (committed-artifact).

## What works

- Both sales move cash, the ledger and the NAV buckets (structures/land) in a fixed-seed 365-day run; the scripted driver already exercises `sell_land`, so the path is exercised by the committed reference run.
- The reported NAV is dual-basis; the forced basis applies structures 0.5 and land 0.9 haircuts, so a holding-vs-forced reconciliation can attribute the sale.
- No mint: the structure gross is bounded by the condition-scaled basis and fees, and the land price by the engine's market/revaluation quote.

## What is broken

No settlement defect. The two Medium issues (orphaned field-bound seams, loss basis) affect bookkeeping completeness rather than whether cash moves.

## Fix

See findings F51-1 and F51-2.
