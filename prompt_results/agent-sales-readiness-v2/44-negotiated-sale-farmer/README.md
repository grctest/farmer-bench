# The negotiated sale farmer — agentic readiness audit (v2, re-run)

Audited under one narrow lens: hidden reservation price, geometric concessions and a hard band on the agreed price. The agent opens a negotiation, submits offers across rounds, watches counter-quotes converge, settles only at an engine-derived in-band price, and expects a caller-supplied out-of-band price to be rejected. Auctions and elevator pools are out of scope.

## Grounding and evidence labels

- Non-test `lat.md/*.md` only (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`; focus on `lat.md/marketing-channels.md`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/events-markets.md`.
- **source-verified** = definition + live-caller chain opened in current `src/`; **runtime-probed** = observed `--seed 1` `farmbench play` result (bun 1.4.5); **committed-artifact** = `scripted-year-baseline.json` / `scripted.ts`. No live model provider; no files outside this folder modified.

## Verdict

**Ready with gaps.** Reservation is state-derived and redacted, concessions are geometric and used by live rounds, the hard band blocks out-of-band prices, and settlement posts real cash at the engine agreed price while reporting the caller price as ignored. Two gaps remain: no committed multi-round settlement scenario and a thin provider schema for `settle_negotiated_sale`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Counterparty profile readable; reservation hidden (runtime-probed status read). |
| 2. Reservation | [stage-2-reservation.md](stage-2-reservation.md) | Seed/state derived; caller cannot set it. |
| 3. Concessions | [stage-3-concessions.md](stage-3-concessions.md) | Geometric schedule used by a live round. |
| 4. Offers | [stage-4-offers.md](stage-4-offers.md) | `submitNegotiationOffer` persists session state. |
| 5. Agreed price | [stage-5-agreed-price.md](stage-5-agreed-price.md) | Engine agreed price is the payment basis. |
| 6. Hard band | [stage-6-hard-band.md](stage-6-hard-band.md) | Out-of-band prices rejected before posting. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | `settle_negotiated_sale` posts real cash; caller price ignored. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No committed negotiation scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 2 open + 2 resolved. |

## Cross-cutting facts (source-verified)

- Session chain: `open_negotiation` (`advanced-systems.ts:310+`) → `seededReservationPriceCents` (`engine/negotiation.ts:181`, callers `:267,305,402`) → `submitNegotiationOffer` (`:366`, tool caller `advanced-systems.ts:486`) → `counterQuoteForRound` (`:256`, caller `:445`).
- Settlement chain: `negotiationAgreedPriceCents` (`negotiation.ts:487`; callers `advanced-systems.ts:560`, `advanced-systems-negotiation.ts:40`, `leases.ts:406`) → `negotiatedSalePriceWithinBand` (`:116`, caller `advanced-systems.ts:599`) → `sellSpotLot` (`:625-635`).
- Redaction: `publicNegotiationSessions` (`tools/registry/advanced-systems-negotiation.ts:8-42`) exposes offer history and agreed price but no reservation field.
- Registry: `advancedSystemsToolEntries` includes `settle_negotiated_sale` (`advanced-systems.ts:529-541`).
