# Stage 8 — Profit: can a chicken-only year clear a positive NAV?

**Agent goal:** finish 365 days through public tools with positive cash and NAV on a fixed seed, without relying on a bug.

**Intent:** `lat.md/scoring.md#NAV and outcomes`, `lat.md/finance.md#Ledger`, `lat.md/finance-night.md#Night finance internals`, `lat.md/validity-evidence.md#Baselines`, root `README.md` (lines 3-7: the scripted driver is not reliably profitable across seeds).

## What the current code and docs say

Money is real and double-entry: `postLedgerEntry` / `assertLedgerBalanced`, night settlement in fixed order, and `scoreFarmRun` / `computeNav` dual-basis NAV (`lat.md/finance.md#Ledger`, `lat.md/finance-night.md`, `lat.md/scoring.md#NAV and outcomes`; `src/farmbench/engine/scoring.ts:229`). Household draw, rent and upkeep are charged nightly (`src/farmbench/engine/finance/household-night.ts`; `implementation-status.md:182`). `get_upcoming_obligations` and cash-runway views surface the payable wall before bankruptcy (`lat.md/finance.md#Obligations, tax, and bankruptcy`).

## Fresh seed-1 results (v2)

All runs used fresh `createRun({ seed:'1' })`, `createSession`, `invokeTool`, three interactive phases + `end_day` per day, and only registered tools. NAV computed with `computeNav(state)` on the completed run. Opening NAV = **27,486,000¢**.

| Strategy (correct daily feed/water/collect/sell-eggs driver) | Days | Terminal NAV | Profit | Verdict |
|---|---|---|---|---|
| Layer-only, 350 head | 365 | 23,069,402¢ | **−4,416,598¢** | Negative (≈ −$44k) |
| Layer-only, 1,500 head (max flock, genetics cap fixed) | 365 | 26,553,604¢ | **−932,396¢** | Negative but near break-even (≈ −$9k) |
| v1: 60 starting layers → `send_to_processing` day 1 | 21 | 35,426,660¢ | +7,940,660¢ | Exploit only — **CF-3 now FIXED, path no longer pays cull-cow** |

The two layer-only runs are the best legitimate, non-exploit poultry loops available. Both completed the full 365 days without a crash or bankruptcy, settled 364 egg collects and 364 sales each, and kept feed delivered (no `noFeedDays`). Herd attrition from 350→180 and 1,500→670 over the year reduced egg revenue, and fixed costs (household draw ~3,650,000¢/yr, rent ~900,000¢/yr, upkeep) dominate at these flock sizes. Scaling to 1,500 head — only possible because CF-7 is fixed — cuts the loss roughly fivefold but still does not clear the fixed-cost wall.

These results are consistent with the published reference: `implementation-status.md:182` records that even after the correctness fixes the reference loses ~$50k/yr on all seeds, and no profitability floor was added to `scripts/check-reference-year.ts`. The root `README.md:3-7` explicitly says the shipped scripted driver is "not reliably profitable" and the baseline is "evidence, not a profitability claim" (`lat.md/validity-evidence.md#Baselines`).

## What works toward profit

- Correct settlement now reaches cash: egg sales, `process_livestock` → `sell_product`, and `send_to_processing` per-head payouts all posted balanced entries in probes (CF-3/CF-6 FIXED; `src/farmbench/engine/market-sale-paths.ts:60`).
- No crash paths remain from ordinary poultry actions: large purchases (CF-7), two rationed orders (CF-8), hatchery night passes (CF-2) and schema-complete calls (CF-1) all completed a 365-day run cleanly.
- The world can be profitable in general; the gap is poultry-specific calibration, not broken accounting.

## What is still broken / missing

**CF-15 (Medium, NEW, STILL OPEN) — fixed-cost / yield calibration.** A commercially sized 1,500-head layer flock still ends seed 1 NAV-negative. Resolving this needs external agronomic/economic data (replacement values for household draw, rent, feed and eggs), not an arbitrary local constant (`implementation-status.md:180-183`). A defensible profitability floor for a poultry-only benchmark is absent.

**CF-9 / CF-10 (High, STILL OPEN).** The multiplier decay and premature pullet laying distort the egg-yield curve in opposite directions (see [stage 6](stage-6-production.md)); until fixed, the *shape* of the production economics is wrong even where the annual total happens to be close.

**CF-11 / CF-12 / CF-13 (Medium, STILL OPEN).** Housing capacity seam, discoverability and calibration drift keep an agent from optimizing the flock correctly (see earlier stages).

**n/a — v1 CF-3 "only easy profitable strategy" note is superseded.** The cull-cow payout exploit is closed, so that path no longer produces a positive NAV.

## Exact fixes

1. **CF-15:** publish a calibrated poultry-only baseline (eggs/dozen price, feed cost, layer replacement, household/rent allocation) and either add a profitability floor to `scripts/check-reference-year.ts` for a dedicated chicken scenario, or explicitly document that a poultry-only year is not expected to clear fixed costs at current prices (`lat.md/validity-evidence.md#Baselines`, `lat.md/finance.md#Obligations, tax, and bankruptcy`).
2. **CF-9 / CF-10:** implement the production fixes in stage 6 before re-measuring profit; re-run the 350/1,500-head seed-1 drivers afterward.
3. **CF-7 follow-up:** keep `GENETICS_LEDGER_CAP = 400` aligned with `MAX_ADVANCED_SYSTEM_ENTRIES` so the 1,500-head layer cap is reachable without an invariant crash.
4. **CF-11 / CF-12 / CF-13:** apply the housing, discoverability and calibration fixes so an agent can plan an economically correct flock from observation alone.

## Bottom line

A chicken-only agent can complete a full, crash-free 365-day season and settle real transactions on seed 1, but **still cannot turn a legitimate positive NAV**: the best correct layer-only driver loses ~$44k at 350 head and ~$9k at 1,500 head. The old profit was an exploit that is now fixed. The remaining blocker is economic calibration plus the two still-open production-model bugs — system issues, not agent skill.
