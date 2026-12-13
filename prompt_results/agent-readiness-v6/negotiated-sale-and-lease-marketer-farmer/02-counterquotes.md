# Stage 2 - Counterquotes

`submitNegotiationOffer` must return bounded counterquotes derived from session state and relationship, never from a caller-chosen price.

## Trace

- **Exposed.** `make_negotiation_offer` (`advanced-systems.ts`, domain negotiation).
- **Reachable.** Requires a known `sessionId`, its catalog profile and an open, unexpired session with rounds left.
- **Executed.** The offer price is validated positive and integer-safe; `submitNegotiationOffer` ignores a caller `fairPriceCents` (reported), reads the persisted session `fairPriceCents`, reservation (or re-derives it from the seed), and decides accept/refuse/counter. `counterQuoteForRound` interpolates from `openingCounterQuoteCents` toward the reservation by a per-round concession curve.
- **Effective.** The counterquote is a pure function of seed, session id, profile, subject kind, fair price, relationship score and day. A caller cannot move it by price or fair-price arguments; only the offer itself determines accept/refuse.
- **Observable.** The response returns the counteroffer, ignored args and the redacted session (only the latest counterparty round is shown, older counters are withheld).
- **Settled.** No cash moves on an offer.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- |
| Offer | `make_negotiation_offer` | `submitNegotiationOffer` | offer append | session offers | [[src/farmbench/engine/negotiation.ts#submitNegotiationOffer]] | source-verified |
| Opening quote | - | `openingCounterQuoteCents` | - | - | [[src/farmbench/engine/negotiation.ts#openingCounterQuoteCents]] | source-verified |
| Round quote | - | `counterQuoteForRound` | - | - | [[src/farmbench/engine/negotiation.ts#counterQuoteForRound]] | source-verified |
| Redaction | `get_negotiation_status` | `publicNegotiationSessions` | - | - | [[src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions]] | source-verified |

## Result

**Fully functional.** Counterquotes are state-derived and bounded, and caller price labels do not enter. Not runtime-probed.
