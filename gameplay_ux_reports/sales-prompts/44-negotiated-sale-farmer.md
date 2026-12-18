# Negotiated sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/44-negotiated-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the negotiation engine and the Contract book's Negotiation tab already hide the reservation, publish an accepted band around the engine mark, warn on out-of-band offers, show counters, allow a walk-away and settle an accepted sale. But there is no buyer-interest card or guided open flow, no accept or hold-firm verb, no deal summary with delivery day and payment terms, the settlement is a generic receipt with no market reference, and the review no longer spoils the answer because negotiation tools are excluded from dry run.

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
| Buyer-interest card and inbox offer | partial | partial | no | A buyer board and `BuyerCard` exist (`src/_astro/src/components/game/market-depth.tsx:523-580`, `buyer-card.tsx:119-165`), but the card lives on the Neighbours desk (`neighbours-desk.tsx:730`), has no "start a negotiation" verb, and there is no inbox offer card |
| Negotiation room with transcript | yes | partial | partial | `ContractBook`'s Negotiation tab renders session cards and an ordered transcript (`src/_astro/src/components/game/contract-book.tsx:627-773`, `:804-848`); it sits three layers deep in Market (`market-desk.tsx:1309`) and the AI side is only a grouped decision trace (`src/_astro/src/game/decision-trace.ts:94-103`) |
| Typical range, never the reservation | yes | partial | partial | `BandBar` draws the published band around the mark (`contract-book.tsx:406-470`) and says it is "not the counterparty minimum" (`:462-468`); the reservation is never projected (`src/_elysia/app/src/sessions/observation.ts:769-852`) |
| Hidden reservation explained | yes | partial | partial | The tab carries a standing note (`contract-book.tsx:826-830`), the card says "The reservation price is not shared." (`:724-727`), and the glossary defines it (`glossary.ts:843`) |
| Bounded offer field with unit and total | partial | partial | no | Number field with `min=0`, `step=0.01` and a mark multiplier (`contract-book.tsx:566-580`); no unit chip, no effective total and no engine ceiling |
| Out-of-band offer warning and nearest value | yes | partial | no | Below/above warnings and `Use nearest valid amount` (`contract-book.tsx:582-601`) |
| Counter response and position note | yes | yes | partial | The response bubble names the counter and its band position (`src/_astro/src/game/negotiation-plan.ts:73-139`, `contract-book.tsx:473-490`) |
| Shrinking-concession hint | no | no | no | Concessions converge in the engine (`src/farmbench/engine/negotiation.ts:295-340`) but the UI shows no delta or hint; the probe ledger only flags band breaches (`negotiation-plan.ts:159-196`) |
| Accept / hold firm | no | no | no | No accept verb: the session is accepted only when the farmer's own offer crosses the hidden acceptance price (`negotiation.ts:518-539`); no hold-firm action exists (`contract-book.tsx:731-770`) |
| Walk away preserves the buyer | yes | partial | partial | `withdraw_negotiation` keeps the relationship score and the session can reopen (`src/farmbench/tools/registry/advanced-systems.ts:835-908`, `contract-book.tsx:759-769`) |
| Deal summary with delivery and payment terms | no | no | no | Only an `Agreed price` line (`contract-book.tsx:717-727`); settlement posts cash immediately with no terms or delivery inputs (`advanced-systems.ts:780-798`) |
| Settlement ticket in the dialog | partial | partial | partial | `settle_negotiated_sale` returns `priceCents` and `revenueCents` (`advanced-systems.ts:817-829`); `revenueCents` is not a net key, so `SettlementTicket` does not render (`src/_astro/src/game/settlement-preview.ts:63-66`, `:179-194`), leaving only the receipt/line-item table (`action-dialog.tsx:1006`, `:1136-1181`) |
| Market reference beside the agreed price | partial | partial | no | The mark and band are visible in the session card before settling (`contract-book.tsx:406-470`); the settlement ticket does not repeat them |
| No-dry-run guard for offers | yes | yes | yes | The negotiation domain is not in `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts:235-247`), and the dialog hides Review when `acceptsDryRun` is false (`action-dialog.tsx:424-428`, `:485`, `:518`) |
| Guided first buyer / tutorial | no | no | no | Objectives cover a generic `sell` only (`src/_astro/src/game/tutorial.ts:127-131`, no negotiation objective); no guided negotiation flow exists |
| AI transcript view | no | no | partial | `DecisionTracePanel` groups tool decisions by round and domain (`decision-trace-panel.tsx:163-230`); there is no negotiation-specific view |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No buyer-interest entry. A student must find Negotiation in Market > Contract book, then open a generic `open_negotiation` form asking for `counterpartyKind`, `subjectKind`, a free-text `counterpartyId` and a `profileId` (`src/_astro/src/game/action-fields.ts:1000-1020`, `:458-461`). No buyer card starts one - and the buyer cards live on the Neighbours desk (`neighbours-desk.tsx:730`), while the negotiation tab's empty state tells the player to "Start one from a buyer or supplier card" (`contract-book.tsx:817-822`), a control that does not exist.
- No accept or hold verb. `Accept` is missing from the room, and the only way to close is to make an offer past the hidden acceptance price (`negotiation.ts:518-539`); the buttons offered are `Walk away`, `Settle sale` and `Reopen` (`contract-book.tsx:731-770`).
- No concession read. `counterQuoteForRound` converges toward the reservation (`negotiation.ts:329-340`), but the UI shows only the latest counter, not how much the buyer moved.
- No deal summary. Price, quantity, total, delivery day and payment terms are never collected in one block before settlement; `settle_negotiated_sale` posts cash immediately (`advanced-systems.ts:780-798`).
- The settlement ticket is generic. `revenueCents` does not match the net keys (`settlement-preview.ts:63-66`), so `SettlementTicket` does not render; only the receipt's line-item table survives (`action-dialog.tsx:1006`, `:1161-1180`).
- No market reference on the ticket, even though the mark is read at settlement for the band check (`advanced-systems.ts:736-765`).
- `Settle sale` can lead to a failure. It is enabled on `status === 'accepted'` alone (`contract-book.tsx:638-644`), but settlement re-checks the agreed price against the published band and refuses (then forces `reopen`) when the hidden acceptance landed outside it (`advanced-systems.ts:740-765`). The probe ledger already documents that counters can sit outside the band (`negotiation-plan.ts:159-196`).
- Raw ids on the room: session id, counterparty id and subject id are printed in mono (`contract-book.tsx:651-682`), and the buyer card prints the counterparty id (`buyer-card.tsx:135-137`).
- The offer field has no unit chip and no effective total (`contract-book.tsx:566-580`), and `open_negotiation`'s `counterpartyId`/`profileId` are free-text fields (`action-fields.ts:1017-1019`).
- The settlement outcome is cash-only in the engine (`advanced-systems.ts:790`), so any UI copy promising a receivable would be false today.

## Proposed UX

- **Buyer interest card** in the inbox and in a `Private treaty` section of the Market desk: name, standing star row, what they buy, their last deal, and one primary `Talk price` verb; the card opens the room with the lot and buyer prefilled.
- **Negotiation room** as a full-height sheet, not a tab three levels down: header with buyer, lot and round `2/4`; a two-column transcript (buyer left, you right) with a price axis behind it; one sticky footer.
- **Range band**: the accepted band around the mark drawn on the axis, labelled `Typical range for this lot`, with the sentence `The buyer's walk-away price is not shared` - never a marker for the reservation.
- **Composer**: bounded currency field with the unit chip (`$ / bu`), the effective total (`3,200 bu = $10,240`) beside it, a `Match counter` shortcut and `Hold at my last offer`; the band warning and nearest-valid button stay.
- **Counter row**: each counter shows the delta from the last counter (`+$0.12`, `+$0.04`) and a plain hint (`The buyer moved less this round`), so shrinking concessions are legible without exposing the reservation.
- **Deal summary** before settlement: agreed price, quantity, total, delivery day (from the days the buyer accepts) and payment terms (`Cash` or `Receivable day N`), with `Settle` disabled until the session is accepted and the agreed price sits inside the band.
- **Settlement ticket** inside the same dialog: agreed price, quantity, net, payment method, buyer link and `Market reference $X` beside the agreed price, then `Negotiate another` and `Done`.
- **Guided first buyer**: one buyer, three rounds, the band visible, and a guided `Accept $X` when the counter is inside the band.
- Primary flow: interest card -> room -> offer -> counter with hint -> accept or hold -> deal summary -> settle -> ticket.

## Data and server needs

- The session view already publishes `markCents`, `bandMinCents`, `bandMaxCents`, the round cap, offers and `agreedPriceCents` (`observation.ts:775-852`); add the buyer display name, lot product name, quantity and unit, and a cost reference for the seller.
- Add a `hold` outcome or treat a repeated offer as a hold round in `make_negotiation_offer` (`advanced-systems.ts:523-604`); the engine currently only accepts, counters or refuses (`negotiation.ts:461-587`).
- Extend `settle_negotiated_sale` with `deliveryDay` and terms, or explicitly declare cash-only in the UI; today it calls `sellSpotLot` with `cash` (`advanced-systems.ts:780-798`).
- Publish `marketReferenceCents` on the settlement result (the mark is already read at `:736-739`).
- Return a `netCents` alias so the ticket renders (`settlement-preview.ts:63-66`).
- Keep the reservation redacted everywhere (`observation.ts:769-773`); no UI change may widen that projection.

## Accessibility

- Keyboard path: buyer card -> room -> offer field -> Match counter -> Make offer -> Accept / Hold / Walk away -> Settle; Escape closes with a discard guard and returns focus to the buyer card.
- The transcript is a semantic ordered list; each entry names the speaker and the round, and the band has a text alternative (`Accepted range $X to $Y around a mark of $Z`, already at `contract-book.tsx:427-429`).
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

- **Offering far outside the band** - prevention: the band, the warning and a nearest-valid button (`contract-book.tsx:582-601`); recovery: the rejection keeps the session open.
- **Typing an agreed price** - prevention: `Settle` appears only on an accepted session and posts the agreed price (`advanced-systems.ts:661-669`, `:780-785`); recovery: a caller price is echoed as ignored (`:766`, `:824-826`).
- **Missing the payment terms** - prevention: the deal summary states cash or receivable with its day before Settle; recovery: the ticket repeats it with the buyer link. Until terms exist, say `Cash at settlement`.
- **Reading a lowball counter as final** - prevention: the delta hint and the band position; recovery: hold, counter or walk away with the standing effect shown.
- **Trust risk - Settle fails after the room said accepted** - prevention: disable Settle when the agreed price is outside the band and explain why; recovery: `Reopen` stays offered and the failure names the band (`advanced-systems.ts:740-765`).
- **Trust risk - the range band read as the buyer's maximum** - prevention: label it `Typical range`, keep the reservation explicitly hidden (`contract-book.tsx:462-468`, `:724-727`); recovery: the hints explain each counter.
- **A dead-end empty state** - prevention: the `Talk price` verb on the buyer card the empty state mentions; recovery: a `Browse buyers` button in the empty state (`contract-book.tsx:817-822`).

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
- [ ] Payment terms (cash versus receivable) are shown before the deal is confirmed, or the UI states cash-only.
- [ ] A walk-away ends the session cleanly and leaves the buyer available later.
- [ ] The settlement ticket reconciles to the deal summary.
- [ ] No raw tool name, JSON or buyer id appears on the buyer card, negotiation room or ticket; the buyer is named and the lot is named by product and quantity.
- [ ] The offer field is bounded, unit-labelled and defaulted inside the range, and shows the effective total beside the per-unit price.
- [ ] The range is labelled "typical range", and no screen ever shows the buyer's exact reservation.
- [ ] The deal summary shows price, quantity, total, delivery day and payment terms before Settle is enabled.
- [ ] The settlement ends on an in-dialog ticket that reconciles to the agreed price and shows the market reference.
- [ ] A test names the no-typed-price rule: settlement posts only the engine-derived agreed price, never a player-entered value.

## Core dependencies (out of scope)

- Reservation prices, concession schedules and the hard price band are engine-derived (`negotiation.ts:205-340`); the UI never receives the exact reservation.
- Buyer standing and reputation effects come from the reputation system.
- Market reference prices come from the market engine.
- Receivable risk and buyer default depend on the contract and reputation models; the current settlement is cash-only (`advanced-systems.ts:790`).
