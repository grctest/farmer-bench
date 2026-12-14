# Negotiated sale and lease marketing - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/108-negotiated-sale-and-lease-marketer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the negotiation engine, hidden-reservation redaction and sale/lease settlement tools all exist, buyer standing and lease records are shown, but the dashboard has no negotiation table, round timeline, range bar, counterquote surface, relationship chip, expiry meter, sale receipt or signed-lease card.

## What the prompt asks for

- A Negotiation table with buyer and landlord tabs, each session with its own terms and clock.
- A round timeline (your offer, their counter, the gap) and a range bar that never reveals the reservation.
- Counterquote bubbles with the number, a tone ("firm", "open to a term", "final") and one line of reasoning.
- A relationship chip ("Neutral", "Warm", "Trusted") that says when the factor is fixed for the session.
- An expiry meter in rounds and a real clock; at zero the table closes with the reason.
- An offer dialog showing what you are asking, what you would receive or pay, fees and notice obligations.
- A sale receipt (lot, quantity, grade, agreed price, fees, net, buyer) and a lease card (parcel, term, rent, start/end, notice dates, landlord, unique lease id).
- Walk-away available at every round with its consequence shown; expired sessions cannot settle or set a rent.
- Every refusal in the journal with a plain-language code and the next valid action.
- Accessibility: the timeline as a text list, tone as words not shades, units and full dates, expiry as text, reduced-motion counter pop, and 8th-grade explanations of reservation price, counterquote and notice.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Negotiation table with buyer/landlord tabs, timeline, range bar, chip, expiry meter, footer | no | no | no | No component; the only mapped verb is "Settle a negotiation" (`action-catalog.ts:805-811`); standing appears in `counterparty-panel.tsx:135-191` |
| Open a buyer session (lot, buyer) | partial | yes | no | `open_negotiation` (`advanced-systems.ts:358-494`) is specialist-only; the guided sale is posted channels, not negotiation (`grain-sale-wizard.tsx:11,35-53`) |
| Open a landlord session (parcel, term) | partial | partial | no | `negotiate_lease` (`community.ts:1663`), `request_rent_renegotiation` (`land-auctions.ts:683`); the lease wizard only renews an existing lease (`lease-renewal-wizard.tsx:44-72`) |
| Make an offer | partial | yes | no | `make_negotiation_offer` (`advanced-systems.ts:497-581`) via the generic specialist form |
| Accept a counter / walk away | partial | partial | no | Settlement requires an accepted session (`advanced-systems.ts:583-...`); no walk-away tool is exposed even though the session status type includes `withdrawn` (`advanced-systems-state.ts:76`) |
| Relationship factor, fixed for the session | partial | partial | no | Standing and band only in the counterparty panel (`counterparty-plan.ts:201-213`, `counterparty-panel.tsx:139-191`); the factor exists in `negotiation.ts:162-178` but no "fixed for this session" label |
| Lease card: term, rent, notices, id, next payment | partial | partial | no | Lease files in `land-desk.tsx:179-193,447-457`; `get_lease_status` returns structure, rent, installments, notice days and next due (`leases.ts:1912-1978`), specialist-only |
| Expired session cannot set a price or rent | partial | partial | no | Engine expiry check (`negotiation.ts:345-360`); `reopen_negotiation` refuses settled sessions (`leases.ts:700-780`); no UI state |
| Sale receipt / lease binding | partial | partial | no | Sale estimate only (`sale-estimate.ts:12-44`); settlement ticket in the action dialog (`action-dialog.tsx:264-300`); `settle_negotiated_sale` (`advanced-systems.ts:583`) and `settle_negotiated_lease` (`leases.ts:550-690`) |
| Empty state | no | no | no | No negotiation surface exists |
| Warnings: expiring, low offer, relationship, notice due | partial | partial | no | No negotiation warnings in `hints.ts` or `suggestions.ts`; lease warnings in `lease-plan.ts:121-...` |
| Accessibility of the table | no | no | no | No table exists; range bar text alternative would be new |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- No negotiation surface anywhere in the dashboard. Sessions live in engine state and are only readable through `get_negotiation_status` (`advanced-systems.ts:166-191`), a specialist tool; `DeskViews` (`protocol.ts:931-962`) has no negotiation slice.
- `action-catalog.ts` maps only `settle_negotiated_sale` (`:805-811`). `open_negotiation`, `make_negotiation_offer`, `reopen_negotiation`, `negotiate_lease`, `settle_negotiated_lease` and `get_lease_status` are all unmapped specialist rows (`action-catalog.ts:1250-1264`).
- No walk-away verb is exposed anywhere, even though `withdrawn` is a legal session status (`advanced-systems-state.ts:76`) and the prompt asks for walk-away at every round.
- No round timeline, range bar, counterquote bubble, tone, relationship chip, expiry meter or "fixed for this session" label. The buyer-standing table (`market-depth.tsx:252-335`) shows band, score and multiplier but nothing session-specific.
- The Guided sale wizard is a posted-channel flow (`grain-sale-wizard.tsx:35-53`) with a counterparty badge list (`:151-168`); it never opens a negotiation.
- The lease wizard is renewal-only: it picks an existing lease, a term and opens a generic lease action (`lease-renewal-wizard.tsx:44-72,91-117`). There is no landlord table, no counterquote and no rent range.
- The lease card is a list row plus raw fields (`land-desk.tsx:447-457`); notices and the unique lease id come only from `get_lease_status` details, not a card.
- No expiry meter or stale-quote lock; the engine check (`negotiation.ts:345-360`) is invisible until settlement fails.
- `glossary.ts` has crop share and easement but not reservation price, counterquote or notice; `hints.ts` and `suggestions.ts` have no negotiation branch.

## Proposed UX

- **Negotiation table** (Market desk tab or its own Office desk): two tabs, Buyer and Landlord, each listing open sessions with who is at the table, the last number, rounds left and the expiry clock.
- **Round timeline:** a vertical text list - your offer, their counter, the gap - with each row dated. The range bar is decorative: it shows your last number and theirs, never the reservation.
- **Counterquote bubble:** the number, a tone word ("firm", "open to a term", "final") and one line of reasoning. It is labelled "indicative, subject to acceptance".
- **Relationship chip:** "Neutral", "Warm" or "Trusted" plus "fixed for this session" when the factor will not update mid-table.
- **Expiry meter:** "2 rounds or 4 days left", with the table closing at zero and a reason.
- **Offer footer:** an offer field with the net you would receive or pay, fees and, for a lease, the notice obligations; Accept, Offer and Walk away buttons. Walk away closes the table and records the relationship consequence.
- **Sale receipt:** lot, quantity, grade, agreed price, fees, net and buyer. **Lease card:** parcel, term, rent, start and end, notice dates, landlord and unique lease id.
- **Stale session card:** "This session has expired. Start a fresh one." with one button that opens a new table.

Primary flow: Market -> Negotiation -> Buyer tab -> open a session on a lot -> read the counter -> offer or accept -> confirm the net -> receipt -> Landlord tab -> negotiate a rent -> sign -> lease card with notices.

## Data and server needs

- A typed `NegotiationDeskView` in `protocol.ts`: `sessions[] {sessionId, subjectKind, subjectId, counterpartyId, counterpartyKind, status, round, maxRounds, expiresDay, relationshipBand, relationshipFactor, factorFixed, offers[] {round, by, priceCents, quantity?, unit?, tone?, reason?, day}}`.
- Sale receipt fields: `lotId`, `quantity`, `unit`, `grade`, `agreedPriceCents`, `feesCents`, `netCents`, `buyerId`, `postedOnce`.
- Lease terms: `leaseId`, `parcelId`, `termYears`, `rentCentsPerAcre`, `startDay`, `endDay`, `noticeDay`, `nextPaymentCents`, `landlordId`.
- Public data only: reuse `publicNegotiationSessions` (`advanced-systems-negotiation.ts`) so the reservation never crosses the wire; keep the redaction test.
- Map `open_negotiation`, `make_negotiation_offer`, `reopen_negotiation`, `negotiate_lease`, `settle_negotiated_lease` and `get_lease_status` into `action-catalog.ts` with guided inputs and previews; add a walk-away tool if the engine wants the `withdrawn` status to be reachable.
- `PreviewResult.details` for offer and accept: the number, the net after fees, notice obligations and the session state after the round.
- Keep redaction: counterparty ids and agreed prices survive; hidden reservations and seeds do not.

## Accessibility

- The round timeline is a text list with numbers; the range bar is decorative and has a text alternative.
- No color-only tone: "firm", "open" and "final" are words, not shades.
- Money and rent always carry a unit and tabular figures; dates are written in full.
- The expiry meter reads as text ("2 rounds or 4 days left").
- Reduced motion removes the counter-bubble pop; the number appears immediately.
- 8th-grade copy; reservation price, counterquote and notice explained on first use and added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** the student knows a sale has a price and a buyer, and a lease has rent and a term.
- **Likely misconception:** the counterquote reveals the other side's minimum, or the highest posted bid is always the best outcome. The bounded counter and the receipt correct both.
- **First success:** closing one negotiated sale at a price the player chose to accept.
- **Teaching order:** posted sale -> buyer table -> first counter -> accept or walk -> landlord table -> lease renewal.
- **Safe practice:** practice mode with a patient buyer; an offer can be previewed and a session abandoned without cost before acceptance.

## Usability risks

- **The reservation is guessed from the counter** - prevention: the range bar never shows it and the bubble says "their number, not their limit"; recovery: the post-session recap explains what moved.
- **A stale quote is accepted into a lease** - prevention: expired sessions are locked and say so; recovery: a fresh session is one click.
- **The relationship is assumed to keep improving** - prevention: the chip says "fixed for this session" when it will not update; recovery: the next session can show a new factor.
- **Trust risk: the counterquote is read as a promise** - prevention: label it "indicative, subject to acceptance"; recovery: only the accepted receipt settles.

## Emotional experience and pacing

- **Before:** nerve and preparation.
- **During:** focused reading - every round is a small decision with a cost.
- **After:** satisfaction when the deal closes on the player's terms; resolve when they walk.
- **Peak and ending:** the peak is the accepted sale or signed lease; the ending is the season total of negotiated versus posted prices. Remove the feeling that negotiation is a slot machine - the reasoning line must make it feel earned.

## Juice and feedback moments

- **Counterquote arrives** (level 1): the bubble settles with the number and tone; reduced motion: static bubble; sound: none.
- **Deal accepted** (level 3, milestone): the receipt lines settle and the net counts to its final value; reduced motion: final receipt; sound: a single handshake thump, opt-in.
- **Lease signed** (level 2): the card fills with the term and notices, and the id locks; reduced motion: static card; sound: one pen stroke, opt-in.
- **Walk away** (level 1): the table closes with a short reason; reduced motion: static; sound: none.

## Open questions

- How many rounds make a negotiation feel real without becoming a chore?
- Should the player ever see a reservation band, and does that teach or spoil the lesson?
- Is a lease negotiation too abstract for the same student who just learned a sale ticket?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The hidden reservation is never displayed or inferable from a single counter.
- [ ] An expired session cannot settle a sale or set a lease rent.
- [ ] The relationship factor is labelled as fixed or live for the current session.
- [ ] An accepted sale posts one receipt, and a signed lease has notices and a unique id.
- [ ] Walking away is available at every round and its consequence is shown.
- [ ] Any number the engine does not publish shows "unavailable", never a guess.

## Core dependencies (out of scope)

- Reservation prices, counterquote bounds and the relationship factor are engine authority (`negotiation.ts`); the UI displays the public result and never the hidden reservation.
- Session creation, expiry and redaction are engine rules (`advanced-systems-negotiation.ts`, `negotiation.ts:345-360`); the UI shows the session state it is given.
- Crop sale settlement and lease binding are engine authority (`advanced-systems.ts:583`, `leases.ts:550`); the UI shows the receipt and the lease terms.
- NAV and obligations from a lease are engine and scoring authority; the UI displays the posted values.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - No negotiation surface anywhere in the dashboard. Sessions live in engine state and are only readable through `get_negotiation_status` (`advanced-systems.ts:166-191`), a specialist tool; `DeskViews` (`protocol.ts:931-962`) has no negotiation slice.
  - `action-catalog.ts` maps only `settle_negotiated_sale` (`:805-811`). `open_negotiation`, `make_negotiation_offer`, `reopen_negotiation`, `negotiate_lease`, `settle_negotiated_lease` and `get_lease_status` are all unmapped specialist rows (`action-catalog.ts:1250-1264`).
  - No walk-away verb is exposed anywhere, even though `withdrawn` is a legal session status (`advanced-systems-state.ts:76`) and the prompt asks for walk-away at every round.
  - No round timeline, range bar, counterquote bubble, tone, relationship chip, expiry meter or "fixed for this session" label. The buyer-standing table (`market-depth.tsx:252-335`) shows band, score and multiplier but nothing session-specific.
  - The Guided sale wizard is a posted-channel flow (`grain-sale-wizard.tsx:35-53`) with a counterparty badge list (`:151-168`); it never opens a negotiation.
  - The lease wizard is renewal-only: it picks an existing lease, a term and opens a generic lease action (`lease-renewal-wizard.tsx:44-72,91-117`). There is no landlord table, no counterquote and no rent range.
  - The lease card is a list row plus raw fields (`land-desk.tsx:447-457`); notices and the unique lease id come only from `get_lease_status` details, not a card.
  - No expiry meter or stale-quote lock; the engine check (`negotiation.ts:345-360`) is invisible until settlement fails.
  - `glossary.ts` has crop share and easement but not reservation price, counterquote or notice; `hints.ts` and `suggestions.ts` have no negotiation branch.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
