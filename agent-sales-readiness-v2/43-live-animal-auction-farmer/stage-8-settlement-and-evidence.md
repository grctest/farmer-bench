# Stage 8 — Settlement and evidence

The final question is whether auction value lands in cash, NAV, receivables or buyer standing over a season. Real cash is posted on a settled auction, but buyer standing is untouched, no unsold loss exists, and no committed season artifact exercises a live-animal auction.

## What works

- A settled auction posts a balanced `cash`/`livestock_sales` entry for `result.netCents` and refreshes `finance.cashCents` from the ledger (`src/farmbench/tools/livestock/registry-livestock-depth.ts:418-440`). NAV folds cash and remaining herd value (`src/farmbench/engine/scoring.ts#scoreFarmRun`).
- The auction removes sold head and reduces remaining herd `valueCents` proportionally (`:394-417`), so a settled sale does not double-count book value.
- Four phases × 365 days run 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- The handler appends `counterpartyId: result.buyerId` (`:413`) but never updates `counterpartyStanding`/`livestock_buyer` or calls `recordSaleReputation`; other sale paths do (e.g. `src/farmbench/tools/livestock/registry-livestock-sales.ts`). Buyer reputation is inert for the persona's channel. [[lat.md/community-welfare#Counterparty reputation]]
- `docs/reference/scripted-year-baseline.json:1-45` (seed 1 −470,673c; seeds 2/3 +883,993 / +1,511,275c) and its 12 mechanics (`:48-330`) contain no live-animal auction scenario. The `livestock_cull_auction` mechanic (`:211-218`, 116c value flow) calls `cull_livestock`, not the auction tool. [[lat.md/validity-evidence#Baselines]]
- The below-reserve arm records no loss (stage 6), so no counterfactual can show an unsold penalty reaching NAV.

## How to fix

- Update `extendedSystems.marketSalePaths.counterpartyStanding['livestock_buyer']` on settled and failed auctions, persist it, and echo it in result data and observation.
- Add an `auction_reserve` driver publishing cash, ledger and NAV deltas for both arms, verified by `scripts/check-reference-year.ts`.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock-depth.ts:394-440`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json:1-45,211-218`; `src/farmbench/runner/scripted.ts:1127-1137`. [[lat.md/validity-evidence#Baselines]] [[lat.md/marketing-channels]]
- Probe availability: `--seed 1` blocked by EIO; season claims rest on the committed artifact.
