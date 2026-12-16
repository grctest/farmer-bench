# Findings and fixes - reservation-probe farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Medium | The hidden reservation price is exactly recoverable from three published counteroffers. `src/farmbench/engine/negotiation.ts#counterQuoteForRound` interpolates linearly from the opening quote to the reservation with a deterministic geometric `progress(r)`; `src/farmbench/tools/registry/advanced-systems.ts#make_negotiation_offer` returns `counterOfferCents` each round. Solving `c = 2 - (q3-q1)/(q2-q1)`, `R = q1 + (q2-q1)/c` needs no catalog knowledge. `submitNegotiationOffer` additionally accepts on any offer crossing `R`, a bisection oracle. This contradicts `lat.md/enterprise-economics.md#Options and negotiation` ("cannot discover them by probing"). | Add a seeded per-round perturbation to `counterQuoteForRound` (e.g. `uniform(seed,'negotiation',day, sessionId+':counter:'+round,0)` scaled to at most half the concession step) so the linear system is noisy, or round counterquotes to a coarse grid (e.g. 25 cents) and cap `maxRounds` so the residual interval stays wide. Re-state the doc guarantee as "cannot be recovered exactly"; the acceptance threshold is inherent to bargaining and should be documented as such. |
| F2 | Low | `publicNegotiationSessions` (`src/farmbench/tools/registry/advanced-systems-negotiation.ts`) publishes `markCents` and `acceptedBand`, which the field list in `lat.md/tool-domains.md#Negotiation session redaction#Public negotiation sessions` does not mention. Not a reservation leak, but the doc understates what is disclosed. | Either drop the two fields from the projection or add them to the lat.md field list with their settlement role. |
| F3 | Info | `reservationPriceCents` is persisted inside `FarmState.negotiation.sessions[]` (`src/farmbench/engine/negotiation.ts#createNegotiationSession`), so it is part of every snapshot/archive even though no agent tool returns it. Archive access is operator-only, so this is acceptable, but it means a future read-tool bug could expose it directly. | Store the reservation as a derived value (recompute at use) rather than a persisted field, or exclude `negotiation` internals from agent-facing state projections with an explicit test. |

## What held

- The public session projection omits `reservationPriceCents` and never mutates state.
- The reservation and opening quote are seeded from run seed, session id, profile,
  fair price and opened day; caller fair prices are ignored and echoed.
- Settlement enforces the 0.5x-2x engine-mark band, returning the session to
  `refused` with an `enablingTool` when out of band.
- `counterpartyKind` resolves the named landlord and other counterparties; the
  accepted band and relationship factor are published without the hidden bound.
