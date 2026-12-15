# Feed disaster aid - gameplay UX prompt

> Adapted from `prompts/plan-prompt/program-06-feed-disaster-aid.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"The storm ruined my feed, and now there's a process to get through." The player feels the pressure of a real deadline: a loss notice lands in the inbox, the clock is running, the right documents have to be gathered, and the payment - when it comes - arrives 45 days later from a shared pool. It is a lesson in how aid actually works: not a button that prints money, but a filing that must be earned.

## Goals

- Make the loss event the authority: a feed-disaster claim exists only because a qualifying event hit the farm, never because the player says so.
- Teach the timeline: 30-day notice window, documents, filing, 45-day payment lag.
- Show the published rate, the shared pool and the capped amount, and never let the player type an amount.
- Prevent double-dipping: one claim per event, with `ALREADY_FILED` shown as a clear status, not a silent failure.
- Let the payment land as other income once, survive the year boundary, and appear in NAV.
- Turn a stressful event into a fair, legible sequence with a visible next step at every stage.

## Where it appears

- **Guided Farm:** a disaster notice card in the inbox and plan queue when an event hits; a countdown chip for the 30-day window; a documents checklist; a claim tracker with the payment due date; a pool-remaining bar.
- **Manual:** Records → Programs → Disaster aid; feed-disaster program page; document filing; the read-only claim status panel; the ledger receipt.
- **AI cockpit:** the trace shows the model reading the live event, checking which documents are filed, filing the claim, and reading the pending receivable - or being rejected with a specific code.

## Core loop

1. **Notice** - an event banner: "Feed loss event: [kind], day 88. Notice window closes day 118." The loss day and affected feed are shown from state.
2. **Assess** - the program page shows the published rate, the pool remaining, the recovery cap and the required documents.
3. **Gather** - the document checklist names each required document and where to get it; missing items are highlighted.
4. **File** - review the claim: event, loss day, acreage, documents attached, estimated payment (state-derived, not editable).
5. **Wait** - a pending receivable appears with its due day (45 days later) and the pool it draws from.
6. **Settle** - on the due day the payment posts as other income; the receipt shows rate × eligible amount, the pool after, and the NAV effect.
7. **Reflect** - the claim history shows the event, status and payment so the player can see the whole cycle later.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open disaster notice | Inbox → notice | None | Event, loss day, window close, documents needed |
| View program terms | Disaster aid page | Program | Published rate, pool, cap, documents |
| Gather document | Checklist row | Document kind | Document attached or its source opened |
| File feed-loss claim | Claim form | Event, documents, confirmation | State-bound filing with a unique event key |
| View claim status | Disaster aid page | None | Filed / pending / paid / rejected, due day, cap |
| View pool | Program page | None | Pool remaining and the claims counted against it |
| View payment receipt | Ledger / tracker | None | Rate, amount, pool after, NAV effect |

- The claim form's event picker lists only live, unclaimed events with kind and loss day (never an event id), the loss summary and estimated payment are read-only text with units ("$ per head", acres, $), and the only inputs are document attachments and the final confirm - there is no amount field to type into.

## Screens and panels

- **Notice card:** event name and kind, loss day, "30-day notice window" countdown, affected feed summary, and a primary "Start claim" button.
- **Program page:** rate per unit, pool total and remaining, recovery cap, required documents, my claims table (event, filed day, status, amount, due day).
- **Documents checklist:** each row with name, source, status (missing / attached / rejected), and the reason a document was rejected.
- **Claim form:** event picker restricted to live events, loss summary from state (read-only), document attachments, estimated payment with "calculated by the program, not entered by you", and a final confirmation.
- **Claim tracker:** a horizontal timeline: notice → filed → approved → payment due → paid, with today's marker.
- **Pool panel:** a bar with used and remaining, and a note when the pool is exhausted.
- **Empty states:** "No disaster events right now." and "No claims yet - claims appear here after you file."

## Feedback and consequences

- **Before filing:** the exact documents still missing, the estimated payment, the pool remaining, and a warning if the notice window is about to close.
- **After filing:** a confirmation with the unique claim reference and the 45-day due date; a journal entry for the receivable, not cash.
- **On payment:** an other-income ledger line, a receipt, and a NAV delta; the notice is marked paid.
- **Warnings:** no qualifying event, notice window closed, missing document, duplicate claim (`ALREADY_FILED`), pool exhausted, recovery cap reached.
- **Never:** an editable amount field. The player can influence eligibility by documenting a real loss, not by typing a number.
- **The deal before the trigger:** the review step restates the event, loss day, acres from state, documents attached, the state-calculated estimate and the pool remaining in one block before the final confirm, with the estimate labelled "calculated by the program".
- **In-dialog receipt:** filing ends in a receipt stage with the claim reference, the 45-day due date and "View tracker" / "Done"; the payment receipt repeats rate × eligible amount, pool after and the NAV delta and stays until dismissed.

## Progression and unlocks

- Appears only when a feed-affecting disaster event occurs; the first occurrence is a tutorial moment.
- First task: read the notice and open the document checklist.
- Later layers: multiple event kinds, pool competition across the season, how insurance and feed aid interact, and comparing whether to replant or rebuild feed.
- The page remembers past claims so a second event is faster to handle.

## Failure and recovery

- **No qualifying event:** "There is no active feed-disaster event. Aid opens only after a qualifying loss." with the last event history.
- **Notice window closed:** "The 30-day notice window closed on day 118. This claim cannot be filed." and what support, if any, remains.
- **Missing document:** the exact document id, its source, and a "get it" link; filing is disabled until complete.
- **Duplicate claim:** "A claim for this event was already filed on day 95. Status: pending." with a link - never a second payment.
- **Pool exhausted:** "This program's pool is fully committed. Your claim may be capped or unpaid." with the pool figures.
- **Payment delayed:** the tracker explains the 45-day lag and shows the exact due day instead of a vague "pending".
- All failures leave cash, feed inventory and prior claims untouched.

## Workers and automation

- Loss documentation may involve a vet, agronomist or insurance adjuster; the checklist links to the right specialist.
- If a loss inspection is a work order, it appears in the crew panel with the field or herd and status.
- The plan queue can stage "gather documents → file claim" as a batch with a dry run.
- In the AI cockpit, the model's claim call is shown with the documents it actually filed; a duplicate attempt shows the `ALREADY_FILED` response and no second ledger line.

## Accessibility and comfort

- Countdowns are text plus a number of days, not colour alone.
- Money uses tabular figures with units; rates are labelled "per head" or "per acre" as published.
- The claim timeline is a text list with statuses.
- Document upload rows are keyboard operable and announce their status.
- Errors are tied to the document or field that caused them.
- Reduced motion stops the countdown pulse; the number remains.
- The notice card is one Tab path: event summary -> countdown -> "Start claim"; the claim form then walks event -> each document row -> confirm, document rows are labelled buttons that announce attached/rejected, and Escape closes with a discard guard and focus returned to the notice card.
- At 360 px the tracker, pool bar and document rows stack with no horizontal overflow, rows and buttons are 44 px, and axe is clean on the notice, the claim form and the receipt; visible labels and accessible names match ("File feed-loss claim", "View pool").

## Player mental model and learnability

- **Prerequisites:** the student knows a weather event can hit the farm and that a claim needs documents.
- **Likely misconception:** the player can claim whatever amount they type. The claim form must show a state-calculated amount with "calculated by the program, not entered by you".
- **First success:** open a notice, attach one document, and see the estimated payment calculated from the live event.
- **Teaching order:** the notice window, the documents, filing, the 45-day wait, then settlement.
- **Safe practice:** the claim tracker shows every stage before filing, and the review step restates the claim before the final confirm.

## Usability risks

- **Missing the 30-day notice window** - prevention: countdown chip on the notice card plus an Inbox letter; recovery: a closed-window message that says what support, if any, remains.
- **Filing twice for the same event** - prevention: the event picker excludes events already claimed; recovery: `ALREADY_FILED` with a link to the existing claim.
- **Expecting cash on filing day** - prevention: the tracker shows the 45-day lag and the journal entry is a receivable, not cash; recovery: the exact due day on the tracker.
- **Pool exhaustion as a surprise** - prevention: the pool bar is visible before filing; recovery: a capped or unpaid explanation with the pool figures.
- **A missing document id or a rejected row with no reason** - prevention: each row names the document in plain words, its source and the rejection reason; recovery: "get it" opens the source and the row keeps its status.
- **A pending payment read as already paid, or a missing estimate read as $0** - prevention: the tracker distinguishes "pending, due day 143" from "paid", and an uncalculated estimate says "not yet calculated" rather than $0; recovery: the tracker explains the 45-day lag and the exact due day.

## Emotional experience and pacing

- **Before:** stress and urgency - the storm already happened.
- **During:** focused, procedural work; each document tick is progress.
- **After:** relief at the receivable; patience for the lag.
- **Peak and ending:** the payment posting is the peak; the claim history is the ending. Remove helplessness by keeping a next step visible at every stage.

## Juice and feedback moments

- **Notice arrives** (level 2): the Inbox card slides in with the countdown; reduced motion: instant card; sound: alert chime, opt-in.
- **Claim filed** (level 2): the tracker advances to "filed" with a claim reference; reduced motion: instant; sound: stamp, opt-in.
- **Payment posted** (level 3): the other-income line and receipt land with the pool after; reduced motion: final values; sound: cash, opt-in.
- **Window warning** (level 1): the countdown turns amber inside 7 days; reduced motion: text only; sound: none.

## Open questions

- Is a 45-day lag too abstract in a game that runs a season, or is the wait exactly the lesson?
- Should pool competition from other claimants be visible, or stay anonymous?
- Which documents can we justify in-game without turning the claim into a form-filling chore?

## Acceptance criteria

- [ ] A student can find a live event, see the deadline and file a claim without reading JSON or a tool name.
- [ ] The claim amount is always shown as calculated, never entered by the player.
- [ ] The 30-day notice window, required documents and 45-day lag are visible at the right moments.
- [ ] A duplicate claim is refused with a link to the existing one.
- [ ] The shared pool and recovery cap are visible before and after filing.
- [ ] One payment posts as other income, survives the year boundary and appears in the journal/NAV.
- [ ] Every rejection has a specific reason and a next valid action.
- [ ] Past claims remain inspectable after the event ends.
- [ ] No raw tool name, JSON, event id or rejection code appears on a player surface; `ALREADY_FILED` reads as "already filed on day 95 - pending".
- [ ] The review step shows the event, loss day, acres, documents, calculated estimate and pool remaining before the final confirm.
- [ ] Filing and payment each end in a receipt stage with a next step, in one shell with the notice and tracker.
- [ ] The tracker distinguishes pending from paid and an uncalculated estimate reads "not yet calculated", never $0.
- [ ] At 360 px the claim form has no horizontal overflow, targets are 44 px, axe is clean, and a test names the duplicate-claim path.

## Core dependencies (out of scope)

- Event generation, loss evaluation, rate and pool constants, acreage caps, the 45-day posting and recovery-stacking rules are engine-owned. The UI displays them and never computes an authoritative amount.
- Insurance and other recovery overlap is settled by the finance/insurance systems; the UI shows the combined outcome but does not decide it.
- Whether the pool is replenished is a core rule; the UI only reports the pool it is given.
