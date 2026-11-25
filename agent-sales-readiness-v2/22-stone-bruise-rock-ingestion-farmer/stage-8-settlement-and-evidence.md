# Stage 8 — Settlement and evidence

The agent needs a fixed-seed 365-day year showing stone dockage and rock damage landing in cash, receivables, NAV or buyer standing. **Partly works:** the cash and NAV plumbing is live, but the committed artifact has no stone scenario and the dockage reconciliation is wrong, so the value flow cannot be audited from published evidence.

## What works

- Rock damage posts real `repairs`/`cash` entries and refreshes `finance.cashCents` (`src/farmbench/engine/crop-completion.ts:1283-1302`); docked lots sell through `sell_spot`/`settle_elevator` with caller prices rejected (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`) and engine-derived quotes (`src/farmbench/engine/market-sale-paths.ts:109-194`).
- Buyer standing moves on crop sale revenue and delivery outcomes (`[[lat.md/community-welfare#Counterparty reputation]]`), and `computeNav` applies a bounded stone haircut (`src/farmbench/engine/scoring.ts#scoreFarmRun`). [[lat.md/validity-evidence#Baselines]]
- The 4-phase/365-day clock (1460 ticks) is intact (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **F-04/F-05:** cash realizes dockage once (via quantity) while NAV book value carries it twice, and the market floor can restore the full per-unit quote; the agent cannot reconcile NAV loss to cash loss.
- **F-07:** no stone/rock mechanic scenario exists in `docs/reference/scripted-year-baseline.json:14-44` (seed 1 −470,673, `profitable:false`; seeds 2/3 +883,993/+1,511,275; one harvested crop lot). The published year cannot show the persona's edge.
- No counterfactual compares `cashCents` for a stony untrapped field vs a picked/trapped field, and there is no NAV attribution for stone dockage or rock repairs.
- **F-09:** the fixed-seed probe is blocked by shared-mount EIO, so no runtime transcript is available.

## How to fix

1. Fix F-04/F-05 first so cash, book value and NAV agree on the stone loss.
2. Add a `stone_bruise_rock` mechanic scenario to `src/farmbench/runner/scripted.ts` and publish its cash/NAV/hash in `docs/reference/scripted-year-baseline.json`, with a seed-1 stony-vs-clean assertion.
3. Add stone-dockage and rock-repair NAV/repair buckets so the value flow is attributable, then re-run the fixed-seed probe once the mount is stable. [[lat.md/validity#Publication gates]]

## Evidence

`docs/reference/scripted-year-baseline.json:14-44`; `src/farmbench/engine/crop-completion.ts:1087-1108,1283-1302`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`; `src/farmbench/engine/market-sale-paths.ts:109-194`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. [[lat.md/validity-evidence#Baselines]] Probe unavailable (shared-mount EIO), see folder README.
