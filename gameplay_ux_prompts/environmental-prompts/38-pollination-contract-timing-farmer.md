# Pollination-contract-timing farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/38-pollination-contract-timing-farmer.md`. Focus: the Guided Farm experience of rental windows, bloom projections, hive delivery and settlement.

## Player fantasy

A contract offer lands and you get to play matchmaker between your hives and a field's flowering. You want to read the rental window, the bloom projection and the fee, and know - before you sign - whether the bees will arrive while the flowers are open.

## Goals

- **See the offer:** rental window, required hives, fee and booking fee, and the target field's bloom projection.
- **Judge alignment:** rental window versus projected anthesis from growing-degree days, with uncertainty shown as a range.
- **Accept deliberately:** hive assignment against the hive requirement, with relocation and its stress previewed.
- **Settle honestly:** full fee only when the rental and flowering overlap; otherwise the booking fee, with the reason.
- **Track the contract:** active contracts, assigned colonies and days remaining.
- **Learn timing:** the season ledger shows which contracts paid in full and why.

## Where it appears

- **Guided Farm:** the Apiary desk Contract offers inbox, the contract detail card with two timelines, the hive assignment panel and the settlement ticket.
- **Guided Farm:** Journal alerts when an offer arrives, when the projected bloom shifts, and when a contract settles.
- **Manual:** `inspect_contracts`, `get_field_status`, `accept_contract`, and `manage_bees` hive assignment.
- **AI cockpit:** the apiary job view with offer inputs, projected bloom days, settlement deltas and rejected calls.

## Core loop

1. **Notice** an offer: field, crop, rental window, fee and required hives.
2. **Choose** to inspect the bloom projection, compare other offers, or wait.
3. **Confirm** acceptance with assigned hives, the relocation preview and the projected overlap.
4. **See** the contract run: bloom stage updates, any shift, and the settlement.
5. **Learn** from the ticket and adjust the next acceptance.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read offers | Contract inbox | - | Offers with window, fee and hives required |
| Project bloom | Offer card | Field | Bloom range from growing-degree days, with uncertainty |
| Accept | Offer card > Accept | Contract, hives | Contract activated; hives assigned |
| Assign hives | Contract card | Hive list | Assigned colonies against the requirement |
| Inspect contract | Contract card | Contract | Days left, bloom stage, projected settlement |
| Read settlement | Settlement ticket | - | Full fee or booking fee, line by line |
| Review the season | Season ledger | - | Contracts by outcome |

## Screens and panels

- **Offer inbox:** cards sorted by closing date, each with the fee, booking fee, hive requirement and an alignment badge ("likely overlap", "uncertain", "likely miss").
- **Contract detail:** two horizontal timelines - rental window and projected bloom range - on the same axis, with the overlap shaded and labelled as an estimate.
- **Hive assignment:** hive rows with strength, distance and current contract; a requirement meter shows assigned vs required.
- **Settlement ticket:** fee, pollination factor, the booking-fee fallback line, and the net.
- **Season ledger:** each contract with its window, bloom outcome and amount paid.
- **Empty state:** "No offers right now. Offers appear around the bloom season."

## Feedback and consequences

- **Before commitment:** the projected overlap as a range, the booking-fee floor, relocation stress, and any hive requirement gap.
- **After commitment:** the settlement with its reason - "Full fee: rental covered anthesis" or "Booking fee: bloom ended before the rental began".
- **Warnings:** projected bloom drifting out of the window, too few hives assigned, a contract ending within 3 days.
- **Never hide:** that the bloom projection is an estimate, or that the booking fee is the floor on misalignment.

## Progression and unlocks

- **New player:** one offer, one field, and the two timelines.
- **Mid game:** hive requirements, multiple offers, and overlapping contracts.
- **Later:** projected offers, multi-hive allocation, and the season ledger.

## Failure and recovery

- "The contract settled at the booking fee: the field finished flowering before the rental began." -> The ledger shows projected vs actual bloom.
- "You have 3 hives assigned but the contract requires 5." -> Assign more, or accept the shortfall if allowed.
- "This offer closes today." -> Accept or let it lapse.
- "Bloom projection unavailable for this field." -> Honest unavailable; accept with the window only, at your own risk.

## Workers and automation

- Hive relocation is a work order with travel stress; the contract card shows when the hives arrive.
- The crew panel shows beekeepers available for the move.
- An "assign best hives" helper can propose a set, with its reasoning shown and every pick overrideable.

## Accessibility and comfort

- The two timelines use labels, patterns and distinct line styles, not color alone.
- Dates are day numbers with month names where a calendar exists.
- Money uses currency and tabular figures; the booking fee is labelled as a share.
- The overlap is described in words as well as shaded.
- Reduced motion: the timelines do not animate; they render complete.
- Keyboard: offers are a list, the detail reads in order, Accept is a single confirm.

## Player mental model and learnability

- **Prerequisites:** crops flower for a window, bees pollinate while flowers are open, and contracts pay for hives during a rental.
- **Likely misconception:** "The rental window is the bloom window." Flowering depends on growing-degree days and weather - the two-timeline card exists to separate them.
- **First success:** accept a contract whose overlap is likely and see the full fee settle.
- **Teaching order:** offer -> rental window -> bloom projection -> overlap -> hive requirement -> settlement -> booking fee.
- **Safe practice:** Practice mode; inspect before accepting, and the booking fee is shown up front.

## Usability risks

- **Trust risk: the bloom projection is read as a date** - prevention: always a range with "estimate" and the growing-degree basis; recovery: the settlement shows projected vs actual.
- **Signing without enough hives** - prevention: the accept dialog shows assigned vs required; recovery: assign before the window ends.
- **Hives are relocated without noticing the stress** - prevention: the accept preview shows move stress and arrival day; recovery: the contract card tracks recovery.
- **The booking fee is a surprise** - prevention: it is on the offer card and in the settlement preview.

## Emotional experience and pacing

- **Before:** the small thrill of an offer.
- **During:** careful comparison, a little math, a decision.
- **After:** satisfaction when the overlap pays; a clean lesson when it does not.
- **Peak and ending:** the peak is a full-fee settlement; the ending is the season ledger. Remove: the feeling of being tricked by an invisible clock.

## Juice and feedback moments

- **Offer arrives** (level 1): the inbox card slides in with a stamp; reduced motion: appears in place; sound: none.
- **Contract signed** (level 2): the two timelines lock together and the seal chip lands; reduced motion: static seal; sound: one paper sound, opt-in.
- **Settlement** (level 3): the ticket lines settle in order to the final net; reduced motion: final numbers; sound: a soft register, opt-in.

## Open questions

- Should the game show the growing-degree projection to new players, or reveal it after a wrong contract?
- How long should an offer stay open?
- Should a booking-fee settlement be preventable with a warning, and how loud?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each offer shows the rental window, hive requirement, fee and booking fee.
- [ ] The contract detail draws the rental window and the bloom range together with the overlap.
- [ ] Bloom projections are ranges labelled as estimates.
- [ ] Accepting assigns hives and previews the relocation.
- [ ] Settlement pays the full fee on overlap and the booking fee otherwise, with the reason.
- [ ] The season ledger reconciles contracts.

## Core dependencies (out of scope)

- Offer generation, contract tracking, flowering stage at settlement and the booking-fee share are engine-owned.
- The growing-degree bloom projection comes from the phenology model; the UI displays the range and never computes its own.
- Free hive relocation on acceptance is engine behavior; the UI can only surface it.
