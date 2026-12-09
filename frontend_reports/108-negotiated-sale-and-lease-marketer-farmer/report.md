# The negotiated-sale-and-lease marketer farmer

## Verdict
**Playable with manual fallback.** Negotiation and lease tools are fully present in the dispatcher, but Guided Farm has no negotiation, lease or crop-sale-channel action, and Manual has no session desk to track rounds or expiry.

## Player loop
Open a buyer negotiation for a crop lot and a landlord negotiation for rent, submit offers and read bounded counterquotes, use relationship standing across rounds, accept and settle the sale once, bind the lease with notices, and renew or renegotiate before the session or lease expires.

## Required actions
- Negotiation: `open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, `reopen_negotiation`, `settle_negotiated_sale`, `settle_negotiated_lease`.
- Lease: `negotiate_lease`, `create_lease`, `get_lease_status`, `request_rent_renegotiation`, `decide_rent_renegotiation`, `give_lease_notice`, `terminate_lease`.
- Market context and sale: `get_market_offers`, `get_spot_quote`, `get_market_prices`, `sell_spot`, `sell_direct`, `settle_elevator`.
- Relationship: `get_market_standing`, `get_reputation`.
- Clock and evidence: `get_upcoming_obligations`, `get_nav_breakdown`, `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Open a buyer or landlord session | No | Yes - schema form; session ids typed | Generic run only | No negotiation desk |
| Counteroffer rounds | No | Yes - one call at a time | No | No round history or last-quote view |
| Accept and settle sale | No | Yes | No | Guided's Sell product is not a negotiated sale |
| Negotiate and bind a lease | No | Yes | No | No lease portfolio |
| Notices, renewal and expiry | Partial - deadlines tab lists some obligations | Partial - deadlines plus `get_lease_status` | No | Deadline text is not linked to the decision tool |
| Relationship and standing | No | Partial - standing/reputation reads in Inbox | No | No relationship delta across rounds |
| Market price context | No | Yes | No | Guided sale dialog has no price context |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- No negotiation surface anywhere: active sessions, counterparty, round number, last counterquote, expiry countdown and relationship are not displayed; each call is a blind form submission.
- No lease surface: active leases, rent schedule, notice window, renewal date and renegotiation requests are only visible if the player calls read tools.
- Guided has no crop sale channel: `Sell product` redirects raw crop lots to `sell_spot`/`settle_elevator`, which are not in the Guided catalog, so the harvest-to-cash path dead-ends there.
- Negotiation and lease ids have no entity pickers in Manual; the player retypes ids from Inbox text.
- Deadlines are passive text in Guided and Manual; they do not deep-link to `give_lease_notice`, `decide_rent_renegotiation` or the settlement tool.
- No seed/opening-scenario choice, no stance/observability control, and the AI cockpit cannot be aimed at a negotiation strategy.

## Recommended UX
- Add a **Negotiation desk** card: one row per open session (buyer or landlord, subject, round, last quote, my price, expiry), with Counter, Accept, Reopen and Walk-away buttons and a relationship delta.
- Add a **Leases** card: parcel, term, rent, next installment, notice deadline, renewal status, and renegotiate/terminate actions.
- Add `sell_spot`, `settle_elevator` and `haul_load` to Guided marketing, with a price/basis quote in the dialog.
- Make every deadline row actionable with its enabling tool, and add entity options for negotiations, leases, parcels and contracts.
- Add seed/scenario/stance fields to session creation and a strategy prompt plus scenario selector to the AI cockpit.

## Priority
P1 - negotiated sales and leases are a core money path, not a niche; the missing session desk forces expert-only play.

## Acceptance script
1. Start a Manual session, harvest a crop lot, and open a buyer negotiation via `open_negotiation`.
2. Submit two offers and confirm the counterquotes are bounded by the hidden reservation (no caller price is echoed).
3. Accept and settle the sale; confirm cash posts once and the lot leaves inventory.
4. Open a landlord negotiation, agree rent, and bind the lease with `settle_negotiated_lease`.
5. Check the lease deadline, give notice, and confirm renewal/termination follows the notice rules.
6. Let a session expire and confirm a stale quote cannot set a price; reopen a fresh session.
7. Open Guided Farm and confirm no negotiation or lease action exists.

## Core dependencies (out of scope)
- F108-01 (Medium, still open): `negotiationRelationshipFactor` is computed once at session open; conceded rounds never update persisted `relationshipScore`/`factor`.
- Opening-scenario selection is absent from `createRun`/`CreateSessionRequest`; the UI also omits seed, stance and observability.
- Negotiation reservation, redaction and lease settlement live in `src/farmbench/engine/negotiation.ts`, `lease-engine.ts` and `market-system.ts`; this report does not re-audit them.
