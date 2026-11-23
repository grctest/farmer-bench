# Stage 3 — Concessions

The persona expects counter-quotes that converge geometrically toward the hidden reservation across rounds. The engine does implement a real geometric schedule and a live round consumes it, so this is not dead code. However, the shipped buyer profile concedes only 1% per round for at most four rounds, and a fourth farmer offer is refused outright, so the visible counter-quote moves roughly 1–3% of the opening-to-reservation gap — too little for an agent to infer the walk-away price in the available window.

## What works

- `counterQuoteForRound` interpolates geometrically: `opening + (reservation - opening) * (1 - (1 - p)^(round - 1))` with `p = min(0.95, per_round_concession_pct / 100)` (`src/farmbench/engine/negotiation.ts:150-170`, formula at `:163-169`). It calls the live `openingCounterQuoteCents` and `seededReservationPriceCents` at `:160-161`.
- It has a genuine production caller: `submitNegotiationOffer` calls it with `round: round + 1` when a farmer offer is not accepted (`negotiation.ts:335-344`), and persists the returned value as a `by: 'counterparty'` offer in `session.offers` (`:345-359`). The tool echoes `counterOfferCents` in its result data (`src/farmbench/tools/registry/advanced-systems.ts:429-443`). [[lat.md/enterprise-economics#Options and negotiation]]
- The schedule is seeded and deterministic — opening noise, reservation noise and the round progression all derive from the run seed and opening state (`:109-113,137-140,160-169`), satisfying stream isolation in [[lat.md/simulation#Determinism]].

## What is broken or missing for an AI agent

- **The schedule is effectively flat at catalog rates.** `neg-buyer-standard` sets `per_round_concession_pct: 1`, `max_rounds: 4`, `initial_concession_pct: 1.5`, `reservation_spread_pct: 10` (`src/farmbench/catalog/data/negotiation/profiles.json:20-33`). With the first counter at progress 1% (round 2), then ~1.99% and ~2.97%, and the fourth farmer offer refused at `negotiation.ts:325-334`, the agent sees at most three counter-quotes that barely move. The persona's "watch counter-quotes converge geometrically" is technically satisfied but operationally useless for locating the hidden reservation.
- **The counter-quote is not the settlement price.** The accepted price is the farmer's offer (`negotiationAgreedPriceCents`, `negotiation.ts:363-381`), so the converging quote an agent studies never itself becomes cash — see stage 5.
- No observation or tool data publishes the projected schedule or the number of rounds remaining; the agent only sees individual counter-offers and `maxRounds`, so it cannot plan a concession strategy from the engine's curve.

## How to fix

- Recalibrate the buyer profile (e.g. `per_round_concession_pct: 8–12`, `max_rounds: 6`, matching `reservation_spread_pct: 10`) in `src/farmbench/catalog/data/negotiation/profiles.json:20-33`, and revisit the `round >= session.maxRounds` refusal at `negotiation.ts:325-334` so the final round still yields a counter-quote.
- Publish the next quote and rounds remaining in `make_negotiation_offer` result data (`advanced-systems.ts:429-443`) and in `publicNegotiationSessions` (`:76-96`), so an agent can plan against the engine curve.
- Add a seeded regression that records counter-offers for rounds 1–5 and asserts monotone convergence toward `reservationPriceCents` with at least, say, 50% of the gap closed by the last available counter.

## Evidence

Source-verified: `negotiation.ts:109-113,123-170,256-360,363-381`; `advanced-systems.ts:76-96,335-344,429-443`; `src/farmbench/catalog/data/negotiation/profiles.json:1-65`; `tests/unit/engine/negotiation-options-marketing.test.ts:47-126`. [[lat.md/enterprise-economics#Options and negotiation]] [[lat.md/catalog-domains#Water, sensors, and contracts]]. Probe note: counter-quote behaviour was not runtime-probed by the single `--seed 1` noop run (folder README); numbers above are derived from the committed catalog and formula.
