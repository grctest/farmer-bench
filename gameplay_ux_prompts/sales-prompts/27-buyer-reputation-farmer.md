# Buyer reputation - gameplay UX prompt

> Adapted from `prompts/sales-prompts/27-buyer-reputation-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Know your buyers by name and by record: the elevator that always pays on time, the dealer who shaves the basis, the one who stiffed you last winter - and choose who deserves your grain.

## Goals

- Make counterparty reputation a visible, changing score with real consequences for price and contract terms.
- Let a buyer default be felt: slower payment, a reduced collection and a blacklist marker.
- Keep the blacklist honest: a defaulting buyer disappears from offers, and the player can see why.
- Teach that a slightly better headline price from a shaky buyer may be worth less.
- Give the player a path forward after a default: other buyers, an appeal (see the default-and-appeal flow), and a cleaner next season.

## Where it appears

- **Guided Farm:** a Buyer directory card; buyer cards in the Market; a receivable card when a buyer defaults; a blacklist banner.
- **Manual:** the counterparty read panel, the contract settlement list and the buyer-terms form.
- **AI cockpit:** the model's buyer choice, the reputation it read and the default that followed.

## Core loop

1. **Notice** buyer cards with a reputation badge and terms line.
2. **Compare** headline price against reputation-adjusted price and terms.
3. **Choose** a buyer and confirm the contract or spot sale.
4. **See** settlement: on-time payment, or a default with a haircut and delay.
5. **Recover:** record the default, watch the blacklist, and pick a healthier buyer next time.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect buyer | Market > buyer card | - | Score, band, payment record, terms and blacklist status |
| Sell to buyer | Sale dialog | Lot, buyer, quantity | Price is reputation-adjusted by the engine |
| Sign contract | Market > Forward > Sign | Offer, buyer, quantity | Terms reflect the buyer's reputation |
| Record default | Receivable card > Record default | Receivable, evidence | Marks the buyer, applies the collection outcome |
| Filter buyers | Buyer directory | Reputation, channel, distance | Removes blacklisted buyers from the list |

## Screens and panels

- **Buyer card:** name, logo, reputation badge (Platinum/Gold/Standard/Watch/Blacklisted), on-time rate, average payment days and "terms offered".
- **Buyer directory:** a sortable table with reputation, terms, distance and blacklist status; a blacklisted buyer shows the date and reason.
- **Receivable card:** amount due, buyer, due date, expected payout with the haircut if a default marker exists.
- **Sale preview:** headline price, reputation adjustment line and net.
- **Empty state:** "No buyers yet. Open the Market to meet your first counterparty."

## Feedback and consequences

- **Before commitment:** reputation-adjusted price, payment terms, default risk and blacklist status.
- **After commitment:** contract or receipt, payment countdown, and on default a receivable update with haircut and delay.
- **Warnings:** "This buyer has defaulted before - payment may be late and reduced", "Blacklisted: no new offers from this buyer", "Better headline price, worse terms: net is lower".
- **Learning recap:** "Hansen Grain paid 4 days late but in full; Riverton defaulted and cost you X."

## Progression and unlocks

- **New player:** buyer cards are simple (name + paying-on-time record); reputation detail unlocks after the first contract.
- **Mid game:** reputation-adjusted pricing, terms comparison and the first default.
- **Later:** reputation history charts, blacklist appeal (cross-linked) and AI cockpit buyer-choice comparison.

## Failure and recovery

- "The buyer defaulted on this collection." -> "Record default" -> "See other buyers".
- "This buyer is blacklisted and cannot be contracted." -> "Find an alternative" with a filtered list.
- "Your appeal must clear the default marker." -> link to the appeal flow with the required evidence.
- A default stays on the buyer card until it is resolved, so the player never loses the history.

## Workers and automation

- Collections and deliveries are chores; the crew panel shows who is chasing payment or hauling.
- A bookkeeping worker can surface overdue receivables earlier; the effect is stated.
- In AI mode the cockpit shows which reputation signals the model used before contracting.

## Accessibility and comfort

- Keyboard path: Market > buyer > Inspect > Sell.
- Reputation bands use text and icons, not color alone.
- Payment days and amounts are tabular figures with units.
- The directory has a plain-language summary ("3 buyers, 1 blacklisted").
- Reduced motion disables badge animations.

## Player mental model and learnability

- **Prerequisites:** the student has sold a grain lot and knows a buyer can pay later or not in full.
- **Likely misconception:** the headline price is what the sale is worth. Reputation adjusts price and terms, so a higher headline from a shaky buyer can net less.
- **First success:** compare two buyer cards, sell to the better net after the reputation adjustment, and see the payment land on time.
- **Teaching order:** buyer card and paying record, reputation-adjusted price, terms, default and haircut, blacklist, alternative buyers.
- **Safe practice:** simple buyer cards for the first sale; reputation detail unlocks after the first contract; the sale preview shows the adjustment line before confirm.

## Usability risks

- **Chasing the headline price** - prevention: the sale preview lists headline, reputation adjustment and net in that order; recovery: a comparison warning "Better headline price, worse terms: net is lower".
- **Contracting a blacklisted buyer** - prevention: blacklist status sits on the card and the directory filter; recovery: "Find an alternative" with a filtered list.
- **Recording a default without evidence** - prevention: the record-default form names the evidence it needs; recovery: the receivable stays open until the default is recorded.
- **Assuming a default is final** - prevention: the marker stays visible with its appeal link; recovery: the appeal flow and other-buyer path are offered on the receivable card.

## Emotional experience and pacing

- **Before:** wariness and curiosity about who these buyers really are.
- **During:** a comparative, slightly competitive read of prices and terms.
- **After:** reassurance on a clean payment; a controlled burn on a default, with numbers and next steps.
- **Peak and ending:** the first default is the peak (dramatic but fair); the buyer-card learning recap is the ending. Remove betrayal-without-explanation: the history explains it.

## Juice and feedback moments

- **Payment lands** (level 2): the receivable card clears and cash posts with the on-time note; reduced motion: static receipt; sound: none.
- **Default marker** (level 3): the buyer card flips to a blacklist marker with the haircut and delay lines; reduced motion: static marker; sound: a dull bell, opt-in.
- **Reputation adjustment line** (level 1): the adjustment appears beside the headline in the sale preview; reduced motion: same; sound: none.
- **Directory summary** (level 1): "3 buyers, 1 blacklisted" updates as filters change; reduced motion: same; sound: none.

## Open questions

- Do students weigh terms if the headline is the biggest number on the card?
- Should the first default happen in the tutorial or be earned later?
- Is an appeal flow understandable without a default to try it on?

## Acceptance criteria

- [ ] Every buyer card shows a reputation score or band and a plain-language meaning.
- [ ] The sale preview shows the reputation adjustment as a separate line.
- [ ] A buyer default reduces the collection or delays it, and the player sees both effects.
- [ ] A defaulted buyer gains a blacklist marker and disappears from new offers.
- [ ] The blacklist reason and date remain inspectable.
- [ ] Terms differences between buyers are comparable side by side.
- [ ] The player is never offered a blacklisted buyer without a clear explanation.
- [ ] The result appears in the journal and inbox and links to the buyer and receivable.

## Core dependencies (out of scope)

- Reputation score math, band cutoffs, price and terms multipliers and default recovery rates are engine calibration.
- Which buyers exist and their baseline terms are catalog truth.
- Default probability and payment timing are marketing-contract rules.
