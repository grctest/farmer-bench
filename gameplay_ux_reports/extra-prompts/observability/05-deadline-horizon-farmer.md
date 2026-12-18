# Deadline rail and horizon - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/05-deadline-horizon-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the server publishes a merged deadline set with engine-computed days-remaining, due day/year, amount and enabling tool, and the Finance desk renders an "Obligations" list with client severity badges plus an inline action button, while the HUD pins the nearest deadline and the Farm Desk queues deadlines and notices (`src/_astro/src/components/game/finance-desk.tsx:847-852,1679-1744`; `src/_astro/src/game/finance-plan.ts:931-1021`). But there is no urgency-grouped rail, no separated named-deadline horizon, no last-actionable-day label, no reminder or window selector, no month-grid calendar, no contract/insurance explanation cards, and no in-place discharge on the receipt. A notable re-audit finding is that the engine clamps missed named deadlines to a seven-day lateness floor rather than dropping them, so a long-overdue notice reads "7d late" - the item survives but its true lateness is hidden.

## What the prompt asks for

- **Show every horizon** - the short payable window and the much longer named-deadline horizon appear together, and long ones are never dropped.
- **Arrive in time** - a lease notice or the RMA cutoff appears well before its action deadline.
- **Name the action** - each deadline carries the tool or step that discharges it.
- **Group by urgency** - due now, soon and on the horizon are visually distinct without hiding distant items.
- **Update after discharge** - once paid or renewed, the rail reflects it.
- **Stay honest** - an obligation the engine does not date reads "date not reported", never an invented day.
- A Deadline Rail on the farm desk, a calendar view, an obligation detail sheet and a "next 60 days" summary, with journal lines when a deadline is added, paid or missed.
- A severe banner when a deadline is inside its last actionable day.
- A window selector (short payable / named deadlines / both) and a sort-by-due-day control in Manual.
- Pay, renew, renegotiate and dismiss-with-reason, with a preview of cash impact and the consequence of missing it.
- An in-dialog receipt for payment or renegotiation, with the rail item updating on the same screen.

## Current UX support

Legend: yes = a working player-facing surface exists for this; partial = published data or a generic list exists but not the described experience; no = nothing renders it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Both horizons shown together | partial | partial | no | Payables and named deadlines arrive merged in `context.deadlines` and render as one flat list (`src/_astro/src/components/game/finance-desk.tsx:847-852,1687-1744`) |
| Long-horizon items never dropped | partial | partial | no | Named items arrive capped at the engine horizon with lateness floored at seven days; the UI can only render what it receives (`src/_astro/src/components/game/finance-desk.tsx:1687-1744`) |
| Arrive before the action deadline | partial | partial | no | Deadlines carry kind, days, amount and tool (`src/_astro/src/components/game/finance-desk.tsx:86-101`); no lead-time or notice-period copy exists |
| Name the action | partial | partial | no | A raw tool chip or an inline action button when a matching action is available (`src/_astro/src/components/game/finance-desk.tsx:1722-1742`) |
| Group by urgency | partial | no | no | Client-side severity badges on a sorted flat list (`src/_astro/src/game/finance-plan.ts:945-959,1014-1020`); no group headings |
| Update after discharge | partial | partial | no | Context is refreshed after the turn (`src/_astro/src/islands/GameScreen.tsx:632`), not updated in place on the receipt screen |
| Honest undated values | yes | yes | no | "undated" and "due date not published" are rendered rather than a guessed day (`src/_astro/src/components/game/finance-desk.tsx:1702-1720`; `src/_astro/src/components/game/journal-panel.tsx:810-850`) |
| Deadline rail on the farm desk | partial | no | no | Nearest-deadline HUD badge (`src/_astro/src/islands/GameScreen.tsx:864-884`) and queue rows (`src/_astro/src/components/game/farm-desk.tsx:93-123,166-176`) |
| Urgency groups visible even when empty | no | no | no | No group headings exist in the Obligations panel (`src/_astro/src/components/game/finance-desk.tsx:1679-1744`) |
| Obligation detail with consequence | partial | partial | no | Row shows kind, days, amount, due Y/day and action, but no counterparty or consequence of missing (`src/_astro/src/components/game/finance-desk.tsx:1687-1744`) |
| Contract card with notice period | partial | partial | no | Named deadline kinds reach the list (`src/_astro/src/game/finance-plan.ts:994-995`); no notice-period explanation or renewal card |
| Insurance card with what lapses | partial | no | no | The RMA cutoff reaches the flat deadline list, but no card explains what lapses (`src/_astro/src/components/game/finance-desk.tsx:1687-1744`) |
| Calendar month grid | no | no | no | The finance calendar is a `CalendarStrip` of day markers (`src/_astro/src/components/game/finance-desk.tsx:1775-1788`) |
| Empty state with the next known | partial | no | no | "No deadlines reported." with no next known item (`src/_astro/src/components/game/finance-desk.tsx:1679-1682`) |
| Pay / renew / renegotiate | partial | partial | no | Inline action button when the catalog has a matching action (`src/_astro/src/components/game/finance-desk.tsx:1729-1742`) |
| Window selector short / long / both | no | no | no | No control; the engine decides which deadlines reach the view (`src/_astro/src/game/finance-plan.ts:967-1021`) |
| Reminder days before | no | no | no | No reminder field in the Obligations panel or deadline detail |
| 60-day summary | partial | no | no | The Obligations list is effectively it, unlabelled (`src/_astro/src/components/game/finance-desk.tsx:1679-1744`) |
| Severe banner on the last actionable day | no | no | no | HUD badge turns destructive at <= 7 days (`src/_astro/src/islands/GameScreen.tsx:864-871`); no last-day label or banner |
| In-dialog receipt with item checked off | partial | partial | no | Generic receipt with cash before/after (`src/_astro/src/components/game/action-dialog.tsx:984-1022,1043-1070`); no rail item on that screen |
| Missed deadline stays visible | partial | partial | no | The list renders negative days as "N d late" (`src/_astro/src/components/game/finance-desk.tsx:1702-1707`); named lateness is floored before the UI sees it |
| AI job view of each deadline | no | no | no | `RunDetail` shows logs, day logs and catalog provenance only (`src/_astro/src/islands/RunDetail.tsx:603-632`); `droppedDeadlineAlertIds` is published at `src/_elysia/app/src/protocol.ts:639` but has no deadline view |

## Gaps

- There is no urgency-grouped rail: the Obligations panel is one sorted list with client severity badges (`src/_astro/src/components/game/finance-desk.tsx:1687-1744`; `src/_astro/src/game/finance-plan.ts:945-959`), and the HUD shows only the single nearest deadline (`src/_astro/src/islands/GameScreen.tsx:864-884`).
- The long-horizon group is not separated from payables, so a notice due in 55 days sits beside a bill due tomorrow with no visual distinction; both come from the same flat `context.deadlines` array (`src/_astro/src/components/game/finance-desk.tsx:847-852`).
- Missed named deadlines are floored at seven days of lateness before they reach the view and marked overdue, so the rail cannot report true lateness - a trust problem once the player relies on it. The UI renders "N d late" faithfully (`src/_astro/src/components/game/finance-desk.tsx:1702-1707`) but N is a floor, not a measurement.
- There is no last-actionable-day label or severe banner; the closest is the destructive badge under seven days (`src/_astro/src/islands/GameScreen.tsx:864-871`), which is a threshold, not a "today is your last day" statement.
- No reminder control and no window selector exist; `obligationRows` exposes only kind, days, due day/year, amount, tool and an inline action (`src/_astro/src/game/finance-plan.ts:931-943`).
- No month-grid calendar; the finance calendar is a day-marker strip (`src/_astro/src/components/game/finance-desk.tsx:1775-1788`).
- No obligation detail sheet: the row has no counterparty, no consequence of missing and no estimate label; the amount is always treated as settled (`src/_astro/src/components/game/finance-desk.tsx:1709-1714`).
- No contract or insurance card explains notice periods or what lapses at the RMA cutoff, even though the cutoff reaches the flat deadline list (`src/_astro/src/components/game/finance-desk.tsx:1687-1744`).
- The empty state is "No deadlines reported." with no next known deadline (`src/_astro/src/components/game/finance-desk.tsx:1679-1682`).
- The receipt is generic and does not check off the rail item on the same screen (`src/_astro/src/components/game/action-dialog.tsx:1043-1070`).
- The AI cockpit has no per-deadline list with kind, horizon, source window, enabling action and a final-day flag; `RunDetail` is an evidence view of logs, not an operator rail (`src/_astro/src/islands/RunDetail.tsx:603-632`).

## Proposed UX

Reuse the Farm Desk, Finance desk, journal/inbox, action dialog, schema-driven forms, suggestions, plan queue and entity pickers. The rail is a new arrangement of existing panels, not a new desk.

- **Deadline rail on the Farm Desk**, above the Needs-you queue: a horizontal strip of the next items, each with a kind icon, a human name, the day and "in 12 d" or "2 d late". It is the farm's long memory, not a single badge; the nearest-deadline HUD chip becomes its compact entry point.
- **Urgency groups as real headings**: "Due now", "This week", "Next 60 days" - all three always visible with counts, even at zero, so the horizon never silently empties. "Next 60 days" is the named-deadline horizon, separated from payables.
- **Last actionable day**: an item inside its final day gains a distinct label ("last day to act") and a calm emphasis, not a flashing warning; a severe banner appears only there.
- **Obligation detail sheet**: amount with the farm's currency unit and an estimate tag when projected, due day, counterparty, what happens if missed, the enabling action as a human label, and a reminder control (1 to days remaining, default 7) that never edits the due day.
- **Window selector**: short payables / named deadlines / both, defaulting to both, in the Finance desk toolbar next to a sort-by-due-day control.
- **Contract and insurance cards**: named dates with the renewal action and the notice period in plain words; the RMA card says what lapses and how to renew, so "RMA cutoff" is not jargon on first use.
- **Calendar view**: upgrade the existing `CalendarStrip` markers into a month grid whose dots open the same detail sheet, scrolling within itself at narrow widths.
- **Missed items**: stay as overdue with the penalty and the recovery path, never deleted; when the engine only publishes a floored lateness, the sheet says "at least 7 days late - exact date not reported" rather than implying precision.
- **Empty state**: "No deadlines in the next 60 days. Next known: lease renewal, day 310."
- **Receipt**: a payment ends with amount, method, due day discharged, cash before -> after, and the rail item checked off on that same screen; a renegotiation receipts the new term and due day.
- **AI cockpit**: a sober table - kind, horizon, source window, day, enabling action, final-day flag, and a row flagged when a deadline entered the view on its last day. Level 0-1 only.
- **Primary flow** - see the rail -> open an item -> read the consequence -> choose pay, renew or renegotiate -> preview cash impact -> confirm -> receipt and the rail closes the gap.

## Data and server needs

- Keep named deadlines past their window in a distinct overdue bucket, and stop flooring lateness at seven days where a true date exists; this is an engine projection fix, not a UI estimate. The frontend can only render the days value it is served (`src/_astro/src/components/game/finance-desk.tsx:1687-1744`).
- Add to the served deadline view: a kind family (`payable | notice | cutoff`), `noticePeriodDays`, `lastActionableDay`, `consequence` copy, `counterparty` and an `estimated` flag for projected amounts. `horizonDays` already exists in the protocol (`src/_elysia/app/src/protocol.ts:1089,1328,2668`) and can anchor the "next 60 days" grouping.
- Add reminder state: an engine field bounded below the due day or a clearly labelled client-only reminder store.
- Add a `window` selector to the deadline projection so the rail can switch short / named / both without losing items; keep `droppedDeadlineAlertIds` (`src/_elysia/app/src/protocol.ts:639`) visible as an honest "some deadlines were not published" note rather than a silent omission.
- Project contract and insurance detail (what lapses, renewal action, notice period) for their cards.
- Add in-place discharge state (paid/renewed on day N) so the rail item checks off on the receipt screen, and per-deadline metadata in the AI run view.
- Keep obligation kinds, amounts and due dates engine-owned; no seed, personal data or raw identifiers in any projection.

## Accessibility

- The rail is a keyboard list navigable with arrows; Enter opens the sheet, Escape closes it and returns focus; urgency groups are headings a screen reader can jump between.
- Urgency uses icon, label and day count, never colour alone; a late item says "late" in words.
- Money and dates use tabular figures with the farm's currency unit.
- 360 px: the rail becomes a vertical list and the calendar grid scrolls within itself, with no page overflow; rail items and sheet buttons are 44 px; axe is clean with the sheet open.
- Reduced motion removes the rail slide; groups update in place.
- Plain words for "payable", "RMA cutoff" and "notice period", each explained on first use.
- An item's accessible name includes its kind, name, day and days remaining as shown ("Lease notice - day 210 - 12 days left"), and never a raw kind code.

## Player mental model and learnability

- **Prerequisites:** bills and contracts exist and some have deadlines.
- **Likely misconception:** "If it is not on the rail, it is not due." The 60-day group and calendar teach that the rail is a horizon, not a complete ledger.
- **First success:** paying a bill before its last day and seeing the rail clear.
- **Teaching order:** next payable -> urgency groups -> lease notice -> insurance cutoff -> renegotiation -> calendar.
- **Safe practice:** practice mode with a seeded obligation set; reminders and window changes are free.

## Usability risks

- **A long-horizon deadline is missing** - prevention: the named-deadline horizon is a separate, always-visible group; recovery: the calendar and the detail show the underlying contract date.
- **A deadline appears after the action window** - prevention: the rail shows the last actionable day distinctly; recovery: the overdue state names the penalty and the recovery path.
- **The player misreads a notice as a bill** - prevention: kind icons and plain labels separate payable, notice and cutoff; recovery: the detail explains the difference.
- **Trust risk: estimated amounts and floored lateness look exact** - prevention: estimate labels, a calculation tooltip and "at least 7 days late - exact date not reported" when the engine floors lateness; recovery: expand to the counterparty's settled figure and the contract date.
- **An obligation with no date disappears from the rail** - prevention: it sits in the rail as "date not reported" with the contract link; recovery: the contract card shows the last known terms and a report action.
- **The pay button is disabled by cash with no explanation** - prevention: print the shortfall beside the button with cash on hand and the estimated amount, and list the nearest cover actions; recovery: those actions are one tap away.

## Emotional experience and pacing

- **Before:** mild financial vigilance.
- **During:** orderly triage - each item is a clear decision with a known consequence.
- **After:** relief when the rail is short; resolve when it is not.
- **Peak and ending:** the peak is rescuing a lease or insurance cutoff on its last actionable day; the ending is the season close with no overdue items. Remove the anxiety of surprise deadlines.

## Juice and feedback moments

Guided Farm uses level 2 for routine rail changes and reserves level 3 for a rare season-close milestone; Manual stays at level 1; the AI deadline table is level 0.

- **Deadline discharged** (level 2): the item checks off and the rail closes the gap; reduced motion: instant removal; sound: soft stamp, opt-in.
- **Last actionable day** (level 2): the item gains a distinct label and a calm pulse; reduced motion: label only; sound: none.
- **Season closes with no overdue** (level 3, earned): the calendar folds into a clean summary; reduced motion: static summary; sound: quiet chime, opt-in. Manual and cockpit show the same summary at level 1 and 0.

## Open questions

- Is 60 days the right horizon for a lease notice, or should each contract carry its own lead time?
- Should the rail show money due first, or the nearest day first?
- How much of the RMA insurance idea do students understand without a finance lesson?
- If the engine floors lateness at seven days, should the UI ever show a precise "N days late", or always defer to the contract date?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The rail shows both the short payable window and the long named-deadline horizon without dropping the long ones.
- [ ] A lease notice and the RMA cutoff appear well before their action deadline in a seeded run.
- [ ] Every deadline names the human-readable action that discharges it.
- [ ] Discharging an obligation updates the rail and the cash figure on the same screen.
- [ ] An obligation with no engine date reads "date not reported" instead of a guessed day.
- [ ] A missed deadline remains visible with its consequence and recovery action, and floored lateness is labelled as a floor.
- [ ] Paying, renewing or renegotiating ends in an in-dialog receipt and the rail item updates on that screen.
- [ ] Amounts are bounded by the outstanding balance, unit-labelled and defaulted; days remaining derive from the due day; "date not reported" is never shown as a day.
- [ ] At 360 px the rail stacks into a list with no page overflow, targets are 44 px, and axe is clean with the sheet open.
- [ ] A test names the horizon: a lease notice seeded well before its deadline appears in the long group, and missing the last actionable day leaves an overdue item rather than deleting it.

## Core dependencies (out of scope)

- Obligation kinds, amounts and due dates are engine finance state.
- The payable window and the named-deadline horizon are engine-owned; the UI displays whichever windows feed it.
- Lease, contract and RMA cutoff dates are engine simulation, including the injected Dec 10 cutoff and the horizon filter.
- The seven-day floor on overdue named deadlines is engine arithmetic; the UI must not reconstruct a truer date from a guess. A real "N days late" needs an engine change.
- Notice periods, consequence copy and counterparty detail must be published by the engine before the detail sheet can show them.
- If a long-horizon deadline never reaches the observation, that is an engine fix, not a UI estimate.
