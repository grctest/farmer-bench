# 44 - Negotiated sale farmer audit (agent-sales-readiness-v2)

Audit of the negotiated-sale tech tree (hidden reservation, geometric
concessions, hard settlement band) for agentic readiness over a 365-day season.
Source-only audit: runtime behavior is **not re-probed** (see
`verification.md`).

## Stage documents

| Stage | Document | Headline result |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Counterparty profile and standing are readable; the reservation is redacted from public sessions. |
| 2 Reservation | `02-reservation.md` | `seededReservationPriceCents` is seed/state-derived and caller `reserve`/`fairPriceCents` are ignored. |
| 3 Concessions | `03-concessions.md` | `counterQuoteForRound` is a live geometric schedule, but it recomputes a reservation that can drift from the persisted acceptance threshold. |
| 4 Offers | `04-offers.md` | `submitNegotiationOffer` persists rounds through `make_negotiation_offer`. |
| 5 Agreed price | `05-agreed-price.md` | `negotiationAgreedPriceCents` is the price settlement uses. |
| 6 Hard band | `06-hard-band.md` | `negotiatedSalePriceWithinBand` rejects out-of-band agreed prices before any sale posts; an accepted deal can be unsettleable. |
| 7 Settlement | `07-settlement.md` | `settle_negotiated_sale` posts real cash, consumes the lot and records buyer reputation. |
| 8 Settlement and evidence | `08-settlement-and-evidence.md` | Cash, inventory and standing mutate; no runtime year replayed. |

## Findings and fixes

`findings-and-fixes.md` ranks every finding by severity with the exact
file/symbol fix. `verification.md` records method, constraints and caller
chains.
