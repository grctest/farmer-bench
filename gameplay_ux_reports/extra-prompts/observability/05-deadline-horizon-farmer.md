# Deadline rail and horizon - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/05-deadline-horizon-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the observation publishes near-term payables, named lease, insurance and contract deadlines inside a 60-day horizon and the RMA cutoff, and the HUD badge, Farm Desk queue, Journal deadlines tab and Finance obligations list render them with engine days-remaining and enabling tools; but there is no urgency-grouped rail, no separated long horizon, no last-actionable-day label, no reminder or window control, and named deadlines more than a week late are dropped.

## What the prompt asks for

- **Show every horizon**: the short payable window and the much longer named-deadline horizon appear together, and the long ones are never dropped.
- **Arrive in time**: a lease notice or RMA cutoff appears well before its action deadline, not after the window closed.
- **Name the action**: each deadline carries the tool or step that discharges it.
- **Group by urgency**: due now, soon and on the horizon are visually distinct without hiding the distant items.
- **Update after discharge**: once an obligation is paid or renewed, the rail reflects it.
- **Stay honest**: an obligation the engine does not date reads "date not reported", never an invented day.
- A Deadline Rail on the farm desk, a calendar view, an obligation detail sheet and a "next 60 days" summary, with journal lines when a deadline is added, paid or missed.
- A severe banner when a deadline is inside its last actionable day.
- A window selector (short payable / named deadlines / both) and a sort-by-due-day control in Manual.
- Pay, renew, renegotiate and dismiss-with-reason actions with a preview of cash impact and the consequence of missing it.
- An in-dialog receipt for a payment or renegotiation, with the rail item updating on the same screen.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Both horizons shown together | partial | partial | no | Near-term payables (<= 3 d), named deadlines (<= 60 d) and the RMA cutoff are merged (`observe-views.ts:5136-5160`); the UI renders one flat list (`finance-desk.tsx:1544-1600`) |
| Long-horizon items never dropped | partial | partial | no | Named deadlines are filtered to `daysUntil >= -7` (`observe-views.ts:5131-5134`), so a missed notice disappears after a week; the 60-day cap also hides later items |
| Arrive before the action deadline | partial | partial | no | Named deadlines come from lease, insurance and contract state (`observe-alerts.ts:692-786`); the UI has no lead-time or notice-period explanation |
| Name the action | partial | partial | no | Enabling tool is a raw mono chip or an action button when the catalog has one (`finance-desk.tsx:1584-1600`); the Farm Desk row hides it when unavailable (`farm-desk.tsx:531-545`) |
| Group by urgency | partial | no | no | Client severity badges (`finance-plan.ts:951-957`) on a sorted flat list; the calendar strip is day markers only (`finance-desk.tsx:1640-1648`) |
| Update after discharge | partial | partial | no | Context refreshes after the turn (`GameScreen.tsx:245-254`); the rail item does not update in place on the receipt screen |
| Honest undated values | partial | partial | no | "date not published" / "undated" in the Journal and Obligations (`journal-panel.tsx:594-596`; `finance-desk.tsx:1565-1580`); `DeadlineObservation` itself always carries a due day (`observe.ts:2089-2110`) |
| Deadline rail on the farm desk | no | no | no | Only a nearest-deadline HUD badge (`GameScreen.tsx:861-884`) and queue rows (`farm-desk.tsx:90-120`) |
| Urgency groups visible even when empty | no | no | no | No group headings exist |
| Obligation detail with consequence | partial | partial | no | Row shows kind, days, amount, due Y/day and action (`finance-desk.tsx:1544-1600`); no consequence of missing it |
| Contract card with notice period | partial | partial | no | Lease notice and renewal deadlines exist (`observe-alerts.ts:769-786`); the lease status read is `get_lease_status` (`action-catalog.ts:1417-1421`) |
| Insurance card with what lapses | partial | no | no | RMA sales-closing, acreage, premium and Dec 10 cutoff deadlines exist (`observe-alerts.ts:692-720`); no card explains what lapses |
| Calendar month grid | no | no | no | `CalendarStrip` is a row of day markers (`finance-desk.tsx:1640-1648`; `finance-plan.ts:742-803`) |
| Empty state with the next known | no | no | no | "No deadlines reported." (`finance-desk.tsx:1546-1548`) |
| Pay / renew / renegotiate | partial | partial | no | Action buttons when a matching action is available (`finance-desk.tsx:1584-1600`); lease renewal wizard and lease actions exist (`action-catalog.ts:1417-1451`) |
| Window selector short / long / both | no | no | no | No control; the engine decides what is in the list |
| Reminder days before | no | no | no | No reminder tool or field |
| 60-day summary | partial | no | no | The obligations list is effectively it, unlabelled |
| In-dialog receipt with the item checked off | partial | partial | no | Generic receipt stage (`action-dialog.tsx:883-960`); no rail item on the same screen |
| Missed deadline stays visible | partial | partial | no | Late payables stay (no lower bound); named deadlines vanish after -7 days (`observe-views.ts:5131-5134`) |
| Severe banner on the last actionable day | no | no | no | HUD badge turns destructive at <= 7 days (`GameScreen.tsx:861-884`); no last-day banner |
| AI job view of each deadline | no | no | no | Run detail lists tool names only (`RunDetail.tsx:667-668`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- Named deadlines older than seven days late are filtered out (`observe-views.ts:5131-5134`), contradicting "a missed deadline stays on the rail ... never deleted"; only the near-term payables keep late items.
- There is no urgency-grouped rail: the Obligations panel is one sorted list with client-side severity badges (`finance-desk.tsx:1544-1600`, `finance-plan.ts:951-957`), and the HUD shows only the single nearest deadline (`GameScreen.tsx:861-884`).
- The long-horizon group is not separated from payables, so a lease notice due in 55 days sits beside a bill due tomorrow with no visual distinction (`observe-views.ts:5136-5160`).
- There is no last-actionable-day label or severe banner; the closest is the destructive badge under 7 days (`GameScreen.tsx:861-884`).
- No reminder control and no window selector; `get_finance` and the obligations list expose no such inputs (`action-catalog.ts:1417-1451`).
- No month-grid calendar; the finance calendar is a day-marker strip (`finance-desk.tsx:1640-1648`).
- No obligation detail sheet: the row has no counterparty, no consequence of missing, and no estimate label (`finance-desk.tsx:1544-1600`).
- No insurance card explaining what lapses at the RMA cutoff, even though the cutoff row exists (`observe-alerts.ts:715-720`).
- The empty state is "No deadlines reported." with no next known deadline (`finance-desk.tsx:1546-1548`).
- The receipt is generic: it does not check off the rail item on the same screen (`action-dialog.tsx:883-960`).
- The AI job view has no per-deadline list with kind, horizon, source window and action, and no flag for a deadline that entered its final day (`RunDetail.tsx:667-668`).

## Proposed UX

- **Deadline rail on the Farm Desk**, above the Needs-you queue: a horizontal strip of the next items, each with a kind icon, a human name, the day and "in 12 d" or "2 d late"; the rail is the farm's long memory, not a badge.
- **Urgency groups as headings**: "Due now", "This week", "Next 60 days" - all three always visible, each with its count, even at zero, so the horizon never silently empties.
- **Last actionable day**: an item inside its final day gains a distinct label ("last day to act") and a calm emphasis, not a flashing warning.
- **Obligation detail sheet**: amount with units and an estimate tag when projected, due day, counterparty, what happens if missed, the enabling action, and a reminder control (1 to days remaining, default 7, never edits the due day).
- **Window selector**: short payables / named deadlines / both, defaulting to both, so a player can focus without losing the horizon.
- **Contract and insurance cards**: named dates with the renewal action and the notice period in plain words; the RMA card says what lapses and how to renew.
- **Calendar view**: a month grid whose dots open the same detail sheet.
- **Missed items**: stay as overdue with the penalty and the recovery path, never deleted.
- **Empty state**: "No deadlines in the next 60 days. Next known: lease renewal, day 310."
- **Receipt**: a payment ends with amount, method, due day discharged, cash before -> after, and the rail item checked off on the same screen.
- **Primary flow**: see the rail -> open an item -> read the consequence -> choose pay, renew or renegotiate -> preview cash impact -> confirm -> receipt and the rail closes the gap.

## Data and server needs

- Keep named deadlines past their window in a separate overdue bucket (or remove the -7 day filter) so a missed notice remains visible (`observe-views.ts:5131-5134`).
- Add to `DeadlineObservation` (`observe.ts:2089-2110`): a kind family (`payable | notice | cutoff`), `noticePeriodDays`, `lastActionableDay`, `consequence` copy, `counterparty`, and an `estimated` flag for any projected amount.
- Add reminder state: either an engine field bounded below the due day or a client reminder store clearly labelled as a reminder only.
- Add a `window` query to the deadline projection so the rail can switch short / named / both without losing items.
- Project contract and insurance detail for their cards (what lapses, renewal action, notice period).
- Add in-place discharge state (paid/renewed on day N) so the rail item can check off on the receipt screen.
- Add per-deadline metadata to the AI run log (kind, horizon, source window, enabling action, entered-final-day flag).
- Keep obligation kinds, amounts and due dates engine-owned; the UI displays whichever windows feed it.

## Accessibility

- The rail is a horizontal list navigable with arrows; Enter opens the sheet, Escape closes it and returns focus to the rail item; the urgency groups are headings a screen reader can jump between.
- Urgency uses icon, label and day count, never colour alone; a late item says "late" in words.
- Money and dates use tabular figures with the farm's currency unit.
- 360 px: the rail becomes a vertical list and the calendar grid scrolls within itself, with no page overflow; rail items and sheet buttons are 44 px; axe clean with the sheet open.
- Reduced motion removes the rail's slide; groups update in place.
- Plain words for "payable", "RMA cutoff" and "notice period", each explained on first use.
- An item's accessible name includes its kind, name, day and days remaining as shown ("Lease notice - day 210 - 12 days left").

## Player mental model and learnability

- **Prerequisites:** bills and contracts exist and some have deadlines.
- **Likely misconception:** "If it is not on the rail, it is not due." The 60-day summary and calendar must teach that the rail is a horizon, not a complete ledger.
- **First success:** paying a bill before its last day and seeing the rail clear.
- **Teaching order:** next payable -> urgency groups -> lease notice -> insurance cutoff -> renegotiation -> calendar.
- **Safe practice:** practice mode with a seeded obligation set; reminders and window changes are free.

## Usability risks

- **A long-horizon deadline is missing** - prevention: the named-deadline horizon is a separate, always-visible group; recovery: the calendar and the detail show the underlying contract date.
- **A deadline appears after the action window** - prevention: the rail shows the last actionable day distinctly; recovery: the overdue state names the penalty and the recovery path.
- **The player misreads a notice as a bill** - prevention: kind icons and plain labels separate payable, notice and cutoff; recovery: the detail explains the difference.
- **Trust risk: estimated amounts look exact** - prevention: estimate labels and a calculation tooltip; recovery: expand to the counterparty's settled figure.
- **An obligation with no date disappears** - prevention: it sits on the rail as "date not reported" with the contract link; recovery: the contract card shows the last known terms and a report action.
- **The pay button is disabled by cash with no explanation** - prevention: the shortfall is printed beside the button with cash on hand and the estimated amount, plus the nearest cover actions; recovery: those actions are one tap away.

## Emotional experience and pacing

- **Before:** mild financial vigilance.
- **During:** orderly triage - each item is a clear decision with a known consequence.
- **After:** relief when the rail is short; resolve when it is not.
- **Peak and ending:** the peak is rescuing a lease or insurance cutoff on its last actionable day; the ending is the season close with no overdue items. Remove the anxiety of surprise deadlines.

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
