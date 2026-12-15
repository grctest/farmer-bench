# Advanced-reproduction farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/70-advanced-reproduction-farmer.md`. Focus: the Guided Farm experience of assisted conception - sync protocols, timed AI and embryo transfer.

## Player fantasy

You run the breeding calendar like a technician with steady hands. You book one protocol, you know the exact day the AI will resolve, you watch the herd come open, and you move an embryo from a donor to a recipient who is ready for it. The fantasy is narrow and precise: every conception is a plan you can see, not a lucky roll.

## Goals

- **See the breeding board**: breedable species, age and condition, open status, pending AI, transfers in flight, and the next action per herd.
- **Book protocols honestly**: one paid protocol per herd - `ovsynch`, `presynch` or `co_synch` - with the interval, the AI date and the cost visible before payment.
- **Resolve timed AI**: the AI resolves on its published 7/10/14-day date at Night, not automatically the next Night, and the outcome is shown as a seeded result with the reasons it could fail.
- **Transfer embryos**: pick a compatible donor and an open recipient, see the cost and the success chance, and see the record on both herds.
- **Follow alerts**: pending and overdue AI, failed conception, and the follow-up that enables recovery.
- **Carry to calving**: assisted conceptions enter the same gestation and birth path once, with live births and colostrum reserves.
- **Judge economics**: assisted, failed, repeated and omitted protocols compared by conceptions, births, productive head, fees, cash and NAV within the year.

## Where it appears

- **Guided Farm:** the Animals desk with a Breeding board; the protocol card; the AI countdown card; the embryo-transfer sheet; the alerts strip; the calving handoff card; the season summary.
- **Manual:** advanced-reproduction and livestock tool groups - brief here: `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`, `get_herd_status`, `get_genetics` with herd pickers.
- **AI cockpit:** the protocol and transfer calls, Night resolution deltas, and rejected-call codes - brief here.

## Core loop

1. **Notice** the breeding board: which herds are open, which have a pending AI and when it resolves.
2. **Choose** a protocol for an open herd, or a donor and recipient for a transfer, or nothing and let the herd be.
3. **Confirm** after a preview of cost, AI date, expected conception and the one-protocol-per-herd rule.
4. **See** the Night outcome: conceived, failed, or still pending, with the seeded reason and a journal line.
5. **Plan** the next window - a repeat protocol after failure, a calving countdown after success.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read breeding status | Breeding board | Herd | Species, age, condition, open/bred, pending AI, transfers |
| Book a protocol | Protocol card | Herd, `ovsynch`/`presynch`/`co_synch` | Posts the fee and records the AI date |
| Transfer an embryo | Transfer sheet | Donor, recipient | Posts the fee and records on both herds |
| Read alerts | Alerts strip | - | Pending, overdue and failed AI with follow-ups |
| Follow the AI | AI countdown card | - | Days to resolution and expected outcome band |
| Hand off to calving | Calving card | Herd | Gestation countdown and birth record |
| Pick a protocol | Protocol card | Herd, protocol | Three options (`ovsynch`/`presynch`/`co_synch`) each showing interval, AI day and fee; a disabled option names its reason (already bred, one protocol open) on its face |
| Pick a transfer pair | Transfer sheet | Donor, recipient | Donor and recipient pickers over owned herds only, with the fee and success band under the pair and the confirm naming both herds |

## Screens and panels

- **Breeding board:** herd rows with a status pill (open, AI pending on day N, bred, calving), condition, and a primary action.
- **Protocol card:** three protocol options with interval, AI date, fee, and a disabled state naming why (already bred, one protocol already open).
- **AI countdown card:** the recorded AI day, days remaining, the expected conception range, and a "what can still change it" note (weather, efficacy, condition).
- **Transfer sheet:** donor picker limited to compatible owned herds, recipient picker limited to open recipients, cost, and a success band; the confirm names both herds.
- **Alerts strip:** each alert with its reason and the enabling follow-up; a failed AI offers "book again" and "check the herd".
- **Empty state:** "No herd is in a protocol. Choose an open herd to book one - it costs a fee and resolves on a set day."

## Feedback and consequences

- **Before commitment:** protocol fee, AI date, one-protocol rule, expected conception band, transfer cost and success band - all labelled as estimates where they are.
- **After commitment:** a journal line with the protocol, AI day and fee; on resolution, conceived or failed with the seeded outcome and a link to the herd.
- **Warnings:** AI overdue, protocol already open, herd not breedable (age, condition), recipient not open, donor and recipient the same herd.
- **Never hide:** the fee, the chance band, or the reason a protocol did not resolve on the next Night. A year-end protocol clamped to day 365 (AR-02) must be shown as "will resolve after the year ends" rather than silently compressed.
- **In-dialog receipt:** booking and transfer stay in the sheet as a receipt - seal, herd or pair, fee, the AI day or transfer record, and when the outcome will be known - until the player dismisses it.
- **Deal before commitment:** the confirm step repeats fee, AI day or transfer pair, the one-protocol rule and the chance band on one screen; Back returns to the same herd and the same option.

## Progression and unlocks

- **New player:** one open herd and one protocol, with the AI countdown explained.
- **Mid game:** repeat protocols after failure, embryo transfer after a first conception.
- **Later:** donor-recipient planning and a conception-rate comparison across the year.

## Failure and recovery

- "This herd already has an open protocol." -> view it, or wait for resolution; the card links to the countdown.
- "AI was due on day 122 and has not resolved." -> the alert names the reason if the engine has one, and offers a follow-up.
- "Embryo transfer needs a recipient that is open and a donor from another herd." -> the pickers show only valid choices and the refusal says which rule failed.
- "The protocol was booked too late in the year to resolve." -> the card states the resolution will fall past the year end.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- The AI technician is a role: the protocol card shows who is available and what the fee includes.
- Night resolves protocols automatically; the board shows the last Night's resolutions so the automation is visible.
- No automatic repeat is allowed without the player's choice - a failed AI is a decision, not a silent rebook.

## Accessibility and comfort

- Keyboard: board -> herd -> protocol option -> confirm, with focus trapped and restored.
- No colour-only status: open, pending, bred and failed each carry an icon and a word.
- Dates and days both shown ("Day 122, in 4 days"), with tabular figures.
- The chance band is text ("40-55% (estimate)"), never a colour alone.
- Reduced motion removes the countdown animation; sound is opt-in.
- 8th-grade copy; synch protocol, timed AI and embryo transfer explained on first use.
- At 360 px the protocol card and transfer sheet stack in one column with no horizontal overflow, and protocol options and pickers keep 44 px targets.
- Axe reports no serious or critical violations on the breeding board and both sheets; the chance band's accessible name includes "(estimate)" and the AI day is announced as a day number.

## Player mental model and learnability

- **Prerequisites:** a herd must be open and healthy to conceive; a protocol schedules the AI; conception is not certain.
- **Likely misconception:** "Booked means bred tomorrow." The AI resolves on a set day, possibly more than a week later, and can fail. The countdown card must show the exact day and the failure band, and the first failed AI must be explained, not punished silently.
- **First success:** booking a protocol and seeing the AI countdown begin.
- **Teaching order:** open status, then a protocol, then the countdown, then a failed outcome and a repeat, then transfer, then calving handoff.
- **Safe practice:** practice herd; a protocol is a one-time fee, not reversible, so it is confirmed; the board previews the fee and date before booking.

## Usability risks

- **A protocol is booked on a herd that is not breedable** - prevention: the herd pill shows age and condition gates before the card opens; recovery: the refusal names the missing gate.
- **The player expects AI tomorrow** - prevention: the countdown card leads with the exact day; recovery: an alert explains a delayed resolution.
- **A transfer is recorded on only one herd** - prevention: the confirm names both donor and recipient; recovery: both herd histories show the transfer.
- **Trust risk: the fee is charged but nothing resolves** - prevention: the board tracks the AI day and flags overdue; recovery: the alert links to the herd and the follow-up.
- **A year-end protocol is silently compressed** - prevention: when a protocol would resolve past day 365, the option is disabled with "will resolve after the year ends" on its face; recovery: the card links to the countdown explanation.
- **A missing conception estimate reads as 0%** - prevention: when the engine publishes no chance band, the card says "chance not published"; recovery: the AI countdown card explains the seeded outcome and the factors that can change it.

## Emotional experience and pacing

- **Before:** focused planning - a calendar and a herd to move.
- **During:** a held breath as the AI day approaches, then a careful transfer decision.
- **After:** a quiet win at conception, a sting at failure with a clear next step.
- **Peak and ending:** the first confirmed conception is the peak; the calving handoff closes the arc. Remove the sense of gambling: every outcome shows what went in and what could change next time.

## Juice and feedback moments

- **Protocol booked** (level 2): the herd row gains an AI-day chip that slides into the timeline; reduced motion: chip appears; sound: a soft stamp, opt-in.
- **AI resolves conceived** (level 3): the status pill flips to bred with a single warm pulse; reduced motion: static flip; sound: one soft bell, opt-in.
- **AI resolves failed** (level 1): the pill turns to open with a plain reason and a "book again" action; reduced motion: static; sound: none.
- **Embryo transfer recorded** (level 2): both herd cards show the transfer line together; reduced motion: static; sound: none.

## Open questions

- Should the AI day be shown as a calendar date or a day number, or both, for a student learning the phase clock?
- Is embryo transfer better unlocked early as a toy or late as a reward?
- How much of the conception chance should be explained as a band versus a single number?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only one incomplete protocol can exist per herd, and the card says so before booking.
- [ ] The AI date is shown exactly, and resolution is never implied to happen the next Night.
- [ ] A failed AI offers a repeat and a check, and the failure is explained.
- [ ] Embryo transfer restricts donors and recipients to valid owned herds and records on both.
- [ ] An assisted conception reaches calving through the same birth record exactly once.
- [ ] A year-end protocol that cannot resolve inside the year is labelled as such.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or herd id appears on the protocol or transfer sheets; every herd is chosen from a labelled picker.
- [ ] Each protocol option shows its interval, AI day and fee, and a disabled option carries its visible reason.
- [ ] The AI day is exact, the chance band is labelled "(estimate)", and an unpublished band reads "not published", never 0%.
- [ ] The confirm step shows fee, date or pair, the one-protocol rule and the chance before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px both sheets have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the breeding board.

## Core dependencies (out of scope)

- Protocol definitions and intervals, AI-date rollover, conception probability, weather and efficacy inputs, embryo-transfer success, gestation and birth processing, and fee settlement are engine-owned; the UI displays their results.
- The provider schemas omitting `protocolId`/`donorHerdId`/`recipientHerdId` (AR-01) and the day-365 AI clamp (AR-02) are engine issues; the UI must not paper over them by guessing argument names or hiding a compressed protocol.
