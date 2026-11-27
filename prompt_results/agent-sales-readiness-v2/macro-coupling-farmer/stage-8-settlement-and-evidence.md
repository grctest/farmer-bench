# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed year shows the adjusted input cost landing in cash, receivables, NAV or buyer standing, and whether a macro-aware agent can prove an edge. The cost settles for real; the *edge* cannot currently be proven because there is no macro counterfactual, no macro attribution, and seed 1 of the published year is unprofitable.

## What works

- Input cost is a real posting: `prepaid_expenses` debit / `cash` credit plus an `input_delivery` scheduled item (`src/farmbench/engine/input-market.ts:782-807`), with `cashCents` rebuilt from the ledger (`:827`); scheduled deliveries materialize into inventory later (`:934`). [[lat.md/finance#Ledger]]
- Sale-side settlement posts cash and reduces inventory/reputation through `sellSpotLot` (`src/farmbench/engine/markets.ts:528-560`) and `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:101-153`); buyer standing is settled and observable (`src/farmbench/engine/market-system.ts:890-904`).
- The committed reference year now has profitable seeds: seed 2 +883,993¢ and seed 3 +1,511,275¢, with seed 1 −470,673¢ (`docs/reference/scripted-year-baseline.json:16-44`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- No artifact attributes any cash delta to beta pass-through: `docs/reference/scripted-year-baseline.json` has no macro mechanic scenario (`:47-336`), and no driver/scenario in `src/farmbench/runner/` targets macro coupling. An agent cannot publish a score band for the strategy.
- `Observation`, notices and NAV breakdown have no macro-cost attribution field (`src/farmbench/engine/observe.ts:1179`; NAV buckets in `src/farmbench/engine/scoring.ts:400-444`), so a 10% corn rally cannot be reconciled to a specific input-cash line after the fact.
- The persona's "turn a profit after coupled input costs" goal is not measurable on seed 1, and published profitability flags are verified bidirectionally rather than requiring every seed to clear a floor ([[lat.md/agent-readiness#V4 scenario sweep (current implemented state)]]).

## How to fix

Add a `macro_coupling` fixed-seed scenario that asserts the cents-level cash delta for an indexed input before/after a seeded move (and an energy-only case once F-01 lands), publish its NAV band, and echo a `betaAttributionCents` reconciliation in the financial report/NAV. Add a counterfactual validity item comparing coupled vs uncoupled input spend. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## Evidence

- `src/farmbench/engine/input-market.ts:782-807,827,934`; `src/farmbench/engine/markets.ts:528-560`; `src/farmbench/engine/market-system.ts:890-904`; `src/farmbench/engine/scoring.ts:400-444`.
- `docs/reference/scripted-year-baseline.json:16-44,47-336`; `README.md:3-5`.
- Probe unavailable: all `--seed 1` runs failed with `EIO`/`Input/output error`; no runtime result was fabricated. Settlement evidence is source-verified plus the committed artifact.
