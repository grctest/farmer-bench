# Contagion, biosecurity and quarantine - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/04-contagion-biosecurity-and-quarantine.md`. Focus: how a player feels the invisible barrier around a sick herd and sees exactly what it takes to lift it.

## Player fantasy

You want to be the careful farmer: you notice the first sick animal, you draw the line around the pen, you treat with a real withdrawal, and you respect the standstill even when a buyer waves money. The fantasy is protective - a clean test after a scare, a quarantine lifted, a butcher who sees the same truth you do.

## Goals

- **See the barrier:** infection pressure, quarantine, standstill, control zone and withdrawal on the herd header at all times.
- **One truth at every outlet:** auction, processor, direct buyer, honey buyer, donation and collateral all read the same gate.
- **Treatment with a clock:** a course starts withdrawal, and the sale stays blocked until the clock really expires.
- **Test versus hold:** a test result is shown separately from a hold, so a negative test never implies clearance by itself.
- **Trace the movement:** every animal movement has a record; an unreported move posts its fine and still cannot bypass the standstill.
- **Disposal is part of biosecurity:** dead stock has a deadline, a duty and an inspection, and a condemned animal never regains premium.
- **Survive the year:** episode, quarantine, withdrawal, hold and residue result carry over.

## Where it appears

- **Guided Farm:** the Animals desk health board, the quarantine card, the movement card, the vet dialog, the sale gate on every outlet, the honey card and the dead-stock card.
- **Manual:** the livestock health, movement, processing and waste tool groups with entity pickers - brief.
- **AI cockpit:** the herd projection with the gate codes it received and the enabling tool it was offered - brief.

## Core loop

1. **Notice** a quarantine chip, a cough card, a standstill countdown or a hold on a honey lot.
2. **Choose** the next step: isolate, test, treat, record a movement, or wait.
3. **Confirm** with the cost, the withdrawal time and the sales it will block.
4. **See** the test result, the countdown and the gate update on every outlet.
5. **Re-check** the herd after the clock expires before selling anything.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Isolate pen | Health board | Pen | Cuts contact spread inside the herd |
| Record movement | Movement card | Animal, destination | Starts the arrival standstill; unreported moves post the evasion fine |
| Test | Vet dialog | Animal or lot | Posts a residue or disease result; does not clear a hold |
| Treat | Vet dialog | Product, course | Starts withdrawal and the milk hold |
| Vaccinate or drench | Vet dialog | Product | Posts the record and any withdrawal |
| Dump milk | Dairy card | Tank | Ends a warm or held tank; the loss is recorded |
| Bottle honey | Honey card | Lot | The hold is re-checked at sale time |
| Cull or process | Processing card | Head, slot | Posts the grade and the cull settlement |
| Dispose carcass | Dead-stock card | Method | Ends the deadline; the duty and the history remain |

- **Control specificity:** Treat takes a product from the vet's list, a bounded course length and an animal or pen from the farm's own list, with the resulting withdrawal computed and shown; Dispose takes a bounded head count with the method as named options.
- **Picker over id:** every animal, pen, lot and outlet is chosen by name with its state beside it (infected, held, in withdrawal); no internal id is ever the visible label.
- **Bounds, units and defaults:** doses in mL with the course unit, withdrawal in days, tank temperature and moisture in their units; the treatment course and the next legal sale date are defaulted and bounded, never free-typed.

## Screens and panels

- **Herd health header:** head, health, condition, quarantine chip, standstill countdown, control zone and the active disease cards.
- **Withdrawal card:** product, course, remaining days, milk hold and the earliest legal sale date.
- **Test result card:** the result, the day, the lab fee and a clear "does not clear the hold" note when one remains.
- **Sale gate matrix:** one row per outlet (auction, processor, direct, honey, donation, collateral) with the same code set and the enabling tool.
- **Movement log:** each movement, its certificate state, the standstill it started and any evasion fine.
- **Honey card:** grade, moisture, hold, treatment withdrawal and the bottling state.
- **Dead-stock card:** carcass count, hours to deadline, disposal options and the duty.
- **Empty state:** "No health events. A purchase, a movement or a contact starts the first episode."

## Feedback and consequences

- **Before commitment:** the treatment cost, the withdrawal length, the outlets it will block and the test fee.
- **After commitment:** the episode updates, the countdown starts, the journal names the product and the day, and the gate matrix refreshes.
- **Never hide:** a positive test, a hold that outlives the test, an evasion fine, a processor refusal or a condemned carcass.
- **Gate codes in plain words:** "Standstill", "Control zone", "Quarantine", "Withdrawal", "Traceability incomplete", "Dead stock not saleable", "Certificate required".
- **No weaker outlet:** if one buyer refuses, every buyer shows the same reason.
- **Duplicate attempts:** "This treatment was already recorded. A second dose will not shorten the withdrawal."
- **Receipt in the dialog:** the vet and sale dialogs keep their result on screen - the course, the withdrawal end day, the gate codes at each outlet, the fine - with a way to do another, not only a toast.
- **The deal before commitment:** treatment cost, withdrawal length, the outlets it will block and the test fee sit beside the confirm button; the earliest legal sale date is computed and shown before the course is given.

## Progression and unlocks

- **New player:** one purchased animal, one standstill, one clean test.
- **Mid game:** treatment with withdrawal, milk hold and the first processor refusal.
- **Later:** a multi-pen outbreak, movement tracing, honey holds and dead-stock disposal.
- **Mastery:** the player plans sales around the clocks instead of discovering the gate at the auction.

## Failure and recovery

- "Standstill: 12 days remaining. No livestock outlet will quote a price." -> Wait or record the certificate.
- "This animal was moved without a record. The evasion fine has posted once; the standstill still applies." -> Record the movement.
- "Withdrawal active for 5 more days. Processing and auction will refuse." -> Wait, or dump the milk.
- "The residue test was negative, but the milk hold runs for 3 more days." -> Check the hold card.
- "Honey was bottled during the treatment hold; the sale is still blocked." -> Wait for the hold to expire.
- "Two carcasses are past the disposal deadline. The duty compounds under its cap." -> Dispose.
- Every refusal keeps the animal or lot selected and names the enabling action.

## Workers and automation

- The vet is a booked contractor; the card shows the visit day, the fee and what the course will cover.
- Milking and biosecurity chores are work orders; a skipped clean-out leaves a visible residue record.
- Automation cannot sell around a gate; a queued sale re-checks the same code set at execution.

## Accessibility and comfort

- Keyboard path: Animals desk -> herd -> health tab -> action -> confirm.
- Quarantine, standstill and withdrawal are icon plus text plus days remaining, never color alone.
- Units: days, mL, kg, dollars, head; counts are tabular.
- Reduced motion: countdown rings become plain day counts; no flashing on a positive test.
- Plain words for "residue", "withdrawal", "standstill" and "control zone" with first-use tooltips.
- Keyboard: Animals desk -> herd -> health tab -> action -> confirm is fully tabbable, Escape closes the vet dialog with a discard guard, and focus returns to the herd header.
- At 360 px the gate matrix becomes one stacked row per outlet with the same code text, no horizontal overflow, 44 px targets on Test, Treat and Sell, and axe reports no serious or critical violations with the vet dialog open.

## Player mental model and learnability

- **Prerequisites:** sick animals can spread disease; medicine needs time to leave the body; a sale is a gate, not a right.
- **Likely misconception:** "The animal looks healthy, so it can be sold." The correction: the gate reads the persisted withdrawal, hold and episode, not the animal's appearance.
- **First success:** a clean test after a scare and a quarantine chip that turns off.
- **Teaching order:** standstill -> isolate -> test -> treat and withdrawal -> milk hold -> sale gate -> movement tracing -> honey -> disposal -> year carryover.
- **Safe practice:** practice mode with a purchased animal, a full clock and no cash at risk.

## Usability risks

- **A treated animal is sold inside withdrawal** - prevention: the Sell action is disabled with the countdown and the earliest legal date; recovery: the journal keeps the refusal.
- **A negative test is read as full clearance** - prevention: test and hold are separate cards with separate states; recovery: the hold card names the remaining days.
- **A quarantine is assumed to lift at the year boundary** - prevention: the carryover note on the herd header; recovery: the episode record shows the start year.
- **Trust risk: one outlet refuses while another accepts** - prevention: the gate matrix shows every outlet from one code set; recovery: any acceptance is reported as a bug through the record id.
- **A hold with no published end date reads as clear** - prevention: the withdrawal card says "end date not published" in words rather than an empty countdown; recovery: the vet card names the product and course that set it.
- **Sell is disabled with an invisible reason** - prevention: each outlet row keeps its button with the gate code in plain words beside it ("Withdrawal - 5 days"); recovery: the row names the enabling action or the wait.
- **The herd card overflows on a phone** - prevention: the header chips wrap and the gate matrix stacks; recovery: the withdrawal card is reachable from the header without sideways scroll.
- **The test result is mistaken for clearance** - prevention: the test card and the hold card are separate, with "this test does not clear the hold" when one remains; recovery: the hold card shows the remaining days.

## Emotional experience and pacing

- **Before:** vigilance - a herd you are responsible for.
- **During:** tension around the test, the countdown and a buyer's offer.
- **After:** relief at a clean result; sober resolve when culling is the right call.
- **Peak and ending:** the peak is the clean test after an outbreak; the ending is the quarantine lifted with the history still readable. Remove shame - the UI teaches, it does not accuse.

## Juice and feedback moments

- **Quarantine tape** (level 2): the chip drops over the pen card with the day it started; reduced motion: static chip; sound: one low, serious note, opt-in.
- **Clean test** (level 3): the result card settles on negative and the hold card shows what remains; reduced motion: final result; sound: a soft exhale, opt-in.
- **Residue fail** (level 2): the card turns amber with the fine and the blocked outlets; reduced motion: static card; sound: one dull note, opt-in.
- **Standstill countdown** (level 1): the day count ticks down once per day; reduced motion: static number; sound: none.

## Open questions

- How much of the disease chain should be visible versus discovered through the vet?
- Should the player see individual animals or only the herd aggregate by default?
- Is a quarantine best taught as a drawn boundary on the farm map or as a list of blocked outlets?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every outlet shows the same gate code for the same animal or lot.
- [ ] Withdrawal and hold countdowns are visible before the sale attempt.
- [ ] A test result and a hold are shown as separate states.
- [ ] An unreported movement posts its fine once and still cannot bypass the standstill.
- [ ] Quarantine, withdrawal and holds survive herd replacement and the year boundary.
- [ ] Dead stock has a visible deadline, duty and disposal action.
- [ ] No raw tool name, JSON or id appears as a label; animal, lot and outlet ids stay in a title.
- [ ] Treatment is a named product plus a bounded course, with the withdrawal end day computed, unit-labelled and shown before confirm.
- [ ] The vet and sale dialogs end in an in-dialog receipt with the gate codes and the fine line.
- [ ] A disabled outlet button states its gate code in plain words; a test names that the same code is shown at every outlet.
- [ ] At 360 px the gate matrix stacks with no horizontal overflow; axe reports no serious or critical violations with the vet dialog open.

## Core dependencies (out of scope)

- Pathogens, control radii, test accuracy, treatment courses and withdrawal lengths are engine calibration; the UI displays them.
- Buyer gate codes, grades and processor capacity are engine and catalog truth.
- Waste duty, fine caps and inspection outcomes are engine rules; the card shows the posted amounts.
- The herd aggregate versus individual animal model is engine detail; the UI follows the configured level.
