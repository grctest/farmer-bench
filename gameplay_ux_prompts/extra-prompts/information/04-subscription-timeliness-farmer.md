# Subscription-timeliness farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/04-subscription-timeliness-farmer.md`. Focus: the Guided Farm experience of paying for a subscription and being able to tell whether the money actually bought fresher, tighter information - not just a nicer-looking report.

## Player fantasy

You are the farmer who pays for the good market report and the soil newsletter, and you want to know it was worth it. Not the glossy cover - the actual lag between the field and your kitchen table, the wobble in the numbers, the visit fee that leaves your account. You want a receipt you can read and a report that arrives when it promised.

## Goals

- **Understand the offer:** each subscription card states its delivery rhythm, its lag in days, its visit cost and the fidelity it claims.
- **Pay honestly:** subscribing and each visit are real cash debits, shown before they happen.
- **Verify delivery:** a delivered report shows its source, confidence, age and the day it was produced.
- **See the timeliness:** the lag before and after subscribing is comparable, in days, not adjectives.
- **Change a decision:** a fresher, tighter reading should be usable in a real work order or sale.
- **Cancel without punishment:** leaving a subscription is a plain action with no hidden fee.

## Where it appears

- **Guided Farm:** the Records desk subscription shelf, the delivery timeline on the inbox card, the reading receipt and the cash line in the balance sheet.
- **Manual:** the subscribe, visit and cancel forms with a plan picker - brief.
- **AI cockpit:** the subscription calls with lag, noise and charged cost beside each delivered reading - brief.

## Core loop

1. **Notice** the subscription shelf: two plans, each with a rhythm, lag and visit cost.
2. **Compare** plans on the same crop question, including what the free read already gives.
3. **Subscribe** in the action dialog, which previews the charge and the first delivery day.
4. **Receive** the first report and read its receipt: produced day, delivered day, lag, confidence.
5. **Use** the reading in a work order or sale decision.
6. **Review** at the end of the month: what was paid, what arrived, what changed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare plans | Subscription shelf | Crop or topic | Rows with rhythm, lag, visit cost and fidelity claim |
| Subscribe | Plan card | Plan, cash | Charges the fee and schedules the first delivery |
| Pay a visit | Plan card | Visit | Charges the visit cost and requests an on-demand report |
| Read a report | Inbox | Report | Opens the receipt with source, confidence, age and lag |
| Apply to a decision | Report > Use | Field or sale | Queues the action with the report cited |
| Cancel | Plan card > Manage | Plan | Ends the subscription; shows the last delivery day |

- **Control specificity:** Subscribe is a plan picker (rhythm, lag, visit cost and fidelity on each option) with an auto-renew switch that is off by default; "Pay a visit" is a whole-number count bounded by the plan's remaining allowance; Cancel is a confirm that names the last delivery day.
- **Bounds, units, defaults:** the visit count defaults to one and cannot exceed the allowance, lag is a display-only day count, and the fee is a currency value published by the plan, never typed.
- **Picker over id:** the plan is chosen from its card (name, rhythm, lag chip) and the field or sale a report applies to is a picker of matching entities, so no plan id or report id is typed.

## Screens and panels

- **Subscription shelf:** plan cards with a calendar strip, a lag chip ("2 days behind the field"), a visit price and a fidelity line.
- **Delivery timeline:** one row per delivery with the produced day, the delivered day and the gap drawn as a simple span.
- **Reading receipt:** the value with units, the source, the confidence band, the age, and a "what you paid for this" line.
- **Cash line:** subscription fees and visit costs itemised in the balance sheet, never folded into a vague total.
- **Empty state:** "No subscriptions. Plans appear here when the Records desk opens on day 3."
- **Unavailable state:** "This plan does not publish a lag. Delivery is shown as a date only."

## Feedback and consequences

- **Before commitment:** the subscribe dialog shows the fee, the first delivery day, the lag claim and the cash after payment.
- **After commitment:** a journal line "Subscribed to the grain wire: $40/month, next report in 2 days", and the timeline gains its first row.
- **Warnings:** "This visit costs more than the report is likely to change" is never guessed; instead show the visit fee and the last report's age.
- **Never hide:** the fee, the lag, the age, the confidence band or the day a report was produced.
- **In-dialog receipt:** after subscribing, the plan card keeps a receipt - plan, fee charged, first delivery day, lag claimed - and after a visit, the visit fee and the report it requested, with a "Read the report" action.
- **The deal is visible before commitment:** the subscribe and visit previews show fee, cash after, first delivery day and the lag the plan actually promises above Review; a late delivery is badged afterwards, never explained away in advance.

## Progression and unlocks

- **New player:** the shelf is closed; the Records desk explains that subscriptions arrive after the first market day.
- **Early:** one cheap plan with a short lag, so the receipt is easy to read.
- **Mid:** two plans with different rhythms, and the first visit fee.
- **Later:** the timeline shows a month of deliveries, so the player can judge the plan by its pattern.

## Failure and recovery

- "Not enough cash for this subscription." -> shows the shortfall and keeps the plan card open.
- "This report is late. The plan promised day 12, it arrived day 14." -> an honest late badge on the timeline.
- "The plan is paid, but this reading is unchanged from the free one." -> the receipt says so plainly.
- "You cannot apply a report from a different field." -> the picker filters to the matching field.
- Every failed payment leaves the plan state and cash untouched.

## Workers and automation

- A courier or hand may deliver the report; the timeline names who carried it and how many days that took.
- Auto-renew is a visible toggle with its next charge date; it is off by default.
- No subscription auto-applies a reading to a decision; the player still commits the work order.

## Accessibility and comfort

- The lag span is text first ("produced day 10, delivered day 12, 2 days late"), with the drawn span as decoration.
- Plan status uses a word plus an icon, never a colour alone.
- Money is tabular with a currency unit; dates use the same day-count format everywhere.
- Reduced motion: the timeline does not slide; rows appear in place.
- The shelf, timeline and receipt are keyboard navigable; the receipt restores focus to its report row.
- "Lag" is explained once as "how many days between the field and your desk".
- Keyboard path: shelf -> plan card -> Subscribe or Visit -> Review -> confirm, with focus returning to the plan card; timeline rows open the receipt.
- At 360 px the timeline collapses to stacked rows (produced day, delivered day, lag) with no horizontal overflow; Subscribe, Visit and Cancel are 44 px targets; axe reports no serious or critical violations with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a report can be old even when it looks new, and that subscriptions cost money.
- **Likely misconception:** "A prettier report is a fresher report." The receipt separates presentation from produced day, lag and confidence.
- **First success:** subscribing, receiving the first report and reading its lag on the timeline.
- **Teaching order:** what a subscription delivers -> what it costs -> when it arrives -> how old it is -> how to use it -> how to stop.
- **Safe practice:** Practice mode where a plan can be started and cancelled in the same day without a real charge.

## Usability risks

- **A new timestamp is mistaken for fresh data** - prevention: the receipt shows the produced day, the delivered day and the lag; recovery: the timeline exposes the gap.
- **The visit cost is invisible until the end of the month** - prevention: every visit previews its fee; recovery: the cash line itemises each charge.
- **A plan is kept because cancelling feels risky** - prevention: the cancel dialog states the last delivery and any remaining charge; recovery: one click restores the plan before the next cycle.
- **Trust risk: a confidence band looks like a guarantee** - prevention: the band is labelled an estimate and paired with its age; recovery: the receipt links to the plan's track record.
- **Subscribe is disabled with no reason** - prevention: an unaffordable plan stays listed with the shortfall and the next affordable date; recovery: the dialog suggests a cheaper plan.
- **A missing lag is read as instant delivery** - prevention: a plan without a published lag says "lag not published - delivery shown as a date", never 0 days; recovery: the timeline compares the promised and actual day.

## Emotional experience and pacing

- **Before:** the practical hope of buying an edge.
- **During:** the small ritual of the delivery - checking the day, reading the receipt.
- **After:** either quiet vindication or a clear reason to cancel.
- **Peak and ending:** the peak is a report that arrives on time and changes a sale for the better; the ending is a month's timeline the player can actually read. Remove the feeling of being nickel-and-dimed by invisible fees.

## Juice and feedback moments

- **First delivery** (level 2): the envelope lands in the inbox with the plan crest; reduced motion: it appears; sound: a paper rustle, opt-in.
- **On-time streak** (level 1): a small tick on the timeline row; reduced motion: same; sound: none.
- **Plan cancelled cleanly** (level 1): the card folds to "ended" with the final charge shown; reduced motion: static; sound: none.

## Open questions

- Should lag be shown in days, in phases, or both?
- Do students understand "visit cost" better than "per-request fee"?
- Is a monthly timeline the right length, or does it become a wall of rows?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every delivered reading shows its source, confidence, age and lag.
- [ ] The subscription and visit fees appear as real cash debits in the balance sheet.
- [ ] A subscribed reading that does not change the value is labelled as unchanged, not dressed up.
- [ ] Cancelling a plan is a plain action with the final charge visible.
- [ ] No plan id, report id or raw tool name appears on the shelf, timeline or receipt; plans are picked by card.
- [ ] The visit count is bounded and defaulted, the fee is display-only with a currency unit, and the deal (fee, cash after, first delivery) is shown before commitment.
- [ ] A late delivery is badged with the promised and actual day, and the fee is still shown as charged.
- [ ] A plan with no published lag shows an honest date-only state instead of "0 days".
- [ ] At 360 px the timeline and dialogs have no horizontal overflow, targets are 44 px, and axe is clean with the subscribe dialog open.

## Core dependencies (out of scope)

- Delivery lag, noise multipliers and visit pricing are engine-owned; the UI displays the published numbers and never estimates a lag.
- Whether a fresher reading reaches a work order is decided by the engine's decision path; the UI reports the outcome honestly.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
