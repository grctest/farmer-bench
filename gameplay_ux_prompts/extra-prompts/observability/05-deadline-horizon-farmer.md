# Deadline-horizon farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/05-deadline-horizon-farmer.md`. Focus: the Deadline Rail experience of seeing payables, named contract dates, lease notices and the RMA insurance cutoff early enough to still act.

## Player fantasy

You are the farmer with a calendar on the kitchen wall. A bill is due this week, a lease notice lands next month, and the insurance cutoff is two months out - and all three are visible now, with the action that handles each one, instead of appearing on the day it is already too late. You want the rail to be the farm's honest long memory.

## Goals

- **Show every horizon**: the short payable window and the much longer named-deadline horizon appear together, and the long ones are never dropped.
- **Arrive in time**: a lease notice or RMA cutoff appears well before its action deadline, not after the window has closed.
- **Name the action**: each deadline carries the tool or step that discharges it.
- **Group by urgency**: due now, soon, and on the horizon are visually distinct without hiding the distant items.
- **Update after discharge**: once an obligation is paid or renewed, the rail reflects it.
- **Stay honest**: an obligation the engine does not date reads "date not reported", never an invented day.

## Where it appears

- **Guided Farm:** the Deadline Rail on the farm desk, the calendar view, the obligation detail sheet, the "next 60 days" summary, and journal lines when a deadline is added, paid or missed.
- **Guided Farm:** a severe banner when a deadline is inside its last actionable day.
- **Manual:** the finance form with obligation and contract pickers, a window selector (short payable / named deadlines / both), and a "sort by due day" control.
- **AI cockpit:** the job view lists each deadline with its kind, horizon, source window and enabling action, and flags any deadline that entered the view inside its final day.

## Core loop

1. **Notice** the rail's next item and its days remaining.
2. **Open** it to see the amount, the counterparty, the due day and the action.
3. **Choose** pay, renew, renegotiate or dismiss with a reason.
4. **Confirm** after a preview of cash impact and consequence of missing it.
5. **See** the rail update and the journal record the discharge.
6. **Plan** the next obligation from the 60-day summary.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open rail | Farm desk | - | Deadlines grouped by urgency with days remaining |
| Open deadline | Rail item | - | Detail: kind, amount, due day, counterparty, action |
| Pay or renew | Detail sheet | Amount, method | Discharges the obligation after confirmation |
| Renegotiate | Detail sheet | Term | Changes the due day or amount, with the new terms previewed |
| Change window | Rail toolbar | Short / long / both | Shows the payable window, named deadlines, or both |
| Add reminder | Detail sheet | Days before | Adds an in-game reminder without changing the due day |

- Obligation and contract are pickers from the served finance context; the amount field is bounded (minimum 1, maximum the outstanding balance, the farm's currency unit, defaulting to the full balance), and the window selector is a three-option group with "both" as the default.
- The reminder's "days before" is a bounded whole number (1 to the days remaining, default 7) with a "days" unit, and adding one never edits the due day.

## Screens and panels

- **Deadline rail:** a horizontal strip of the next items, each with kind icon, name, day and days remaining.
- **Urgency groups:** "Due now", "This week", "Next 60 days" - every group stays visible even when empty.
- **Obligation detail:** amount with units, due day, counterparty, consequence of missing it, and the enabling action.
- **Contract card:** named contract dates with the renewal action and the notice period in plain words.
- **Insurance card:** the RMA cutoff with what lapses and how to renew.
- **Calendar view:** a month grid with deadline dots that open the same detail sheet.
- **Empty state:** "No deadlines in the next 60 days. Next known: lease renewal, day 310."

## Feedback and consequences

- **Before commitment:** the preview names the cash cost, the new due day if any, and exactly what happens if the player waits.
- **After commitment:** the item leaves the rail, the cash figure updates, and the journal records the receipt.
- **Approaching:** an item moves between urgency groups as days pass, and the last actionable day gets a distinct label.
- **Missed:** a missed deadline stays on the rail as overdue with the consequence and the recovery action, never deleted.
- **Never hide:** a long-horizon deadline, an obligation with no date, a penalty, or an amount that is an estimate.
- **Trust:** every amount is settled or explicitly estimated, and the days remaining are derived from the engine's due day.

- **In-dialog receipt:** a payment ends on a receipt - amount, method, due day discharged, cash before -> after - with the rail item checked off on the same screen; a renegotiation receipts the new term and due day, and a reminder receipts its day without touching the deadline.
- **The deal is visible before commitment:** the detail sheet's review names the cash cost, the new due day if any, and exactly what happens if the player waits, before confirm.

## Progression and unlocks

- **New player:** only the next payable, with one action.
- **First lease:** the named-deadline horizon appears and the rail explains the difference between a bill and a notice.
- **Mid season:** insurance, contract renewals and renegotiation unlock.
- **Later:** the calendar view and the full 60-day summary become the seasonal planning surface.

## Failure and recovery

- "The lease notice arrived after the renewal window closed." -> the rail shows it as overdue, names the penalty, and offers the recovery path; the timing gap is reported rather than hidden.
- "You do not have enough cash for this bill." -> the preview shows the shortfall and the nearest ways to cover it.
- "This obligation has no due date." -> it shows "date not reported" and links to the contract detail.
- "That payment failed." -> the item stays on the rail with the reason and a Retry action.
- Every miss and failure stays visible with its consequence; nothing is quietly removed.

## Workers and automation

An accountant or office worker can be assigned to reminders and paperwork; the rail then shows who is handling it and the owner-hours cost. Auto-pay is opt-in, capped, and every automated payment appears in the journal with the same receipt as a manual one.

## Accessibility and comfort

- The rail is keyboard navigable; the detail sheet traps focus and restores it on close.
- Urgency uses icon, label and day count, never color alone.
- Money and dates use tabular figures with the farm's currency unit.
- Reduced motion removes the rail's slide; groups update in place.
- Plain words for "payable", "RMA cutoff" and "notice period", each explained on first use.

- Keyboard path: the rail is a horizontal list navigable with arrows, Enter opens the sheet, Escape closes it and returns focus to the rail item, and the urgency groups are headings a screen reader can jump between.
- 360 px: the rail becomes a vertical list and the calendar grid scrolls within itself, with no page overflow; rail items and sheet buttons are 44 px; axe is clean for serious/critical issues with the sheet open; an item's accessible name includes its kind, name, day and days remaining as shown ("Lease notice - day 210 - 12 days left").

## Player mental model and learnability

- **Prerequisites:** the student knows bills and contracts exist and that some have deadlines.
- **Likely misconception:** "If it is not on the rail, it is not due." The 60-day summary and the calendar teach that the rail is a horizon, not a complete ledger.
- **First success:** paying a bill before its last day and seeing the rail clear.
- **Teaching order:** next payable -> urgency groups -> lease notice -> insurance cutoff -> renegotiation -> calendar.
- **Safe practice:** practice mode with a seeded obligation set; reminders and window changes are free.

## Usability risks

- **A long-horizon deadline is missing** - prevention: the named-deadline horizon is a separate, always-visible group; recovery: the calendar and the detail show the underlying contract date.
- **A deadline appears after the action window** - prevention: the rail shows the last actionable day distinctly; recovery: the overdue state names the penalty and the recovery path.
- **The player misreads a notice as a bill** - prevention: kind icons and plain labels separate payable from notice from cutoff; recovery: the detail explains the difference.
- **Trust risk: estimated amounts look exact** - prevention: estimate labels and a calculation tooltip; recovery: expand to the counterparty's settled figure.

- **An obligation with no date disappears from the rail** - prevention: it sits in the rail with "date not reported" and the contract link; recovery: the contract card shows the last known terms and a report action.
- **The pay button is disabled by cash with no explanation** - prevention: the shortfall is printed beside the button with the cash on hand and the estimated amount, and the nearest cover actions are listed; recovery: those actions are one tap away.

## Emotional experience and pacing

- **Before:** mild financial vigilance.
- **During:** orderly triage - each item is a clear decision with a known consequence.
- **After:** relief when the rail is short; resolve when it is not.
- **Peak and ending:** the peak is rescuing a lease or insurance cutoff at the last actionable day; the ending is the season close with no overdue items. Remove the anxiety of surprise deadlines.

## Juice and feedback moments

- **Deadline discharged** (level 2): the item checks off and the rail closes the gap; reduced motion: instant removal; sound: soft stamp, opt-in.
- **Last actionable day** (level 2): the item gains a distinct label and a calm pulse; reduced motion: label only; sound: none.
- **Season closes with no overdue** (level 3): the calendar folds into a clean summary; reduced motion: static summary; sound: quiet chime, opt-in.

## Open questions

- Is 60 days the right horizon for a lease notice, or should each contract carry its own lead time?
- Should the rail show money due first, or the nearest day first?
- How much of the RMA insurance idea do students understand without a finance lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The rail shows both the short payable window and the long named-deadline horizon without dropping the long ones.
- [ ] A lease notice and the RMA cutoff appear well before their action deadline in a seeded run.
- [ ] Every deadline names the action that discharges it.
- [ ] Discharging an obligation updates the rail and the cash figure.
- [ ] An obligation with no engine date reads "date not reported" instead of a guessed day.
- [ ] A missed deadline remains visible with its consequence and recovery action.
- [ ] Paying, renewing or renegotiating ends in an in-dialog receipt and the rail item updates on the same screen.
- [ ] Amounts are bounded by the outstanding balance, unit-labelled and defaulted; days remaining are derived from the due day; "date not reported" is never shown as a day.
- [ ] At 360 px the rail stacks into a list with no page overflow, targets are 44 px, and axe is clean for serious/critical issues with the sheet open.
- [ ] A test names the horizon: a lease notice seeded well before its deadline appears in the long group, and missing the last actionable day leaves an overdue item rather than deleting it.

## Core dependencies (out of scope)

- Obligation kinds, amounts and due dates are engine finance state.
- The payable window and the named-deadline horizon are engine-owned; the UI displays whichever windows feed it.
- Lease, contract and RMA cutoff dates are engine simulation.
- If a long-horizon deadline never reaches the observation, that is an engine fix, not a UI estimate.
