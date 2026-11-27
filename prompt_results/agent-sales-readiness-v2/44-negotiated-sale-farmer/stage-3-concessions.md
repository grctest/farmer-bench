# Stage 3 — Concessions

The geometric concession schedule must be used by a live round. It is, but the catalog rates make it practically flat, so an agent cannot infer the walk-away price from convergence within the session window.

## What works

- `counterQuoteForRound` (`src/farmbench/engine/negotiation.ts:150-170`) computes `progress = 1 − (1 − per_round_concession_pct/100)^(round−1)` and interpolates from the seeded opening quote toward the reservation (`:163-169`). The formula is genuinely geometric.
- Its production caller is `submitNegotiationOffer` at `:335-344`, passing `round + 1`; the result is persisted as a `by:'counterparty'` offer at `:345-359`. [[lat.md/enterprise-economics#Options and negotiation]]
- `openingCounterQuoteCents` (`:123-147`) and the relationship factor (`:132-136`) scale the concession by the relationship score.

## What is broken or missing for an AI agent

- The buyer profile `neg-buyer-standard` sets `per_round_concession_pct: 1`, `max_rounds: 4`, `reservation_spread_pct: 10`, `initial_concession_pct: 1.5` (`src/farmbench/catalog/data/negotiation/profiles.json`). A fourth farmer offer is refused without a counter (`negotiation.ts:325-334`), so only three counter-quotes exist and they close roughly 1%, 1.99% and 2.97% of the opening-to-reservation gap. [[lat.md/catalog-domains#Water, sensors, and contracts]]
- Because reservations are session-collision-prone (stage 2), the schedule's supposed hidden target is itself partly learnable from a second session.

## How to fix

- Recalibrate `neg-buyer-standard` (for example 8–12% per round and 6 rounds) and allow a final counter at `maxRounds`; add a seeded regression asserting ≥50% gap closure by the last counter.

## Evidence

- `src/farmbench/engine/negotiation.ts:150-170,335-359,325-334`; `src/farmbench/catalog/data/negotiation/profiles.json` (`neg-buyer-standard`); `src/farmbench/catalog/negotiation.ts#loadNegotiationCatalog`. [[lat.md/catalog-domains#Water, sensors, and contracts]]
- Probe availability: `--seed 1` blocked by EIO; no convergence observation was measured.
