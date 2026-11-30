# Stage 2 — Counterquotes

**Verdict:** Fully functional. `submitNegotiationOffer` returns bounded counterquotes derived from state, seed and relationship; a caller-chosen price or fair-price is ignored.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Offer handler | `src/farmbench/engine/negotiation.ts#submitNegotiationOffer:366` | source-verified | pass |
| Bounded counterquotes | `negotiation.ts#counterQuoteForRound:256` (opening→reservation progress) | source-verified | pass |
| Seeded opening quote | `negotiation.ts#openingCounterQuoteCents:220` | source-verified | pass |
| Caller fair-price ignored | `tools/registry/advanced-systems.ts:472-518` (`ignoredArgs`) | source-verified | pass |
| Tool caller | `advanced-systems.ts:489-527` | source-verified | pass |

## Complete trace

- **Exposed:** offer tool registered once with action/alias schema.
- **Reachable:** requires an open, unexpired session within max rounds (`negotiation.ts:377-392`).
- **Executed:** acceptance compares the farmer price to the persisted/seeded reservation; rejection returns a counter from `counterQuoteForRound`.
- **Effective:** counterquotes are bounded between opening and reservation, never caller-chosen.
- **Observable/recoverable:** last counterparty offer and status returned redacted; `COUNTERED`/`ACCEPTED`/`REFUSED`/`EXPIRED` codes specific.
- **Settled/durable:** offers append to persisted session.
- **Repeatable/economical:** round cap prevents infinite haggling.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `negotiationRelationshipFactor`, `createNegotiationSession`, `submitNegotiationOffer`, `counterQuoteForRound`. Historical stage analysis above is retained.
