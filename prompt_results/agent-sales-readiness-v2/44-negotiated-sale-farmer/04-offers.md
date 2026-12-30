# 04 — Offers

**Question.** Does `submitNegotiationOffer` mutate session state through the dispatcher?

**Answer.** Yes.

## Source trace

- Engine: `src/farmbench/engine/negotiation.ts#submitNegotiationOffer`
  returns `INVALID` (non-positive/unsafe price), `REFUSED` (session not open, or `round > maxRounds`), `EXPIRED` (window passed, session marked `expired`), `ACCEPTED` (farmer offer crosses the seeded acceptance price, session marked `accepted`), or `COUNTERED` (round increases, counter offer appended, `relationshipScore + 2` capped at 100).
- Dispatcher: `make_negotiation_offer` (`src/farmbench/tools/registry/advanced-systems.ts#makeNegotiationOfferTool`, order 120) maps the returned session back into `state.negotiation.sessions` and stamps `lastNegotiationYearIndex`/`lastNegotiationDay`.
- `fairPriceCents` from the caller is ignored and reported in `ignoredArgs`; the persisted session value (or last counter as legacy fallback) is the base.
- Input schema: `priceCents` is required (`src/farmbench/tools/input-schema-fallbacks.ts`), extra args accepted through `schemaWithExtraArgs`.

## Probe evidence (seed 1)

From `probes/probe-negotiation-loop.output.txt`:

- `make_negotiation_offer {sessionId, priceCents: 300, quantity: 1000, unit: 'bu'}` → `ACCEPTED`;
  persisted session `status: 'accepted'`, `offers: 1`, `relationshipScore: 50`.
- From `probes/probe-concession-schedule.output.txt` (ask 900):
  - round 1 → `COUNTERED`, `counterOfferCents: 453`, persisted `offers: 2`, `relationshipScore: 52`;
  - round 2 → `COUNTERED`, `counterOfferCents: 454`, persisted `offers: 4`, `relationshipScore: 54`.
  Session state genuinely changes on disk.

## Friction

- **Three-strike lock (finding F-04).** Repeating the same offer price (900) in the same phase returned `COUNTERED`, `COUNTERED`, then `LIMIT_REACHED` on attempts 3–5. The dispatcher's canonical-hash failing-call key (`src/farmbench/runner/dispatcher.ts#invokeToolCore`) treats a COUNTERED reply as a failing call, so an agent iterating a fixed ask gets locked until the next phase. Vary the price or call `end_phase`, or see the fix in `findings-and-fixes.md`.

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **pass** (state mutation is real)

