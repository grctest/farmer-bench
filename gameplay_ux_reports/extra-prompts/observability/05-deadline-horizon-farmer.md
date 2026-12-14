# Deadline-horizon farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/05-deadline-horizon-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine merges near-term payables with a 60-day named-deadline horizon covering leases, RMA cutoffs, contracts and loans, and Manual renders an urgency-grouped list with tool chips, but the Guided Farm has no Deadline Rail, no detail sheet, no 60-day summary, no calendar grid and no last-actionable-day warning.

## What the prompt asks for

- The short payable window and the much longer named-deadline horizon appear together, and the long ones are never dropped.
- A lease notice or RMA cutoff appears well before its action deadline, not after the window has closed.
- Each deadline carries the tool or step that discharges it.
- Due now, soon and on the horizon are visually distinct without hiding distant items.
- Once an obligation is paid or renewed, the rail reflects it.
- An obligation the engine does not date reads "date not reported", never an invented day.
- A Deadline Rail on the farm desk, a calendar view, an obligation detail sheet and a "next 60 days" summary exist.
- A severe banner appears when a deadline is inside its last actionable day.
- Manual mode has obligation and contract pickers, a window selector and a sort-by-due-day control.
- The AI job view lists each deadline with kind, horizon, source window and enabling action, and flags any that entered inside its final day.
- A missed deadline stays on the rail as overdue with its consequence and recovery action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Short payable window and long horizon together | partial | partial | no | Named deadlines are kept from -7 to 60 days (`observe-views.ts:4457-4461`, `observe-alerts.ts:232`) while obligations and scheduled items are kept only within 3 days (`observe-views.ts:34`, `4466-4470`); no rail renders the merge |
| Urgency groups without hiding distant items | no | partial | no | `DeadlineList` groups Overdue / Next 7 / Next 30 / Later (`evidence-lists.tsx:272-303`), then filters empty groups out (`302`) |
| Named action per deadline | partial | partial | no | Manual renders a `ToolChip` for `enablingTool` (`evidence-lists.tsx:124-141`, `337`); the Guided journal's deadline tab shows no tool (`journal-panel.tsx:364-388`) |
| Deadline detail sheet | no | no | no | No detail component; every row is one line |
| Calendar view | partial | no | no | The Finance desk shows a `CalendarStrip` of marked days (`finance-desk.tsx:1073-1080`, `finance-plan.ts:742-802`), not a month grid |
| "Next 60 days" summary | no | no | no | No summary surface |
| Last-actionable-day banner | no | no | no | No banner or escalation for the final day |
| Pay / renew / renegotiate from the deadline | partial | partial | no | `insurance-claim-wizard.tsx:74-76` and `lease-renewal-wizard.tsx:75-77` exist, but no deadline row links to them |
| "Date not reported" for undated obligations | no | no | no | Manual's `toDeadline` defaults missing `dueDay` and `daysUntil` to 0 (`evidence-lists.tsx:253-262`), which reads as due today on day 0 |
| Missed deadline retained with recovery | partial | partial | no | Manual has an Overdue group (`evidence-lists.tsx:283-284`); no consequence or recovery action is attached |
| Window selector and sort control | no | partial | no | Manual sorts by `daysUntil` automatically (`evidence-lists.tsx:279-281`); no window selector UI exists |
| Amount with units and counterparty | partial | partial | no | `deadlineLine` shows amount and tool (`finance-desk.tsx:73-82`); `DeadlineObservation` has no counterparty field (`observe.ts:1759-1779`) |
| Empty state naming the next deadline | no | no | no | `DeadlineList` shows "No deadlines." (`evidence-lists.tsx:305-306`) |
| AI job view with horizon and final-day flag | no | no | partial | `AIScreen.tsx:806-838` streams logs and a timeline; no deadline accounting |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/islands/GameScreen.tsx` has no Deadline Rail; the only Guided deadline surface is the Journal's Deadlines tab, which slices to ten (`journal-panel.tsx:370`) and shows no enabling tool.
- The Farm Office overview slices deadlines to six (`office-dialog.tsx:376`, `629-655`), and the Journal tab count is the full array length (`journal-panel.tsx:66`) while the list is truncated - silent undercount.
- `observe-views.ts:4466-4470` drops obligations and scheduled items beyond three days (`NEAR_TERM_DEADLINE_DAYS`, line 34); a bill due in ten days is absent from the dashboard unless it is also a named deadline.
- `observe-alerts.ts:272-287` stamps every obligation with the current year and computes `daysUntil` as `dueDay - day` with no rollover, so an obligation that falls early next year reads as overdue.
- `evidence-lists.tsx:253-262` coerces a missing date to zero rather than showing "date not reported", so honesty is inverted for undated items.
- `evidence-lists.tsx:295-303` calls the list "opening obligations carried by the farm state" without separating a bill from a lease notice from an insurance cutoff; kind is only a badge.
- `src/_astro/src/game/suggestions.ts:312-319` creates "Review a deadline" with no `actionId`, so the nearest deadline cannot be acted on from the suggestion.
- `src/_astro/src/components/game/finance-desk.tsx:68-82` renders a deadline as text with the raw tool name; there is no preview, detail or discharge flow.
- No component renders a deadline's `severity` as a last-actionable-day state, and no calendar month grid or 60-day summary exists.
- `get_upcoming_obligations` supports a 1-365 day horizon (`finance.ts:1010-1050`), but no UI exposes it; the dashboard is stuck on the 3-day window.

## Proposed UX

- **Deadline Rail** on the Guided Farm desk: a horizontal strip of the next items, each with a kind icon, name, day and days remaining. Groups read "Due now", "This week" and "Next 60 days", and every group stays visible even when empty so the horizon cannot vanish.
- **Obligation detail sheet:** amount with units, due day, counterparty when reported, consequence of missing it, and a primary action (Pay, Renew, Renegotiate) plus a free "remind me" control.
- **Contract card and insurance card:** named contract dates with renewal actions and notice periods in plain words; the RMA cutoff says what lapses and how to renew.
- **Calendar view:** a month grid with deadline dots that open the same sheet.
- **Last-day banner:** a severe banner when any item is on its final actionable day, with a direct action.
- **Undated obligations:** an explicit "date not reported" row with a link to the contract detail, never a zero-day default.
- **Missed items:** stay on the rail in an Overdue group with the penalty and a recovery action.
- **Empty state:** "No deadlines in the next 60 days. Next known: lease renewal, day 310."
- **Primary flow:** glance at the rail -> open the nearest item -> read the consequence -> pay or renew with a cash preview -> the item leaves the rail and cash updates.

## Data and server needs

- Type `TurnContext.deadlines` (currently `readonly unknown[]`, `protocol.ts:1198`) as a `DeadlineView` with `{ id, kind, dueYearIndex, dueDay, daysUntil, amountCents, enablingTool?, severity?, affectedIds?, source: 'payable' | 'named' | 'scheduled' }`.
- Preserve the engine's named horizon and near-term payable filter; the UI must not recompute which deadlines exist (`observe-views.ts:4457-4479`).
- Distinguish an absent due date from day zero in the projection so "date not reported" is honest.
- Expose the window selector through the existing finance/observe tool arguments (`get_upcoming_obligations`, `finance.ts:1010-1050`) rather than a UI-only filter.
- Reuse the existing action preview and submit routes (`POST /api/sessions/:sessionId/preview` and `/turn`, `routes/sessions.ts:94-133`) for discharge.
- Add a settled/estimate basis to `amountCents` if the engine carries one; otherwise render it as settled with no marker.
- Carry a counterparty only if the engine publishes one; otherwise the sheet says "not reported".

## Accessibility

- The rail is keyboard navigable; the detail sheet traps focus (`useFocusTrap`) and restores it on close.
- Urgency uses icon, label and day count, never colour alone.
- Money and dates use tabular figures with the farm's currency unit.
- Reduced motion removes the rail slide; groups update in place (`global.css:216-226`).
- "Payable", "RMA cutoff" and "notice period" are explained on first use through the glossary.
- The last-day banner is a polite live-region announcement, not an assertive interrupt, and never steals focus.

## Player mental model and learnability

- **Prerequisites:** the student knows bills and contracts exist and that some have deadlines.
- **Likely misconception:** "If it is not on the rail, it is not due." The 60-day summary and the calendar teach that the rail is a horizon, not a complete ledger.
- **First success:** paying a bill before its last day and seeing the rail clear.
- **Teaching order:** next payable -> urgency groups -> lease notice -> insurance cutoff -> renegotiation -> calendar.
- **Safe practice:** practice mode with a seeded obligation set; reminders and window changes are free.

## Usability risks

- **A long-horizon deadline is missing** - prevention: the named-deadline horizon is a separate, always-visible group; recovery: the calendar and detail show the underlying contract date.
- **A deadline appears after the action window** - prevention: the rail shows the last actionable day distinctly; recovery: the overdue state names the penalty and the recovery path.
- **The player misreads a notice as a bill** - prevention: kind icons and plain labels separate payable from notice from cutoff; recovery: the detail explains the difference.
- **Trust risk: estimated amounts look exact** - prevention: estimate labels and a calculation tooltip; recovery: expand to the counterparty's settled figure.
- **A year-rollover payable reads as overdue** - prevention: the projection carries the correct due year; recovery: the detail shows the year and day.

## Emotional experience and pacing

- **Before:** mild financial vigilance.
- **During:** orderly triage - each item is a clear decision with a known consequence.
- **After:** relief when the rail is short; resolve when it is not.
- **Peak and ending:** the peak is rescuing a lease or insurance cutoff on the last actionable day; the ending is the season close with no overdue items. Remove the anxiety of surprise deadlines.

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
- [ ] Urgency groups stay visible even when empty, and a long-horizon item is never dropped.
- [ ] The amount is labelled settled or estimated, and the counterparty is shown when the engine reports one.
- [ ] The empty state names the next known deadline instead of showing a blank card.

## Core dependencies (out of scope)

- Obligation kinds, amounts and due dates are engine finance state.
- The payable window and the named-deadline horizon are engine-owned; the UI displays whichever windows feed it.
- Lease, contract and RMA cutoff dates are engine simulation.
- If a long-horizon deadline never reaches the observation, that is an engine fix, not a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/islands/GameScreen.tsx` has no Deadline Rail; the only Guided deadline surface is the Journal's Deadlines tab, which slices to ten (`journal-panel.tsx:370`) and shows no enabling tool.
  - The Farm Office overview slices deadlines to six (`office-dialog.tsx:376`, `629-655`), and the Journal tab count is the full array length (`journal-panel.tsx:66`) while the list is truncated - silent undercount.
  - `observe-views.ts:4466-4470` drops obligations and scheduled items beyond three days (`NEAR_TERM_DEADLINE_DAYS`, line 34); a bill due in ten days is absent from the dashboard unless it is also a named deadline.
  - `observe-alerts.ts:272-287` stamps every obligation with the current year and computes `daysUntil` as `dueDay - day` with no rollover, so an obligation that falls early next year reads as overdue.
  - `evidence-lists.tsx:253-262` coerces a missing date to zero rather than showing "date not reported", so honesty is inverted for undated items.
  - `evidence-lists.tsx:295-303` calls the list "opening obligations carried by the farm state" without separating a bill from a lease notice from an insurance cutoff; kind is only a badge.
  - `src/_astro/src/game/suggestions.ts:312-319` creates "Review a deadline" with no `actionId`, so the nearest deadline cannot be acted on from the suggestion.
  - `src/_astro/src/components/game/finance-desk.tsx:68-82` renders a deadline as text with the raw tool name; there is no preview, detail or discharge flow.
  - No component renders a deadline's `severity` as a last-actionable-day state, and no calendar month grid or 60-day summary exists.
  - `get_upcoming_obligations` supports a 1-365 day horizon (`finance.ts:1010-1050`), but no UI exposes it; the dashboard is stuck on the 3-day window.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
