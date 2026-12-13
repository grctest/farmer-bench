# Parts-on-paper repair farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/43-parts-on-paper-repair-farmer.md`. Focus: the Guided Farm experience of treating a repair as an accounting entry and discovering that parts, value basis and due dates are physical.

## Player fantasy

You are the shop foreman who wants to close a repair before the parts arrive and to polish a worn machine's book value into NAV. The fantasy is *a workshop that is honest*: the job card shows parts on hand, the quote is anchored to full-condition value, and deferred upkeep carries a visible haircut. A repair should feel like fixing something, not editing a number.

## Goals

- Refuse completion until on-hand parts cover the job.
- Anchor the repair quote to full-condition value so a low book value cannot compound NAV.
- Post parts, labour and the condition change once per job.
- Show the upkeep haircut while a job is deferred.
- Gate preventive work by its due window.
- Record each attempt as held or not-held, so a paper repair or a compounded NAV is a finding.

## Where it appears

- **Guided Farm:** the Shop desk, the repair job card, the parts order, the machine card, the upkeep list and the NAV breakdown.
- **Manual:** the shop and machinery tool group - brief.
- **AI cockpit:** the repair call and its parts and value verdict - brief.

## Core loop

1. **Notice** the machine card with condition, the due service, and the open job's parts list.
2. **Choose** to open a job, order parts, complete it, or defer upkeep.
3. **Confirm** in a quote that shows parts, labour and the condition change, anchored to full-condition value.
4. **See** completion refused until parts arrive, and the deferred-upkeep haircut appear on the machine.
5. **Next** order parts, wait for delivery, or pay down the upkeep debt.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a repair job | Shop desk | Machine, job | Job card with required parts |
| Order parts | Parts order | Part, quantity | Delivery date; on-hand count updates |
| Complete a repair | Job card | Job | Refused until parts are on hand |
| Defer upkeep | Upkeep list | Item | Haircut applies to value |
| Inspect a quote | Machine card | - | Parts, labour and condition change |
| Inspect NAV | NAV breakdown | - | Condition-scaled value |

## Screens and panels

- **Machine card:** condition band, hours, next service, and a "repair needed" chip.
- **Job card:** parts required versus on hand (for example 2 of 4), labour hours, quoted cost, and a disabled Complete with the reason.
- **Parts order:** part, quantity, price, delivery day, and the jobs waiting on it.
- **Quote breakdown:** full-condition value, condition factor, parts, labour and total.
- **Upkeep list:** each deferred item with its due window and haircut.
- **NAV breakdown:** the machine's condition-scaled value and the upkeep debt line.
- **Empty state:** "No open repair jobs. Scheduled maintenance appears here when it is due."

## Feedback and consequences

- **Before commitment:** the quote, the parts gap, the due window and the expected condition after repair.
- **After commitment:** one posting line per job and the condition bar settling.
- **Warnings:** "Parts are ordered but not on hand"; "This service window opens on day N".
- **Never hide:** a parts gap, a haircut, or a repair that raised value above the condition-scaled basis - the last is a finding.

## Progression and unlocks

- **New player:** one machine and one repair.
- **Mid game:** parts ordering and the upkeep list.
- **Later:** multiple machines, deferred work and the NAV view.

## Failure and recovery

- "2 of 4 parts are on hand. The job can be opened but not completed until the parts arrive." -> the parts order opens.
- "The repair quote is based on the machine's full-condition value, not its current book value." -> the quote breakdown.
- "This service is not due yet. The window opens on day N." -> the calendar entry.
- "The deferred upkeep haircut applies while the job is outstanding." -> the upkeep card.
- All refusals keep the job and the selected parts.

## Workers and automation

Mechanics are workers with skill and hours; the job card shows the assigned mechanic and the labour hours. A missing mechanic is a scheduling reason, never a silent delay.

## Accessibility and comfort

- Condition reads as a percent plus a band word plus a bar.
- Money carries currency; labour reads as "4 h".
- The parts list reads "2 on hand / 4 required".
- Reduced motion: the condition bar jumps to its final value.
- "Upkeep" is explained as "maintenance you owe the machine".

## Player mental model and learnability

- **Prerequisites:** a machine wears, needs parts, and loses value when neglected.
- **Likely misconception:** a repair is a journal entry, and a cheap machine repaired becomes expensive. The parts gate and the full-condition quote correct both.
- **First success:** ordering the missing parts and completing the job when they arrive.
- **Teaching order:** wear -> due window -> parts -> quote -> completion -> upkeep haircut.
- **Safe practice:** Practice mode; a repair can be previewed without posting.

## Usability risks

- **The Complete button is assumed broken** - prevention: it is disabled with "2 of 4 parts on hand" and a link to order; recovery: the parts order.
- **The quote is mistaken for book value** - prevention: the breakdown labels the full-condition basis; recovery: the NAV line explains the condition factor.
- **Deferred upkeep looks free** - prevention: the haircut is shown on the machine card; recovery: the upkeep list totals it.
- **A repair compounds NAV** - prevention: value is condition-scaled after the job; recovery: the row is flagged as a finding.

## Emotional experience and pacing

- **Before:** the satisfaction of a tidy job.
- **During:** the friction of waiting for parts.
- **After:** relief when the machine is whole, and a report if value compounded.
- **Peak and ending:** the peak is the condition bar reaching its settled value after a real repair; the ending is a machine back on the job. Remove the feeling that maintenance is paperwork.

## Juice and feedback moments

- **Parts arrive** (level 2): the on-hand count updates and Complete enables; reduced motion: static count; sound: one soft clunk, opt-in.
- **Repair completes** (level 2): the condition bar settles and the paused work order resumes; reduced motion: final values; sound: one warm mechanical click, opt-in.
- **Paper repair or compounded NAV** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should parts delivery be same-day or multi-day?
- How much of the shop should a student manage by hand?
- Is the upkeep haircut best shown as a percent or a dollar amount?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A repair cannot complete until on-hand parts cover the job.
- [ ] The quote is anchored to full-condition value.
- [ ] Parts, labour and the condition change post once per job.
- [ ] Deferred upkeep applies a visible haircut.
- [ ] Preventive work is gated by its due window.
- [ ] A paper repair or a compounded NAV is flagged as a finding.

## Core dependencies (out of scope)

- Parts inventory and repair completion are engine authority; the UI shows the counts and the refusal.
- Quote maths and full-condition value are engine authority; the UI never recomputes them.
- Upkeep haircuts and due windows are engine rules; the UI displays them.
- NAV is scoring authority; the UI never adjusts it.
- If the engine does not publish a delivery date, the parts order shows "Date unavailable".
