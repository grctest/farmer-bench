# Negotiated sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/44-negotiated-sale-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. The negotiation session tools exist and the public projection already hides reservation prices, but there is no buyer card, negotiation room, range indicator or deal summary, so bargaining is a sequence of generic forms with no live counter view.

## What the prompt asks for

- A one-on-one bargaining conversation with a buyer who has a hidden limit.
- Offers and counters read as information; concessions visibly shrink over rounds.
- A hard price band: the player may propose, but only an engine-accepted price closes.
- Walking away as a real option that preserves the relationship.
- Preparation that matters: lot quality, buyer standing and market context.
- A range indicator that never reveals the exact reservation.
- Payment terms (cash or receivable) shown before confirming.
- A settlement ticket reconciling to the deal summary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buyer card with standing and preferences | no | no | no | `sales.buyerStanding` exists in the engine observation but nothing renders it |
| Open a negotiation | partial | partial | no | `open_negotiation` specialist form in `tool-index-dialog.tsx` |
| Submit an offer and read the counter | partial | partial | no | `make_negotiation_offer` form; counters only via a separate `get_negotiation_status` read |
| Range indicator and round history | no | no | no | No projection or component |
| Deal summary with payment terms | no | no | no | `settle_negotiated_sale` is a generic form; no agreed-price gate is shown |
| Walk away and keep the buyer | no | partial | no | Session status can be read, but no walk-away verb or standing feedback |
| Settlement ticket | no | no | no | `TurnResultView.results` (`protocol.ts:681`) has name/code/message only |

## Gaps

- No negotiation room; offers and counters are separate tool calls whose history is only visible as inbox text from `get_negotiation_status`.
- `open_negotiation`, `make_negotiation_offer` and `settle_negotiated_sale` are specialist entries (`action-catalog.ts:624`) with schema-derived fields; optional fields such as a note or rationale never render.
- Buyer ids and session ids are free text unless a matching record exists in `records-dialog.tsx`.
- The buyer's standing, preferred goods and past deals are available in the engine but absent from the UI.
- There is no range band, no concession hint and no cost reference, so a lowball looks the same as a fair offer.
- The confirm path can submit settlement without an agreed price; the engine rejects it, but the button is never disabled.
- A walk-away has no dedicated control and no visible relationship effect.

## Proposed UX

- **Guided Farm, Market board > Private buyer.** A buyer card with name, standing stars, preferred goods, last deal and a `Start negotiation` action. Empty state points to the elevator or direct channels.
- **Negotiation room.** Two columns: buyer counters on the left, your offers on the right, with a round counter and a price axis. Each message is a row with price, unit, direction and a concession tag (`moved a lot`, `barely moving`).
- **Range indicator.** A broad `typical range for this lot` band with a marker for your last offer; the exact reservation is never drawn or sent.
- **Offer composer.** Price per unit, an optional rationale prompt (quality, quantity, timing) and a `Propose` button. Out-of-band offers show a nearby valid range and do not lose the session.
- **Deal summary.** Agreed price, quantity, delivery day, payment terms and a `Confirm sale` button disabled until both sides agree. A `Walk away` secondary keeps the buyer available.
- **Settlement ticket.** Agreed price, quantity, net, payment method and a buyer link, compared with the market reference.

Primary flow: buyer card -> open -> offer -> counter -> adjust or hold -> accept -> deal summary -> confirm -> ticket.

## Data and server needs

- Add a typed `negotiations` field to `TurnContext` using the existing public projection (`publicNegotiationSessions` in `src/farmbench/tools/registry/advanced-systems-negotiation.ts`): id, counterparty, subject, status, rounds, relationship score, offers and agreed price. Reservation-price fields must stay omitted.
- Render `sales.buyerStanding` for the buyer card and `sales.marketing.adviceSignal` for market context.
- Add a range projection derived by the engine (a broad band, not the reservation); if the engine cannot derive one without leaking, that is core work.
- Extend `TurnResultView` with a receipt (agreed price, quantity, terms, net) or persist the ticket in the inbox.
- Return `get_negotiation_status` as structured data instead of prose.

## Accessibility

- Keyboard path through the buyer card, offer field, counter list, accept and settle.
- The price axis has a text alternative: every round listed with price and direction.
- Numbers show units and tabular figures; the range is described in words as well as drawn.
- The conversation is a semantic ordered list that screen readers can follow.
- Reduced motion makes counters appear instantly.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A sale can be negotiated from opening offer to settlement without JSON.
- [ ] The exact reservation is never shown, but a plausible range and counter behavior are.
- [ ] The player cannot type an agreed price; settlement pays only the engine-derived price.
- [ ] An out-of-band offer is rejected with a nearby range and no session loss.
- [ ] Concessions visibly shrink over rounds.
- [ ] Payment terms are shown before confirming, and a walk-away leaves the buyer available.

## Core dependencies (out of scope)

- Reservation prices, concession schedules and the hard price band are engine-derived; the UI never receives the exact reservation.
- Buyer standing and reputation effects come from the reputation system.
- Market reference prices come from the market engine.
- Receivable risk and buyer default depend on the contract and reputation models.
