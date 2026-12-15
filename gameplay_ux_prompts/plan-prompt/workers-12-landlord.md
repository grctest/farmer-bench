# Landlord counterparty - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-12-landlord.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You farm other people's dirt and you want to keep farming it. You know your landlord's terms, your renewal dates and your standing, and you negotiate like a professional: prepared, patient and honest about what you can pay. A good relationship keeps the land under you; a careless one loses a field.

## Goals

- Make every lease understandable: cash rent, flex, crop-share or grazing, and what each costs in a bad year.
- Turn negotiation into a readable, bounded game: rounds, concessions, relationship weight and an expiry date.
- Never let a deadline sneak up: notice dates, renewal windows and offer expiries are on the calendar.
- Make conservation restrictions and clawbacks visible before a breach.
- Show standing as the thing that moves terms, not a hidden dial.

## Where it appears

- **Guided Farm:** the Landlord card, the Lease offers drawer, the Negotiation room, the Renewals calendar and conservation-term reminders.
- **Manual:** negotiation and rent-renegotiation tools in the tool browser with forms for lease form, terms and counteroffers.
- **AI cockpit:** a negotiation job view with rounds, concessions, relationship weight, expiry and settlement outcome.

## Core loop

1. **Notice.** A renewal card says "Lease on Home Place expires in 14 days" or an offer arrives.
2. **Choose.** Open the offer and compare lease forms side by side.
3. **Negotiate.** Enter the negotiation room, see the landlord's position band and your remaining rounds, and make or accept a counter.
4. **Confirm.** Preview the rent, risk sharing, standing effect and next notice date before signing.
5. **Live with it.** Rent posts on schedule, restrictions show on the field, and the next renewal starts from your standing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a lease offer | Landlord card, or Renewals calendar | offer | Details with lease-form comparison |
| Compare lease forms | Offer dialog → Compare | fixed / flex / crop-share / grazing | Side-by-side rent and risk estimates |
| Negotiate | Landlord card → Negotiate | counteroffer, round | A round is consumed and terms respond |
| Accept terms | Negotiation room → Accept | none | Lease is signed and rent obligations begin |
| Renegotiate rent | Lease card → Renegotiate | proposed rent | New round set against current terms |
| Acknowledge conservation terms | Lease card → Restrictions | none | Terms are marked read and reminders start |
| Respond to a clawback | Notice → Clawback | evidence or payment | Clawback is settled or disputed |
| Enter a counteroffer | Negotiation room | rent or term, bounded by the current offer | The round previews rent and standing effect before it is sent |

## Screens and panels

- **Landlord card:** counterparty name area, standing band, current leases, open offers and the next deadline.
- **Lease offers drawer:** each form as a card with rent, variability, who carries risk, and a one-line "good when".
- **Negotiation room:** a round meter ("Round 3 of 5"), the current offer, the landlord's last move, a concession indicator, a relationship bar and the offer expiry countdown.
- **Renewals calendar:** notice and renewal dates for every lease, color-coded by urgency with an "act by" date.
- **Conservation terms list:** each restriction in plain words, the fields it touches and the clawback at risk.
- **Rent ledger:** due dates, amounts, paid status and any late consequence.
- **Empty state:** "No leases yet. Browse available land to see landlord offers."

## Feedback and consequences

- **Before commitment:** total rent, worst-case and best-case for flex and share forms, standing effect, and the exact next deadline.
- **Warnings:** "This offer expires in 2 days." "Signing this form shares your downside with the landlord." "A conservation breach can trigger a clawback."
- **After commitment:** a signed lease card, a journal line, a scheduled rent obligation and the next deadline on the calendar.
- A missed deadline must produce a visible consequence, not a silent disappearance of the offer.
- **The deal, visible before commitment:** the signing preview restates lease form, rent, worst case, standing effect and the next notice date in one block above Sign.
- **In-dialog receipt:** a signed lease keeps its settlement in the room - form, rent, start date, first due date - with a link to the ledger, so signing is not a silent close.

## Progression and unlocks

- **First leased field:** fixed cash rent with a simple offer.
- **After the first renewal:** the negotiation room and round meter.
- **After the first good relationship:** flex and crop-share forms appear.
- **With pasture or grazing land:** grazing leases.
- **Later:** conservation terms, clawbacks and multi-lease calendars.

## Failure and recovery

- **Missed deadline:** "The renewal window closed. The offer lapsed." Button: Reopen if the landlord allows, or find other land.
- **Failed negotiation:** "The landlord declined at expiry. Standing is unchanged; the offer is closed." Buttons: New offer next cycle, Improve standing.
- **Conservation breach:** "A restriction was breached. A clawback of $X is due." Buttons: Pay, Review terms.
- **Unpayable rent call:** "Rent is due and cash is short." Buttons: Sell grain, Borrow, Contact landlord for terms.
- **Standing drop:** the card shows why and what actions repair it.
- Note in the UI that the generic landlord is an abstract counterparty with no named person; the named lessor appears separately where the catalog provides one.

## Workers and automation

- The landlord is a counterparty, not a worker, but shares the standing-band vocabulary with crew and neighbours.
- No automation signs a lease. Reminders and "act by" alerts are automatic; decisions are not.
- AI mode can propose a negotiation plan, but the player sees each round and confirms.

## Accessibility and comfort

- Rounds and deadlines are shown as text plus a countdown, never only as a shrinking bar.
- Lease-form comparison is a real table with row labels, and it stacks into cards on narrow screens.
- Standing bands pair color with words and an icon.
- Currency amounts use consistent formatting and the same unit everywhere.
- Reduced motion disables the negotiation meter animation; the round number stays.
- Dialogs trap focus and the destructive "sign" action is separated from "cancel".
- At 360 px the offer drawer and negotiation room stack without horizontal overflow, and counter, accept and sign keep 44 px targets with Escape closing each dialog and returning focus to the offer card.
- Axe reports no serious or critical violations in the negotiation room, and the round meter's accessible name reads "Round 3 of 5", matching what is visible.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be leased and rent is a recurring cost.
- **Likely misconception:** the cheapest rent is the best lease. Flex and crop-share share the downside in a bad year, and a conservation breach can trigger a clawback larger than the saving.
- **First success:** compare lease forms for the first field and sign a fixed cash rent offer before its deadline.
- **Teaching order:** the offer drawer, the form comparison, the renewals calendar, then the negotiation room and conservation terms.
- **Safe practice:** the first lease is fixed cash rent on a small field, with a full offer window before the deadline.

## Usability risks

- **Letting an offer expire** - prevention: the expiry countdown and the "act by" date on the calendar; recovery: reopen if the landlord allows, or find other land.
- **Signing a share form without seeing the bad-year case** - prevention: the comparison shows worst and best case; recovery: the negotiation room lets the player counter before accepting.
- **Missing a conservation restriction** - prevention: the restrictions list is shown before signing and reminders start after acknowledgement; recovery: `Review terms` and settle or dispute a clawback.
- **Misreading the rounds meter** - prevention: "Round 3 of 5" as text; recovery: the landlord's last move and the concession indicator stay visible.
- **Reading a flex or share rent as settled** - prevention: the offer card labels those figures as estimates with a worst case beside them; recovery: the signed lease keeps the estimate label until rent actually posts.
- **The negotiation room trapping the player** - prevention: Escape closes with a discard guard and the Accept/Sign buttons are 44 px; recovery: focus returns to the offer card with the round count unchanged.

## Emotional experience and pacing

- **Before:** hope for more land.
- **During:** the pressure of a negotiation with a finite number of rounds.
- **After:** relief at a signed lease; tension until the rent ledger posts.
- **Peak and ending:** signing the lease is the peak; the next renewal date is the ending. Remove the feeling that a deadline disappeared silently.

## Juice and feedback moments

- **Lease signed** (level 2): the lease card posts and the rent ledger gains its first due date; reduced motion: instant card; sound: none.
- **Negotiation round** (level 1): the round meter advances and the landlord's move appears; reduced motion: same; sound: none.
- **Clawback notice** (level 1): the notice states the amount and the restriction; reduced motion: same; sound: none.

## Open questions

- Are five negotiation rounds enough to feel like a negotiation and few enough to stay legible?
- Do students understand crop-share risk without an example year?
- Should the landlord's position band be more or less explicit?

## Acceptance criteria

- [ ] A student can compare all lease forms and sign one without reading JSON.
- [ ] Rent, risk sharing and standing effects are previewed before signing.
- [ ] Every deadline is on the calendar with an "act by" date and an alert.
- [ ] A missed deadline or a conservation breach produces a visible consequence and a recovery path.
- [ ] Negotiation shows rounds, concessions, relationship weight and expiry.
- [ ] Crop-share, flex, cash and grazing leases visibly settle differently.
- [ ] A rejected offer changes no cash, no NAV and no lease record.
- [ ] No raw tool name, JSON or landlord key appears on a lease surface; the counterparty is "Landlord" and the named lessor keeps his own card.
- [ ] Flex and share rent figures are labelled estimates with a worst case, and every round count and deadline is bounded text ("Round 3 of 5", "Act by Jun 3").
- [ ] The signing preview restates rent, risk sharing, standing effect and next notice date, and signing ends in an in-dialog receipt.
- [ ] The negotiation room closes on Escape with a discard guard and returns focus to the offer card.
- [ ] At 360 px the comparison table stacks without horizontal overflow, axe is clean of serious/critical violations, and a test fails if a deadline can pass without a visible consequence.

## Core dependencies (out of scope)

- The negotiation profile values, concession schedule, relationship weight, reservation spread, expiry, rent settlement and clawback math live in the engine. The UX visualizes them.
- A named landlord identity for the generic landlord key is not in the catalog today; presenting one requires catalog work. The named lessor entity is covered by its own prompt.
- No home-life or social relationship with the landlord is simulated.
