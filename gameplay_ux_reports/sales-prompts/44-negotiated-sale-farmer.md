# Negotiated sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/44-negotiated-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the negotiation engine and the Contract book's Negotiation tab already hide the reservation, publish an accepted band around the engine mark, warn on out-of-band offers, show counters, allow a walk-away and settle an accepted sale, but there is no buyer-interest card or guided open flow, no accept- or hold-firm verb, no deal summary with delivery day and payment terms, and the settlement is a generic tool receipt without a market reference.

## What the prompt asks for

- A private-buyer card in the Market board and an offer card in the inbox when a buyer is interested.
- A negotiation room with your offers and the buyer's counters, a round counter and a price axis.
- A typical-range band that is never the buyer's exact reservation.
- A bounded offer field with the unit chip and the effective total, defaulted inside the range.
- Counters with shrinking-concession hints, plus accept, hold firm and walk away.
- A deal summary that updates live: price, quantity, total, delivery day and payment terms.
- Settlement onto a ticket with the agreed price, net, payment method, buyer link and market reference.
- A walk-away that preserves the buyer for a future lot.
- A guided first buyer: three rounds, visible band, guided accept.
- An AI transcript view of the model's offers, counters and final price.
- Keyboard, 360 px, axe-clean and screen-reader-ordered conversation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buyer-interest card and inbox offer | partial | partial | no | Buyer board and `BuyerCard` exist in the Market desk (`market-depth.tsx:287-315`, `buyer-card.tsx:118-164`); no inbox offer card and no "open a negotiation with this buyer" verb |
| Negotiation room with transcript | yes | partial | partial | `ContractBook` Negotiation tab (`contract-book.tsx:660-693`) renders session cards and an ordered transcript (`:574-598`); it sits three layers deep in Market, and the AI side is only a decision-trace domain (`decision-trace.ts:76-90`) |
| Typical range, never the reservation | yes | partial | partial | `BandBar` draws the published accepted band around the mark (`contract-book.tsx:304-369`) and says it is "not the counterparty minimum" (`:360-366`); the reservation is redacted (`advanced-systems-negotiation.ts:12-51`) |
| Hidden reservation explained | yes | partial | partial | A standing note says hidden fields exist by design (`contract-book.tsx:677-681`) and the glossary defines it (`glossary.ts:843`) |
| Bounded offer field with unit and total | partial | partial | no | Number field with `min=0`, `step=0.01` and a multiplier caption (`contract-book.tsx:462-479`); no unit chip, no effective total, no engine ceiling |
| Out-of-band offer warning and nearest value | yes | partial | no | Below/above band warnings and `Use nearest valid amount` (`:480-499`); the band comes from `negotiation-plan.ts:12-26` |
| Counter response and position note | yes | yes | partial | Response bubble names the counter and whether it sits inside the band (`negotiation-plan.ts:73-134`, `contract-book.tsx:371-388`) |
| Shrinking-concession hint | no | no | no | Concessions are computed per round in the engine (`negotiation.ts:283-303`) but no delta or hint is shown |
| Accept / hold firm | no | no | no | No accept verb: the player must offer at or past the hidden reservation to be accepted (`negotiation.ts:449-462`); no hold-firm action exists |
| Walk away preserves the buyer | yes | partial | partial | `withdraw_negotiation` keeps the session and relationship score and can reopen (`advanced-systems.ts:795-862`, `negotiation.ts:601-606`) |
| Deal summary with delivery and payment terms | no | no | no | Only an `Agreed price` line (`contract-book.tsx:601-611`); settlement posts cash and has no terms or delivery inputs (`advanced-systems.ts:740-790`) |
| Settlement ticket in the dialog | partial | partial | partial | `settle_negotiated_sale` returns price, quantity and `revenueCents` (`:777-789`); the generic receipt shows at most four cents rows (`action-dialog.tsx:905-910`) and `revenueCents` is not a net key (`settlement-preview.ts:37-44`) |
| Market reference beside the agreed price | partial | partial | no | The mark and band are visible in the session card before settling (`contract-book.tsx:304-369`); the ticket does not repeat them |
| Guided first buyer / tutorial | no | no | no | Objectives cover a generic `sell` only (`tutorial.ts:124-130`); no negotiation objective |
| AI transcript view | no | no | partial | `DecisionTracePanel` groups tool decisions by round and domain (`decision-trace-panel.tsx:163-230`); no negotiation-specific view |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No buyer-interest entry. A student has to find the Negotiation tab in Market > Contract book, then open a generic `open_negotiation` form with `counterpartyKind` and `subjectKind` inputs (`action-fields.ts:446-449`); nothing on `BuyerCard` starts one (`buyer-card.tsx:118-164`).
- No accept or hold verb. `Accept` is missing from the room, and the only way to close is to make an offer past the hidden reservation (`negotiation.ts:449-462`); the composer has `Make offer` and the card adds `Walk away`, `Settle sale` and `Reopen` (`contract-book.tsx:500-514`, `:615-655`).
- No concession read. `counterQuoteForRound` converges toward the reservation (`negotiation.ts:283-303`), but the UI shows only the latest counter, not how much the buyer moved.
- No deal summary. Price, quantity, total, delivery day and payment terms are never collected in one block before settlement; `settle_negotiated_sale` posts cash immediately (`advanced-systems.ts:740-790`).
- The settlement ticket is generic. `revenueCents` does not match the net keys (`settlement-preview.ts:37-44`), so `SettlementTicket` does not render; only the receipt's four-row money list survives (`action-dialog.tsx:905-910`).
- No market reference on the ticket, even though the mark is computed at settlement for the band check (`advanced-systems.ts:696-700`).
- The dry run spoils the answer: the reservation is persisted per session (`negotiation.ts:332-340`) and dry run executes the offer handler (`dry-run.ts:25-50`), so Review reveals ACCEPTED/COUNTERED/REFUSED before commit.
- Buyer cards show the raw counterparty id (`buyer-card.tsx:135`) and list two unavailable facts (`:104-116`), which reads as an internal ledger rather than a person.

## Proposed UX

- **Buyer interest card** in the inbox and in a `Private treaty` section of the Market desk: name, standing star row, what they buy, their last deal, and one primary `Talk price` verb; the card opens the room with the lot and buyer prefilled.
- **Negotiation room** as a full-height sheet, not a tab three levels down: header with buyer, lot and round `2/4`; a two-column transcript (buyer left, you right) with a price axis behind it; one sticky footer.
- **Range band**: the accepted band around the mark drawn on the axis, labelled `Typical range for this lot`, with the sentence `The buyer's walk-away price is not shared` - never a marker for the reservation.
- **Composer**: bounded currency field with the unit chip (`$ / bu`), the effective total (`3,200 bu = $10,240`) beside it, a `Match counter` shortcut and `Hold at my last offer`; the band warning and nearest-valid button stay.
- **Counter row**: each counter shows the delta from the last counter (`+$0.12`, `+$0.04`) and a plain hint (`The buyer moved less this round`), so shrinking concessions are legible without exposing the reservation.
- **Deal summary** before settlement: agreed price, quantity, total, delivery day (from the days the buyer accepts) and payment terms (`Cash` or `Receivable day N`), with `Settle` disabled until the session is accepted.
- **Settlement ticket** inside the same dialog: agreed price, quantity, net, payment method, buyer link and `Market reference $X` beside the agreed price, then `Negotiate another` and `Done`.
- **Guided first buyer**: one buyer, three rounds, the band visible, and a guided `Accept $X` when the counter is inside the band.
- Primary flow: interest card -> room -> offer -> counter with hint -> accept or hold -> deal summary -> settle -> ticket.

## Data and server needs

- The session view already publishes `markCents`, `bandMinCents`, `bandMaxCents`, the round cap, offers and `agreedPriceCents` (`observation.ts:684-761`); add the buyer display name, lot product name, quantity and unit, and a cost reference for the seller.
- Add a `hold` outcome or treat a repeated offer as a hold round in `make_negotiation_offer` (`advanced-systems.ts:505-589`); the engine currently only accepts, counters or refuses (`negotiation.ts:393-510`).
- Extend `settle_negotiated_sale` with `deliveryDay` and terms, or explicitly declare cash-only in the UI; today it calls `sellSpotLot` with `cash` (`advanced-systems.ts:740-758`).
- Publish `marketReferenceCents` on the settlement result (the mark is already read at `:696-700`).
- Keep the reservation redacted everywhere (`advanced-systems-negotiation.ts:12-51`); no UI change may widen that projection.
- Mark offer/withdraw as non-previewable (`acceptsDryRun: false`) or redact the session status from the dry-run payload, so Review does not reveal the buyer's answer.

## Accessibility

- Keyboard path: buyer card -> room -> offer field -> Match counter -> Make offer -> Accept / Hold / Walk away -> Settle; Escape closes with a discard guard and returns focus to the buyer card.
- The transcript is a semantic ordered list; each entry names the speaker and the round, and the band has a text alternative (`Accepted range $X to $Y around a mark of $Z`).
- At 360 px the two-column conversation becomes a single ordered transcript, the axis falls back to its table, and the offer field keeps a 44 px target with no horizontal overflow.
- Money uses tabular figures and always shows the unit; the agreed price is never a bare number.
- Reduced motion removes the counter slide-in; the new row appears instantly.

## Player mental model and learnability

- **Prerequisites:** the student has a lot, can read a buyer card, and understands a counter-offer.
- **Likely misconception:** the buyer has a visible price you can type in. The reservation is hidden, so the player proposes and reads the responses.
- **First success:** open a session, offer inside the band, read a counter, and settle at a price the buyer accepted.
- **Teaching order:** open a negotiation -> band -> offer and counter -> shrinking concessions -> accept or hold -> settlement with terms.
- **Safe practice:** the first buyer allows three rounds with a visible band and a guided accept; a walk-away preserves the relationship.

## Usability risks

- **Offering far outside the band** - prevention: the band, the warning and a nearest-valid button (`contract-book.tsx:480-499`); recovery: the rejection keeps the session open.
- **Typing an agreed price** - prevention: `Settle` appears only on an accepted session and posts the agreed price (`advanced-systems.ts:621-629`, `:740-745`); recovery: a caller price is echoed as ignored (`:784-786`).
- **Missing the payment terms** - prevention: the deal summary states cash or receivable with its day before Settle; recovery: the ticket repeats it with the buyer link.
- **Reading a lowball counter as final** - prevention: the delta hint and the band position; recovery: hold, counter or walk away with the standing effect shown.
- **Trust risk - Review reveals the answer** - prevention: no dry-run preview for offers; recovery: the committed response is the first answer.
- **The `Settle` button looking broken** - prevention: pair it with `waiting for the buyer to accept`; recovery: accepting a counter enables it in place.

## Emotional experience and pacing

- **Before:** a personal, slightly competitive curiosity about this buyer.
- **During:** conversational tension - each round is information, and the shrinking delta is the tell.
- **After:** pride in a good close; a calm walk-away when the price is wrong.
- **Peak and ending:** the agreed-price lock is the peak; the ticket comparing it to the market reference is the ending. Remove intimidation: the reservation is never shown, so nobody can feel cheated by a hidden number.

## Juice and feedback moments

- **Counter arrives** (level 2): the buyer's row slides onto the axis beside your offer; reduced motion: instant row; sound: none.
- **Concession shrinks** (level 1): the delta chip is smaller than last round with a one-line hint; reduced motion: table row; sound: none.
- **Deal locked** (level 3, milestone): the price locks and the summary confirms; reduced motion: summary only; sound: a handshake, opt-in.
- **Walk away** (level 1): the session closes with `This buyer remains available for a future lot`; reduced motion: same; sound: none.

## Open questions

- Do students read shrinking concessions as a signal without a hint?
- Is the hidden reservation satisfying or frustrating on the first session?
- Should payment terms be a mid-game reveal or visible from the start?

## Acceptance criteria

- [ ] A student can negotiate a sale from opening offer to settlement without JSON or a tool name.
- [ ] The buyer's exact reservation is never shown, but a plausible range and clear counter behaviour are.
- [ ] The player cannot type an agreed price; settlement pays only the engine-derived agreed price.
- [ ] An out-of-band offer is rejected with a nearby valid range and no session loss.
- [ ] Concessions visibly shrink over rounds so the player can read the buyer's resolve.
- [ ] Payment terms (cash versus receivable) are shown before the deal is confirmed.
- [ ] A walk-away ends the session cleanly and leaves the buyer available later.
- [ ] The settlement ticket reconciles to the deal summary.
- [ ] The offer field is bounded, unit-labelled and defaulted inside the range, and shows the effective total beside the per-unit price.
- [ ] The deal summary shows price, quantity, total, delivery day and payment terms before Settle is enabled.
- [ ] A test names the no-typed-price rule: settlement posts only the engine-derived agreed price.

## Core dependencies (out of scope)

- Reservation prices, concession schedules and the hard price band are engine-derived; the UI never receives the exact reservation (`negotiation.ts:207-303`).
- Buyer standing and reputation effects come from the reputation system.
- Market reference prices come from the market engine.
- Receivable risk and buyer default depend on the contract and reputation models.
