# Multi-year continuity farmer (2-3 year horizon) - gameplay UX prompt

> Adapted from `prompts/testing_prompts/05-multi-year-continuity-farmer.md`. Focus: the Guided Farm experience of carrying one farm across year boundaries and watching what persists, ages, renews and resets.

## Player fantasy

You are the farmer who plays the long game: the cover crop in the ground, the grain in the bin, the orchard coming into bearing, the lease and the certification that must be renewed. The fantasy is *continuity you can see*: the year turns, the calendar rolls over, and the things you invested in last year are still there - or are honestly gone - with a report that explains which.

## Goals

- **The clock continues**: day numbering, weather year, climate regime and season seed carry forward deterministically, with no off-by-one at day 365.
- **Work orders survive or end as documented**: paused and overdue orders persist, auto-cancel at the stated day counts, and resume only when their conditions are re-validated against fresh state.
- **Stored quality ages**: stored crop quality declines with spoilage and shelf life across the boundary, and the numbers are shown.
- **Perennials progress**: a block moves from juvenile to bearing, and its yield history stays bounded and readable.
- **Cycles keep their dates**: certification days remaining, audits, FSA enrolment and payment days, and retention windows all continue rather than reset.
- **Commitments carry**: lease renewal notice day, a missed notice recurrence, upkeep debt, term loans and property tax follow the farm into the next year and appear in the stewardship report.
- **The record is intact**: snapshots, archives and hashes stay chain-valid, and a year-on-year comparison is possible because the runs are comparable.

## Where it appears

- **Guided Farm:** the Season desk's New Year review, the Farm board (fields, stored grain, orchard blocks), the Contracts panel (lease, certification, FSA), the Finance desk (upkeep debt, term loans, property tax) and the Stewardship report.
- **Manual:** the clock and season tools plus the carry-over view of the scheduler, the storage and perennial records, and the certifications and leases panels - brief.
- **AI cockpit:** the year-rollover summary, the carried state deltas, and any rejected action at the boundary - brief.

## Core loop

1. **Notice** the winter to-do list: expiring certifications, a lease notice window, stored grain aging, an orchard nearing bearing, deferred upkeep.
2. **Choose** what to renew, sell, service or pause before the year turns.
3. **Confirm** each action with a preview of its cost now versus its cost after the boundary.
4. **See** the New Year review: what persisted, what expired, what auto-cancelled, what aged, with the day it happened.
5. **Plan** the next year from the carried state, using the stewardship report as the bridge.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the New Year review | Season desk | - | persisted, expired, cancelled and aged items |
| Inspect a carried work order | Work orders | order | paused/overdue state, day count, resume conditions |
| Resume or cancel an order | Work orders | order, decision | resumes only if conditions hold now; cancel is recorded |
| Sell stored grain | Markets | lot, quantity | sale at the current quality; spoilage stops |
| Service deferred upkeep | Equipment desk | machine | upkeep debt falls; the next season's haircut changes |
| Renew a certification | Contracts | certification | days remaining reset at the documented cost |
| Act on a lease notice | Contracts | lease, decision | renew, negotiate, or let it lapse, with the notice date shown |
| Read the stewardship report | Integrity desk | year | the year's continuity and commitments in one page |

- **Control specificity:** the stored-grain sale is a lot picker plus a quantity number capped at the lot's remaining tonnes, the certification renewal is a certification picker with its fee shown, and the lease decision is a radio set (renew / negotiate / let lapse), not a free-text id.
- **Bounds, units and defaults:** quantity is bounded by the lot, unit-labelled in tonnes with a "sell all" default offered; days remaining are whole numbers paired with dates; the upkeep service action shows the machine's debt points and the haircut before and after.
- **Picker over id:** carried work orders are chosen from the carry-over list by their plain-word summary and assigned field, never by an order id.

## Screens and panels

- **New Year review:** a timeline at the boundary with each item tagged persisted (green check), expired (open ring), cancelled (pause icon) or aged (clock), each with the day and the source.
- **Continuity ledger:** one row per carried thing - stored lot with quality before and after, perennial block with its stage, certification with days remaining, lease with notice day, upkeep debt with the haircut.
- **Work-order carry-over view:** paused and overdue orders with their counters against the documented limits, and a resume check that shows pass or the failing condition.
- **Stewardship report:** commitments, renewals, debt and soil/cover history in plain language, exportable.
- **Year comparison:** side-by-side NAV, score and key state for two years with the same seed, clearly labeled comparable or not.
- **Empty state:** "No year has turned yet. The first boundary is on day 366." with the winter to-do list preview.

## Feedback and consequences

- **Before commitment:** renewing, selling or servicing shows the cost now and the cost or loss if deferred past the boundary.
- **After commitment:** the New Year review lists the actual outcome, and anything that expired or cancelled without warning is flagged as a finding.
- **Warnings:** a lease notice window closing, a certification under 30 days, stored grain near its shelf life - each with a next action.
- **Never hide:** an auto-cancel that happened, a quality drop, or a value that reset at the year boundary - each appears in the review with the reason, and an unavailable number stays "unavailable", never zero.
- **In-dialog receipt:** each renewal, sale or service keeps its receipt in the dialog - what changed, the money line, the new days-remaining - until dismissed, and it links to the New Year review row it will feed.
- **Deal visible before commitment:** the confirm button carries "cost now $X; if deferred past the boundary, $Y or the loss" on its face for every renewal, sale and service, so the boundary is a price comparison rather than a surprise.

## Progression and unlocks

- **Year 1:** the player learns the annual cycle with no carry-over yet; the review is empty until the first boundary.
- **Year 2:** the first real carry-over - stored grain, a certification, a lease - with the review explaining each.
- **Year 3:** perennials reach bearing, deferred upkeep compounds, and the stewardship report becomes meaningful.
- **Beyond:** the comparison view grows as more years share a seed.

## Failure and recovery

- "This order was auto-cancelled on day 380: it was paused for 60 days." -> the documented limit and the option to re-issue it.
- "This certification expired on day 370. Reapply at the Contracts panel; the fee is $X." -> reapply.
- "This lease notice was missed; the next recurrence is day 730." -> the lease panel shows the recurrence.
- "This stored lot lost 18% quality over the boundary." -> the lot card shows the curve and a sell action.
- "The snapshot chain is broken; the year comparison is unavailable for this pair." -> an honest unavailable state, with the reason.
- Every boundary surprise links to the desk that owns it.

## Workers and automation

Crew carry over with their skills and standing; a crew member's absence or contract ending at the boundary is shown in the review. Upkeep work orders that carry over stay assigned or wait, with the reason visible.

## Accessibility and comfort

- Keyboard path through the review timeline and each continuity row.
- Status is icon + text + color: persisted, expired, cancelled, aged.
- Dates are shown as both day numbers and season names; durations as counts and words.
- Reduced motion: no rolling numbers at the boundary; the review is a static list.
- Quality percentages and currency in tabular figures with units.
- Keyboard path through the review timeline with each item as a focusable row that opens its owning desk; the continuity ledger sorts and filters by keyboard, and focus returns to the row after a renewal dialog closes.
- At 360 px the review timeline is one column with the tag word before the date (never a tag icon alone), the continuity ledger is a stacked card list rather than a wide table, and axe reports no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** a year has a cycle; some things renew, some rot, some come back bigger.
- **Likely misconception:** that the new year is a fresh start where everything resets. The correction: the review shows exactly what carried, and the empty case is explained rather than assumed.
- **First success:** at the first boundary, find one thing you saved (a certification renewed, grain sold) and one thing you let age, both explained.
- **Teaching order:** the clock rollover -> stored quality -> work-order carry-over -> certification/lease -> upkeep and debt -> the stewardship report.
- **Safe practice:** Practice mode across two years with a small farm; the review is read-only and every renewal is previewed.

## Usability risks

- **A reset is assumed to be a bug** - prevention: the review labels each item and the docs' expected behavior is cited; recovery: the item links to its desk.
- **An auto-cancel goes unnoticed** - prevention: cancelled items are pinned in the review and the inbox; recovery: re-issue from the order history.
- **Stored quality is trusted as unchanged** - prevention: the before and after numbers sit side by side; recovery: the curve explains the drop.
- **Two years are compared that are not comparable** - prevention: the comparison labels the seed, ruleset and version and refuses to rank mismatches; recovery: the reason is shown.
- **An expired certification looks merely greyed out** - prevention: the row stays with the word "expired", its day, and the renewal fee written under it, never an empty cell; recovery: the row's action reopens the Contracts renewal form with the item preselected.
- **A before/after quality pair is compared across units** - prevention: both figures carry the same unit chip and the delta reads in percentage points, not percent; recovery: the lot curve shows where the drop happened.

## Emotional experience and pacing

- **Before:** responsible anticipation of a long winter list.
- **During:** deliberate choices - what to renew, what to let go, what to service.
- **After:** satisfaction when the review shows care paid off; a fair sting when something aged or lapsed.
- **Peak and ending:** the peak is the first perennial harvest after years of patience; the ending is the stewardship report. Remove dread from the boundary - it should read as a check-up, not a cliff.

## Juice and feedback moments

- **Year turns** (level 3): the calendar rolls once, the review settles item by item, and the farm name persists; reduced motion: instant static review; sound: a quiet seasonal bed, opt-in.
- **Perennial reaches bearing** (level 3): the block card changes stage with a single bloom motif and the first harvest number; reduced motion: static stage; sound: a soft warm chime, opt-in.
- **Renewal confirmed** (level 2): the certification or lease stamp settles and the timeline extends; reduced motion: static stamp; sound: one warm stamp, opt-in.
- **Unexpected reset - a finding** (level 3): an amber held row until acknowledged, never a reward; reduced motion: static row; sound: none.

## Open questions

- How many years before a student feels the payoff, and can that be shortened without lying?
- Should the boundary be a hard cutscene, a checklist, or a passive report?
- What belongs in the stewardship report for a classroom versus a researcher?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The year boundary commits every phase with no skipped day and no off-by-one at day 365.
- [ ] Every carried item appears in the review as persisted, expired, cancelled or aged, with its day.
- [ ] A resume after carry-over re-checks the fresh state before it applies.
- [ ] Stored quality, perennial stage, certification days, lease notice and upkeep debt are shown before and after.
- [ ] A broken snapshot chain or mismatched comparison shows an honest unavailable state, not a fabricated number.
- [ ] No order id, lot id or tool name appears on the review, ledger or report; carried items are picked by summary and desk.
- [ ] Every quantity is bounded by its lot or machine, unit-labelled, and defaulted where safe ("sell all" is offered, not assumed).
- [ ] The cost now versus the cost after the boundary is on the action before it is pressed, and the receipt repeats it.
- [ ] The review's tags are icon + word + colour, and the year comparison refuses a mismatched pair with the reason in text.
- [ ] At 360 px the timeline and ledger have no horizontal overflow and axe is clean with a renewal dialog open.

## Core dependencies (out of scope)

- The year rollover, weather year and climate regime are engine clock authority; the UI displays them.
- Carry-over limits, auto-cancel thresholds and resume decisions are scheduler behavior; the UI shows the outcome.
- Stored quality aging, perennial stage and certification timing are engine systems; the UI never recomputes them.
- Upkeep debt accrual, term loans and property tax are finance authority; the UI reconciles the report to them.
