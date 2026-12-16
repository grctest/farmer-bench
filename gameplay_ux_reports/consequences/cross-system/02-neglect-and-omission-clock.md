# Neglect and omission clock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/02-neglect-and-omission-clock.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dashboard already puts due work, deadlines, care chips, withdrawal clocks, tank temperature, service hours and waste duties on screen, but it does not show compounding debt as a bounded band, does not say what a chore will fail to erase, and has no condition trend, owner-wellbeing chip on the board, or year-carry receipt for missed sessions.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/02-neglect-and-omission-clock.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 215 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every clock shows last done, due, overdue and the next consequence | gap holds | gap: a deadline row shows its kind, days and severity, but never last done, the due day or the next consequence - the Today board rows carry only a detail string [assertion: Error: expect(locator).toBeVisible() failed] |
| A single later chore does not erase accumulated neglect debt | gap holds | gap: no row states the debt a single chore will not erase, and no penalty band is shown as compounding - the care wizard preview never says which penalty the chore leaves behind; F1 also suppresses the vet penalty while tick reserves exist, and a missed milking costs 15% per session (cap 3) that a double session cannot recover [assertion: Error: expect(locator).toBeVisible() failed] |
| Repeating a chore or a fine is exactly-once and says so | UNEXPECTED FAIL | Error: the replay did not advance the clock again · expect(received).toBe(expected) // Object.is equality · Expected: "afternoon" · Received: "evening" (artifact: ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--344aa-s-exactly-once-and-says-so-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-008/consequences-cross-system--344aa-s-exactly-once-and-says-so-/error-context.md) |
| The nearest irreversible deadline stays visible on a busy day | verified | passed end to end |
| Clocks and debt survive the year boundary | gap holds | gap: no deadline row shows a carried clock or carried debt from a prior year, and the carryover card flattens entries into generic rows - gate 5 confirms care stamps, paused orders, machine hours and waste stamps use absolute ordinals [assertion: Error: expect(locator).toBeVisible() failed] |
| No countdown promises more time than the engine will give | gap holds | gap: the row shows daysUntil only, not the exact tick that posts the fine, so a countdown can say one day while a posting happens tonight [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears as a label; entity ids stay in a title | gap holds | gap: a deadline row prints the enabling tool name raw in an "Open <tool>" button [assertion: Error: the tool name "report_crop_loss" must not appear] |
| Quantities are bounded with unit chips and sensible defaults; every day count is… | gap holds | gap: no unscheduled clock says "not scheduled" in words - a clock with no due day is simply absent, and the day counts carry no unit chip [assertion: Error: expect(locator).toBeVisible() failed] |
| The confirm states the price, the clock it resets and the penalty it will not erase,… | gap holds | gap: the chore confirm states no price, no clock it resets and no penalty it will not erase - the receipt shows the outcome only [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled chore states its reason in text; a test names that the reason is visible and… | gap holds | gap: a disabled chore explains itself only through its title attribute - the reason is not written beside the button and no next action is offered in text [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the board has no horizontal overflow and keeps the nearest deadline visible;… | verified | passed end to end |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Repeating a chore or a fine is exactly-once and says so` fails before its gap marker: Error: the replay did not advance the clock again · expect(received).toBe(expected) // Object.is equality · Expected: "afternoon" · Received: "evening".



### Notes

- Replaying a repeated chore or fine advances the session phase (`afternoon` -> `evening`); the spec expects the clock not to advance on a replay.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Every clock visible with last done, due, overdue and the next consequence: feed, water, bedding, vet, milking, service, calibration, harvest window, waste pickup and owner rest.
- Compounding made legible: the penalty grows per missed day and is shown as a bound, not a mystery.
- No catch-up illusion: one later chore or a double milking does not erase accumulated health, grade or debt penalty.
- A named deadline and enabling action while the player can still act, with the nearest irreversible deadline always visible.
- Exactly-once: repeating a chore or a fine never double-heals or double-charges.
- Carry across the year: ages, missed sessions, service hours and unpaid fines survive the rollover.
- Kind, not shaming: the board teaches a rhythm; it does not scold.
- A due board with one row per clock (entity chip, task, last done, due day, overdue days, next consequence), clock segments on each entity, reserve cover, milk tank card, service card, window countdown, fine ledger, owner chip and a teaching empty state.
- Confirmations that state the price, the clock reset and the penalty not erased, ending in an in-dialog receipt with "Do another".
- Units and bounds on every quantity, with an unscheduled clock saying "not scheduled", never 0 days.
- Keyboard-complete board-to-confirm flow, icon-plus-text clock state, reduced motion, and a 360 px board that keeps the nearest deadline visible.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Today board of due work | yes | partial | partial | `farm-desk.tsx:44-173,453-571`; journal deadlines `journal-panel.tsx:544-642` |
| Nearest deadline always visible | yes | no | no | header pin `GameScreen.tsx:861-884`; `deadline-pin.ts:58-89` |
| Care strip per herd | partial | partial | no | `animals-desk.tsx:2135-2177`; projection `herd-plan.ts:77-137` |
| Milk tank / missed milkings | partial | partial | no | `dairy-desk.tsx:120-280`; `animals-desk.tsx:1032-1154` |
| Service / calibration card | partial | partial | no | `equipment-desk.tsx:1411-1475`; `machine-dossier.ts` |
| Waste pickup and fine ledger | partial | partial | no | `manure-desk.tsx:891-1017,1120-1135,1173-1232` |
| Owner wellbeing chip on the board | no | no | no | owner card lives in the People desk `people-desk.tsx:708-840` |
| Compounding penalty as a bounded band | partial | no | no | stocking penalty text `animals-desk.tsx:2443`; "fine per day not published" `manure-desk.tsx:996` |
| "What this chore will not erase" | no | no | no | `animal-care-wizard.tsx:67-91`; `action-dialog.tsx:694-730` |
| Condition trend | no | no | no | band gauge only `animals-desk.tsx:565-592`; `herd-plan.ts:614` |
| Exactly-once chore/fine | partial | partial | no | `ALREADY_TREATED` `language.ts:296`; dedupe `outcome-banner.tsx:355-364` |
| Year carry of debt/clocks | partial | partial | no | `finance-desk.tsx:1332-1437`; `carryover-plan.ts:166-212` |
| Sleep / boundary receipt | yes | n/a | no | `day-clock.tsx:84-120,127-266`; `farm-summary.tsx:381-392` |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The "Today board" is a merged Needs-you queue capped at six rows with the rest folded into a details element (`farm-desk.tsx:464-465,550-570`); rows carry no last-done, overdue-day or next-consequence columns, only a detail string.
- Care chips show due tasks and a due day but drop `blockedCapabilities` and `alternatives` context the projection already returns (`herd-plan.ts:132-133` vs `animals-desk.tsx:2135-2177`).
- No clock shows what the next consequence is in plain words; stocking is the only place with a stated per-day penalty (`animals-desk.tsx:2443`), and manure notices explicitly say fine-per-day is not published (`manure-desk.tsx:996`).
- The care wizard preview lists plan lines and warnings but never says which penalty the chore leaves behind (`animal-care-wizard.tsx:67-91`); the action dialog's "deal" has no neglect line (`action-dialog.tsx:694-730`).
- There is no condition trend anywhere - only a band gauge (`animals-desk.tsx:565-592`) - so "watch the trend turn flat" cannot be taught or seen.
- The owner chip is buried in the People desk (`people-desk.tsx:708-840`); the Today board never shows fatigue or slipping queued work.
- A missed milking appears as a count on the milking panel (`animals-desk.tsx:1101-1123`), but no card explains the grade hold or that a double session cannot recover it.
- An unscheduled clock is often simply absent rather than saying "not scheduled"; the Journal deadlines tab prints "date not published" only when a deadline row exists (`journal-panel.tsx:586-596`).
- Fines are only shown as the last eight ledger postings inside the manure desk (`manure-desk.tsx:895-900,1120-1135`); there is no farm-wide fine ledger with due event, day and cap.
- The confirm dialogs state cost but not the clock they reset; the receipt stage shows the outcome, not "clock reset to day N, penalty changed by X, debt remaining".
- The year-boundary display flattens carryover into generic rows (`carryover-plan.ts:166-186`) and does not name missed sessions or unpaid fines as such.
- Deadline severity and "late" are shown, but the exact tick that posts a fine is not, so a countdown can say one day while a posting happens tonight (the trust risk the prompt names).

## Proposed UX

- **Today board as a clock table:** columns Entity, Task, Last done, Due, Overdue, Next consequence, Action. Amber for due today, red for overdue, muted for "not scheduled"; rows grouped by entity and ranked by nearest irreversible deadline.
- **Deadline floor:** a sticky row at the top of the board and in the HUD pin showing the nearest irreversible deadline with its exact posting phase ("posts at tonight's Night tick").
- **Clock strip on each entity:** small labelled segments (feed, water, bedding, vet, milk, service, calibration) each with state words, not colour alone.
- **Confirm sheet for a chore:** "Feed herd H-2 - $40, 2 h. Resets: feed clock to day 214. Does NOT erase: 3 days of condition loss, the $120 accrued fine." Then a receipt: "Clock reset to day 214 · condition penalty still -2 pts · fine $120 remains", with "Do another".
- **Penalty band:** show "condition -2 pts/day, capped at -15" or "fine $30/day until the $300 cap" as a bounded estimate with the cap labelled, and a link to the fine ledger rows.
- **Condition trend:** a small sparkline on the herd card with a band and the words "falling / flat / rising", so recovery is visible after care.
- **Owner chip on the board:** fatigue band, sleep debt and "queued work slipping" with a Rest verb that opens the sleep dialog.
- **Milk card:** sessions due/done/missed, "a missed session stays missed", tank temperature against safe max, grade hold and dump notice.
- **Fine ledger:** every accrued fine with due event, day, amount and cap, never one lump sum.
- **Year boundary:** a card that names carried ages, missed sessions, service hours and unpaid fines, with the cap applied.
- **Empty state:** "Nothing is due yet. Clocks start when you own an animal, machine, field or contract."

## Data and server needs

- Farm-wide fine postings with due event and cap; today only the ledger entries are filtered inside `manure-desk.tsx:895-900` from `desks.ledger.postings`.
- Per-clock last-done, due, overdue and next-consequence fields in `readiness.herdCare` or the herd projection; `herdCareRows` already reads due, dueDay, neglected and enablingTool (`herd-plan.ts:99-137`), but there is no last-done or next-consequence.
- A bounded penalty band per clock (per-day rate plus cap) from the engine, not a UI computation.
- Owner fatigue and slip risk in the top-level context, not only inside the People desk slice (`people-desk.tsx:708-840`).
- Missed milking sessions and their grade hold in the dairy projection (`dairy-plan.ts:133,269-330`).
- Carryover entries keyed to their source consequence (`carryover-plan.ts`).
- The exact posting tick/time for each deadline in `deadlines` so the countdown cannot promise more time than the engine gives (`journal-panel.tsx:569-632` reads `daysUntil` only).

## Accessibility

- Keyboard: Today board -> row -> action -> confirm, with stable row order between visits and Escape returning focus to the same row.
- Clock state is icon plus text plus day count; colour is redundant.
- Numbers carry units (days, hours, kg, L, dollars) in tabular figures.
- Reduced motion: the clock ring becomes a text countdown and the overdue badge does not pulse.
- Plain copy for withdrawal, SCC, calibration and coverage with first-use tooltips.
- At 360 px the board becomes one card per clock, clock segments wrap, action buttons are 44 px, and the confirm dialog is axe-clean.

## Player mental model and learnability

- **Prerequisites:** living things and machines need recurring care, and a missed task has a consequence that can grow.
- **Likely misconception:** "I can catch up with a double chore tomorrow." The correction: a double milking does not recover a skipped session, and one feed does not erase days of neglect debt.
- **First success:** clearing a herd's due board in one day and watching the condition trend turn flat.
- **Teaching order:** feed and water -> bedding -> milking -> service -> window -> waste -> owner rest -> year carryover.
- **Safe practice:** practice mode with accelerated clocks; every chore is previewed and every penalty bounded.

## Usability risks

- **The due board becomes a wall of red** - prevention: group by entity and rank by nearest irreversible deadline; recovery: desk and severity filters keep one decision at a time.
- **A chore is assumed to clear the penalty** - prevention: the confirm names what will not be erased; recovery: the entity record shows the remaining debt.
- **A missed milking is thought recoverable by a double session** - prevention: "sessions missed", not "milk owed"; recovery: the tank card explains the grade hold.
- **Trust risk: the countdown says one day but the fine posts tonight** - prevention: show the exact tick and time of the next posting; recovery: the fine ledger shows the posted day.
- **A clock with no due day is read as on time** - prevention: "not scheduled" in words, never blank or 0; recovery: the entity card names what starts the schedule.

## Emotional experience and pacing

- **Before:** calm routine, with a glance at the board.
- **During:** rising tension as one row turns amber and then red while other work demands attention.
- **After:** relief when the board clears; honest weight when a window is already lost.
- **Peak and ending:** the peak is bringing a neglected herd back to a flat condition trend; the ending is a carried debt the player chose to accept. Remove shame without removing consequence.

## Juice and feedback moments

- **Clock turns amber** (level 1): one segment fills with a quiet tone; reduced motion: static segment and day count; sound: none.
- **Chore completes** (level 2): the clock resets and the row leaves the board with a small check; reduced motion: instant removal; sound: one soft farm chime, opt-in.
- **Herd recovers** (level 3): the condition trend flips to rising after a run of care; reduced motion: final trend arrow; sound: a warm low note, opt-in.
- **Tank dump** (level 2): the milk card settles on the dump result with the lost litres shown; reduced motion: static result; sound: one muted pour, opt-in.

## Open questions

- How many clocks can a student track before the board should switch to a calendar?
- Should overdue penalties be shown as an exact number or as a bounded band?
- Does the player learn faster when the consequence appears before the first miss or after it?
- Is the owner chip more useful on the Today board or in the sleep dialog?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every clock shows last done, due, overdue and the next consequence.
- [ ] A single later chore does not erase accumulated neglect debt.
- [ ] Repeating a chore or a fine is exactly-once and says so.
- [ ] The nearest irreversible deadline stays visible on a busy day.
- [ ] Clocks and debt survive the year boundary.
- [ ] No countdown promises more time than the engine will give.
- [ ] No raw tool name, JSON or id appears as a label; entity ids stay in a title.
- [ ] Quantities are bounded with unit chips and sensible defaults; day counts are tabular and an unscheduled clock says so.
- [ ] The confirm states price, the clock it resets and the penalty it will not erase, and ends in an in-dialog receipt.
- [ ] A disabled chore states its reason in text; a test names the visible reason and the next action.
- [ ] At 360 px the board has no horizontal overflow and keeps the nearest deadline visible; axe is clean with the confirm open.

## Core dependencies (out of scope)

- Care cadences, service intervals, tank limits, mortality and fine caps are engine constants and models; the UI reads them.
- Crew and machine capacity are scheduler truth; the board displays slots and blockers.
- Window coverage and void factors are engine calculations; the UI shows them as labelled estimates until harvest settles.
- The owner fatigue model is engine calibration; the chip displays it without inventing a recovery rate.
