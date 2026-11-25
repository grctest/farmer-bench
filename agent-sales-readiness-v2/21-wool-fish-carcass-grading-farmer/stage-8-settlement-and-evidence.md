# Stage 8 — Settlement and evidence

The agent needs a fixed-seed 365-day year showing grade/yield value landing in cash, receivables, NAV or buyer standing. **Partly works:** all four settlement destinations are live for the products that exist, but no published artifact attributes any of them to animal grades or dressing yield.

## What works

- Fish: `sellFish` posts `cash`/`livestock_sales` and resyncs `finance.cashCents` (`src/farmbench/engine/animal-enterprises.ts:717-736`); the `FISH_GRADE_MULTIPLIER` therefore changes realized cash.
- Wool/carcass: `sellLivestockProduct` posts a balanced ledger with `cash` or `receivables`, removes book value and recognizes the gain/loss in `livestock_sales` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:843-896`); processor sales book `receivables` collected by `market-system.ts` (`src/farmbench/tools/registry/markets.ts:1146-1162`).
- Buyer standing moves on all sales via `recordSaleReputation` (`registry-livestock-sales.ts:877-896`) and on residue failures (`:374-439`); graded lots reach NAV through `src/farmbench/engine/zone-observability.ts#lotNavLines` and `src/farmbench/engine/scoring.ts#scoreFarmRun`. [[lat.md/community-welfare#Counterparty reputation]]
- Caller prices are rejected on every relevant route: `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:132-142,214-227`), `sell_spot` `attemptedSpotPriceArgs` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`), and `sell_fish` accepts only `quantityLb`.
- The 4-phase/365-day clock (1460 ticks) and dual-basis scoring are intact (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **F-01/F-02/F-07:** `docs/reference/scripted-year-baseline.json:14-44` reports seed 1 profit −470,673 cents (`profitable:false`), seeds 2/3 +883,993/+1,511,275, and `harvestedCropLots:1`; there is no wool/fish/carcass lot or grade yield field anywhere in the artifact. The published year is crop-only, so grade management cannot be scored. [[lat.md/validity-evidence#Baselines]]
- Scoring attributes inventory as an undifferentiated lot-value total; there are no wool/fish/carcass grade NAV buckets, so even a graded sale would not produce an attributable NAV line.
- No counterfactual exists comparing an A-graded and C-graded animal lot, or two dressing yields, on seed 1.

## How to fix

1. After F-01/F-02 land, add an `animal_product_grading` mechanic scenario that shears, processes, harvests a pond and sells the graded lots, publishing cash/NAV deltas per product in `docs/reference/scripted-year-baseline.json`.
2. Add NAV attribution buckets for wool/fish/carcass grade premiums and report `productQualityMultiplier`/`dressingYieldPct` in the sale artifacts.
3. Re-run the fixed-seed dispatcher probe once the mount is stable and attach the transcript; the current probe is blocked by EIO (F-09). [[lat.md/validity#Publication gates]]

## Evidence

`docs/reference/scripted-year-baseline.json:14-44`; `src/farmbench/engine/animal-enterprises.ts:717-736`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:843-896`; `src/farmbench/tools/registry/markets.ts:1146-1162`; `src/farmbench/engine/zone-observability.ts#lotNavLines`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. [[lat.md/validity-evidence#Baselines]] Probe unavailable (shared-mount EIO), see folder README.
