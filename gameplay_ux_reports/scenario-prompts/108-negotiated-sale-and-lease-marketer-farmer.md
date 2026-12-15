# Negotiated sale and lease - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/108-negotiated-sale-and-lease-marketer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a real negotiation room exists with rounds, offers, an engine-mark band, a probe ledger and a response bubble for both buyer and landlord sessions (`contract-book.tsx:360-693`, `lease-renewal-wizard.tsx:207-340`), and the hidden reservation is correctly withheld (`observation.ts:679-760`), but there is no accept-counter verb, no expiry meter, no relationship chip labelled fixed or live, no fee-and-net deal block before acceptance, and no in-dialog sale receipt or signed-lease card.

## What the prompt asks for

- Open both tables: a buyer session for the crop and a landlord session for the lease, each with its own terms and clock.
- Read counterquotes honestly: bounded responses that come from the other side's state and relationship, never a number the player typed in.
- Understand the relationship: see how standing shapes terms, and know when the factor is fixed for the session.
- Close once: an agreed sale settles one crop lot; an agreed rent binds one lease with notices and a unique id.
- Respect expiry: an expired session cannot renew a lease or set a price from a stale quote.
- Learn the walk-away: leaving a bad table is a skill, not a failure.
- Screen furniture: a Negotiation table with buyer and landlord tabs, a round timeline, a range bar that never reveals the reservation, a relationship chip, an expiry meter and an accept or walk-away footer; a signed-lease card and a sale receipt.
- Accessibility: the timeline as a text list, tone as words, units and full dates, an expiry meter as text, reduced motion and first-use explanations of reservation price, counterquote and notice.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Negotiation table with buyer and landlord tabs | partial | partial | partial | Contract book Negotiation tab (`contract-book.tsx:22`, `:660-693`) and the lease wizard's negotiation room (`lease-renewal-wizard.tsx:207-340`); two separate surfaces, no shared table with two tabs |
| Round timeline: your offer, their counter, the gap | partial | partial | no | Transcript list and response bubble (`contract-book.tsx:574-599`, `:371-388`); probe ledger expands the history (`:390-424`); no gap line and no graphical timeline |
| Range bar that never reveals the reservation | yes | yes | n/a | `BandBar` draws the mark, your offer and the accepted band, with "not the counterparty minimum" (`contract-book.tsx:338-369`); `negotiationBand` never reconstructs the reservation (`negotiation-plan.ts:12-26`) |
| Relationship chip: band plus fixed or live | partial | partial | no | Relationship score only, "{n}/100" (`contract-book.tsx:563-565`); `relationshipFactor` is typed on the wire (`protocol.ts:1318-1319`) but not shown, and nothing says whether it is fixed for the session |
| Expiry meter: rounds and clock | partial | partial | no | "round N/M" and "expires day X" (`contract-book.tsx:550-562`); no days-left meter and no text "2 rounds or 4 days left" |
| Accept a counter as a first-class verb | no | no | no | Only "Make offer" (`contract-book.tsx:500-508`) and "Settle sale" after acceptance (`:630-642`); the engine accepts on an offer (`src/farmbench/engine/negotiation.ts:392-510`), so the player must retype the counter |
| Walk away at every round | yes | yes | n/a | Walk away button while open (`contract-book.tsx:617-629`); reopening is offered after expiry, refusal or withdrawal (`:643-653`) |
| Deal block before acceptance: headline, fees, net, notices | partial | partial | no | Composer warns when outside the band and offers the nearest valid amount (`contract-book.tsx:447-499`); no fee or net readout and no lease notice list before Settle |
| In-dialog sale receipt or signed-lease card | partial | partial | no | Generic receipt after settlement (`action-dialog.tsx:883-981`); lease files show rent, term end and notice days (`land-desk.tsx:452-496`) but not the signed-lease card with the session link |
| Hidden reservation never shown or inferable | yes | yes | yes | Withheld by projection (`observation.ts:679-760`, `protocol.ts:1293-1347`); the probe ledger frames an out-of-band answer as a finding, not a recovered price (`negotiation-plan.ts:148-192`) |
| Expired session cannot settle | yes | yes | yes | `canOffer`/`canSettle` are status-derived (`contract-book.tsx:527-532`, `lease-plan.ts:208-210`); the engine re-checks the accepted offer (`src/farmbench/tools/registry/leases.ts:550-620`) |
| Stale quote cannot be accepted | partial | partial | no | The table locks offers when not open; no timestamp beside the counter field, so a just-changed counter is not visibly stale |
| Tone words: firm, open, final | no | no | no | Response bubble prints the kind only (`contract-book.tsx:380-385`); no tone vocabulary |
| Empty state that teaches | yes | n/a | n/a | "No open negotiations. Start one from a buyer or supplier card." (`contract-book.tsx:668-674`); the lease room has its own teaching line (`lease-renewal-wizard.tsx:212-216`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- Both tables exist, but in different places: the buyer table lives in the Contract book and the landlord table inside the Lease renewal wizard (`lease-renewal-wizard.tsx:207`), so the "two tabs, one table" mental model has no home.
- The offer field is an unbounded number (`contract-book.tsx:464-473`; the action form is `min: 0` at `action-fields.ts:784-793`) with band warnings after typing - not a stepper bounded by the published floor and ceiling.
- There is no accept-counter verb; accepting means retyping their number as your own offer, which teaches the wrong gesture.
- The relationship factor is published but invisible, and there is no "fixed for this session" state, so a player cannot know whether standing can still move the number.
- No expiry meter and no days-left text; the round and day are only a footer line.
- The counterquote has no tone word and no one-line reasoning beyond the band position.
- The footer does not show the deal before acceptance: no fees, net received, rent plus notices taken on, or what settles.
- Settlement ends in the generic receipt; there is no sale receipt kept in the negotiation, and no signed-lease card with notices and the lease id beside the session.
- The counter's round and timestamp are not beside the offer field, so a counter that changed a moment ago is not visibly stale.
- The offer composer is inline on the card but the settlement verbs open the full action dialog, so one negotiation spans two interaction shells.
- The empty state points at a "buyer or supplier card" that does not itself offer the open verb.
- The glossary defines reservation price (`glossary.ts:839-846`) but not counterquote, notice or booking the table.

## Proposed UX

- **Negotiation table (one screen):** Buyer and Landlord tabs, a vertical round timeline (your offer, their counter, the gap) as a text list first, and a range bar with your last number and theirs - never the reservation - with the caption "their number, not their limit".
- **Counterquote bubble:** the number, a tone word ("firm", "open to a term", "final") and one line of reasoning, never a hidden minimum.
- **Relationship chip:** "Neutral / Warm / Trusted" plus "fixed for this session" when the factor will not update mid-table.
- **Expiry meter:** rounds left and a real clock, reading "2 rounds or 4 days left", with the table closing reason at zero.
- **Footer:** an offer stepper bounded by the published band (or the last counter ± one step), an Accept-counter button, a Walk-away button, and a deal block - headline, fees, net received (or rent plus notices) - before acceptance.
- **Close-out:** the sale receipt (lot, quantity, grade, agreed price, fees, net, buyer) or the signed-lease card (parcel, term, rent, dates, notices, landlord, unique id) stays in the table with "Start another table".
- **Primary flow:** open a table -> first offer -> read the counter and tone -> accept, counter or walk -> deal block -> receipt or lease card.

## Data and server needs

- Surface `relationshipFactor` and whether it is fixed for the session on `NegotiationSessionView` (`protocol.ts:1305-1340`); the factor is already persisted.
- Publish the session's expiry as days remaining, or derive it from `expiresDay` and the session day in the view model as a labelled estimate.
- Add an accept-counter capability, or return the counter as a prefilled offer so the gesture is one click; today only `make_negotiation_offer` exists (`advanced-systems.ts:508-590`).
- Project the fee and net lines for the sale and the notice obligations for the lease into the session view so the footer can show the deal.
- Carry the counter's round and timestamp beside the latest offer so a stale counter can lock the offer field.
- Keep the reservation redacted; the probe-ledger wording must not turn an out-of-band answer into a price.

## Accessibility

- The round timeline is a text list with numbers; the range bar is decorative with a text alternative (`contract-book.tsx:338-369` already has `role="img"` and a label).
- No colour-only tone: firm, open and final are words, not shades.
- Money and rent always carry a unit and tabular figures; dates are written in full.
- The expiry meter reads as text.
- Reduced motion removes the counter bubble pop; the number appears immediately.
- 360 px: timeline, bubbles and footer stack in one column; Offer, Accept and Walk are 44 px targets and never icon-only.
- 8th-grade copy; reservation price, counterquote and notice are explained on first use.

## Player mental model and learnability

- **Prerequisites:** a sale has a price and a buyer; a lease has rent, a term and a landlord.
- **Likely misconception:** the counterquote reveals the other side's minimum, or the highest posted bid is always the best outcome. The bounded counter and the receipt correct both.
- **First success:** closing one negotiated sale at a price the player chose to accept.
- **Teaching order:** posted sale -> buyer table -> first counter -> accept or walk -> landlord table -> lease renewal.
- **Safe practice:** practice mode with a patient buyer; an offer can be previewed and a session abandoned without cost before acceptance.

## Usability risks

- **The reservation is guessed from the counter** - prevention: the range bar never shows it and the bubble says "their number, not their limit"; recovery: the post-session recap explains what moved.
- **A stale quote is accepted into a lease** - prevention: expired sessions are locked and say so, and a stale counter locks the offer; recovery: a fresh session is one click.
- **The relationship is assumed to keep improving** - prevention: the chip says "fixed for this session" when it will not update; recovery: the next session can show a new factor.
- **Trust risk: the counterquote is read as a promise** - prevention: label it "indicative, subject to acceptance"; recovery: only the accepted receipt settles.
- **Accept is disabled with no visible reason once the session expires** - prevention: the footer is replaced by "Session expired - start a fresh table" with the expiry time; recovery: one click reopens with the same counterparty.
- **An offer is submitted against a counter that already changed** - prevention: the counter's round and timestamp sit beside the field and a stale state locks the offer; recovery: the table refreshes and keeps the draft number.

## Emotional experience and pacing

- **Before:** nerve and preparation.
- **During:** focused reading - every round is a small decision with a cost.
- **After:** satisfaction when the deal closes on the player's terms; resolve when they walk.
- **Peak and ending:** the accepted sale or signed lease is the peak; the season total of negotiated versus posted prices is the ending. Remove the feeling that negotiation is a slot machine - the reasoning line must make it feel earned.

## Juice and feedback moments

- **Counterquote arrives** (level 1): the bubble settles with the number and tone; reduced motion: static bubble; sound: none.
- **Deal accepted** (level 3): the receipt lines settle and the net counts to its final value; reduced motion: final receipt; sound: opt-in single handshake thump.
- **Lease signed** (level 2): the card fills with term and notices, and the id locks; reduced motion: static card; sound: opt-in pen stroke.
- **Walk away** (level 1): the table closes with a short reason; reduced motion: static; sound: none.

## Open questions

- How many rounds make a negotiation feel real without becoming a chore?
- Should the player ever see a reservation band, and does that teach or spoil the lesson?
- Is a lease negotiation too abstract for the same student who just learned a sale ticket?
- Should the relationship factor move during a session at all, or is "fixed" the clearer rule?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The hidden reservation is never displayed or inferable from a single counter.
- [ ] An expired session cannot settle a sale or set a lease rent.
- [ ] The relationship factor is labelled as fixed or live for the current session.
- [ ] An accepted sale posts one receipt, and a signed lease has notices and a unique id.
- [ ] Walking away is available at every round and its consequence is shown.
- [ ] A counter can be accepted without retyping it as a new offer.
- [ ] Any number the engine does not publish shows "unavailable", never a guess.
- [ ] No tool name, JSON or session id on the table; a lease is identified by parcel and term.
- [ ] Every number is bounded and unit-labelled: $/bu and $/acre/year, with fees and net separated from the headline.
- [ ] The deal is visible before commitment: headline, fees, net - and for a lease the notices - before Accept.
- [ ] 360 px has no horizontal overflow and axe is clean.
- [ ] A test names that an expired session cannot settle.

## Core dependencies (out of scope)

- Reservation prices, counterquote bounds and the relationship factor are engine authority; the UI displays the public result and never the hidden reservation.
- Session creation, expiry and redaction are engine rules; the UI shows the session state it is given.
- Crop sale settlement and lease binding are engine authority; the UI shows the receipt and the lease terms.
- NAV and obligations from a lease are engine and scoring authority; the UI displays the posted values.
