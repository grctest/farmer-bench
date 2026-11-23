# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows reputation value actually landing in cash, receivables, NAV or buyer standing. Cash and receivable settlement are demonstrably real in source, but the run could not be reproduced here, no reputation-specific driver or counterfactual exists, and the committed reference year — though profitable — is a crop-only script that cannot evidence the persona's edge.

## What works

- Settlement plumbing is live: `sellSpot`/`sellSpotLot` (`src/farmbench/tools/registry/markets.ts:518-543`), `settledLotPriceCents` (`market-sale-paths.ts:109-180`), `sellProduct` (`registry-livestock-sales.ts:269-347,673`), `settleDueForwardContracts` and `settleDueCollections` (`marketing-contracts.ts:81-129,481-919`) all post balanced ledger entries and refresh `finance.cashCents` from the ledger. Reputation premiums, shortfall penalties and standing hits therefore reach real cash/receivable/standing state, not just notices.
- The 4-phase/365-day clock is `1460` ticks and the market system — which calls `settleDueForwardContracts` — is in the canonical tick order (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`, `tick.ts:29`, `systems.ts:181`, `market-system.ts:184`). [[lat.md/simulation#Phase clock]]
- The committed artifact `docs/reference/scripted-year-baseline.json:14-45` records completed runs for seeds 1/2/3 with `profitCents` 435967 / 1521078 / 1860325 and `profitable:true` on all three; seed 1 opening NAV 21,166,000¢ and terminal NAV 21,601,967¢. The shipped year clears a profitability floor even though `scripts/check-reference-year.ts` does not enforce one. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- Scoring publishes `reputationAverage` as terminal stewardship reporting (`src/farmbench/runner/stewardship.ts:30-31,73`, `runner/results.ts:147`), so reputation is at least measured at season end.

## What is broken or missing for an AI agent

- **The fixed-seed probe failed.** `node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` printed `run started` then `Canonical JSON does not allow values of type undefined` (exit 1); the shared mount also injects intermittent `EIO reading .../core/rng.ts`. No dispatcher/driver result was observed, so no runtime claim about reputation value is made here (recorded as Info/Low).
- **No reputation counterfactual.** The baseline driver is `scripted_farm_year`, a crop plant/dry/deliver script with no counterparty-default, blacklist, appeal or reputation-scenario step. There is no driver or scenario that sets a low-score buyer and compares NAV against a high-score buyer; `settledLotPriceCents` has only a unit-level reputation test (`tests/unit/engine/v3-finance-wiring.test.ts:253-255`).
- **Reputation never reaches NAV directly.** `reputation.ts:4-7` states it is valued into no NAV bucket; `scoring.ts` has no reputation term. Any NAV difference is second-order through cash from a ±5% price effect, which is below the year's normal yield/weather variance.
- **The committed artifact contradicts its own documentation.** `lat.md/validity-evidence.md:11` says the script is "profitable on one of the three seeds" and later "unprofitable on all three seeds", while the JSON shows all three profitable. The doc is stale; a reader cannot rely on the docs for the economic baseline. [[lat.md/validity#Validity]]
- **Buyer standing observed by the agent is a different seam** from the score that prices cash (Stage 2/7), so an agent that optimises `get_market_standing.standing` may not improve the price it actually receives.

## How to fix

1. Make the seed-1 probe reproducible (fix the canonical-JSON `undefined` in the scripted driver) and add a dedicated `buyer_reputation_year` driver/scenario that signs a forward contract, records a default, appeals, and publishes its score band and NAV.
2. Add a counterfactual check in `scripts/check-reference-year.ts` asserting that a trusted buyer yields higher cash/NAV than a blacklisted buyer on the same lots, and add the missing reputation/standing NAV bucket if reputation is meant to be scored.
3. Reconcile `lat.md/validity-evidence.md:11` with the committed JSON (or regenerate the artifact) so the published baseline and the docs agree.

## Evidence

Source-verified: `markets.ts:518-543`; `market-sale-paths.ts:109-180`; `registry-livestock-sales.ts:269-347,673`; `marketing-contracts.ts:81-129,481-919`; `tick.ts:29`; `systems.ts:181`; `market-system.ts:184`; `stewardship.ts:30-31,73`; `results.ts:147`; `reputation.ts:4-7`; `docs/reference/scripted-year-baseline.json:14-45`; `lat.md/validity-evidence.md:11`. Probe: canonical-JSON failure (exit 1), see folder README.
