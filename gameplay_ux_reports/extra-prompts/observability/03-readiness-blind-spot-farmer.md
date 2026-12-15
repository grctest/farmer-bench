# Herd and crew readiness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/03-readiness-blind-spot-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine publishes per-herd care rows with due reasons, a derived due day, an enabling tool and blocked capabilities with alternatives, and the Animals desk renders them as chips while crew readiness reaches the Crew tab; but due days have no year or days-remaining, alternatives are raw strings, and there is no chore queue, day-ahead preview, snooze, neglect consequence preview or herd-care chip on the Farm Desk.

## What the prompt asks for

- **Name the chore**: every readiness state says what is due in plain language - feed, water, vet check, hoof trim, shearing - not "busy" or "neglected".
- **Name the day**: each due chore carries the day it is due and how many days remain.
- **Name the tool**: each due chore names the tool or capability that satisfies it before the player commits.
- **Offer an alternative**: when a capability is blocked, readiness names a usable alternative instead of a dead end.
- **Mirror the detail**: crew readiness carries the same specificity as herd readiness.
- **Close the loop**: after the chore, readiness updates so the player sees it resolved.
- **Teach care**: the player learns each species' care rhythm by doing.
- A herd care card, an animal drawer, a crew readiness card, a chore queue, a day-ahead preview and journal entries for due and completed chores.
- A care alert chip on the farm desk when a chore is due today or overdue.
- The care form with species/pen pickers, a chore picker and a "blocked capability" field showing alternatives.
- The AI job view listing each readiness record's chore, due day, named tool, blocked capability and alternative, flagging records missing one.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Name the chore in plain language | yes | partial | no | `CareDueCard` prints `Care due: {due reasons}` (`animals-desk.tsx:2135-2148`), from `readiness.herdCare` (`observe.ts:4647-4656`) |
| Name the due day | partial | partial | no | Day only, no year and no days remaining (`animals-desk.tsx:2145-2148`); `dueYearIndex` is published (`observe.ts:1958-1964`) but dropped by `HerdCareRow` (`herd-plan.ts:76-95`) |
| Name the enabling tool | partial | partial | no | Raw tool name in a mono chip (`animals-desk.tsx:2155-2159`); the tool descriptions exist in the action catalog |
| Offer an alternative | partial | no | no | `or {alternatives.join(', ')}` (`animals-desk.tsx:2161-2165`); no trade-off, no picker |
| Crew readiness mirrors herd detail | partial | partial | no | Worker cards show blocked/alternative text (`people-desk.tsx:406-412`) and duties (`414-420`), but no chore due day or tool; `standingDuties` are not merged (`observation.ts:4489-4600`) |
| Close the loop after a chore | partial | partial | no | The action receipt is generic (`action-dialog.tsx:883-960`); the care card updates only after the context refreshes |
| Herd care card | yes | no | no | Per-herd chips (`animals-desk.tsx:2996-3000`) |
| Animal drawer with history | yes | no | no | Herd page with records history (`animals-desk.tsx:1751-1830`, `2026`) |
| Crew readiness card | partial | partial | no | People desk worker cards (`people-desk.tsx:300-430`), not the same shape as the herd card |
| Chore queue sorted by due day | partial | no | no | Species chores card is a separate calendar (`animals-desk.tsx:1579-1640`); no herd-care queue |
| Day-ahead care preview | no | no | no | `day-recap-dialog.tsx:271-330` has no care line |
| Care alert chip on the farm desk | no | no | no | `needsYouRows` reads work orders, deadlines, alerts, notices (`farm-desk.tsx:44-173`) but not herd care |
| Snooze a chore | no | no | no | No snooze tool in `action-catalog.ts` |
| Neglect consequence preview | partial | no | no | "Neglected" badge (`animals-desk.tsx:2145`) and welfare issues; no consequence preview or recovery chore |
| Blocked form field with alternatives | no | no | no | The care wizard filters to available operations (`animal-care-wizard.tsx:31-33`), so a blocked tool disappears |
| Empty state with the next due | no | no | no | No "next due" line; the card simply shows fewer chips |
| In-dialog receipt with readiness before -> after | partial | partial | no | Receipt shows at most four `*Cents` detail lines (`action-dialog.tsx:896-905`), no readiness fields |
| AI job view of readiness records | no | no | no | Run detail lists tool names only (`RunDetail.tsx:667-668`) |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `HerdCareRow` drops `dueYearIndex` and the UI prints only "day N" (`herd-plan.ts:76-95`, `99-139`; `animals-desk.tsx:2145-2148`), so a due day near a year boundary is ambiguous and the days-remaining count the prompt asks for never appears.
- Alternatives are unstructured capability strings joined with a comma (`animals-desk.tsx:2161-2165`), and the enabling tool is a raw tool name (`2155-2159`); no cost, time or skill trade-off is shown.
- The guided care wizard only lists operations whose action is available (`animal-care-wizard.tsx:31-33`); a blocked capability vanishes instead of showing a disabled option with its reason and an alternative.
- Herd care never reaches the Farm Desk: `needsYouRows` has no herd-care source (`farm-desk.tsx:44-173`) and there is no care chip anywhere on the desk.
- No herd-care chore queue sorted by due day, no day-ahead preview, and no care line in the day recap (`day-recap-dialog.tsx:271-330`).
- No snooze: nothing in the catalog or the animal drawer can move a reminder without moving the due day.
- Neglect is a badge, not a consequence: there is no preview of what happens tomorrow and no recovery chore (`animals-desk.tsx:2145`).
- Crew readiness is coarser than herd readiness: `standingDuties` with `dueDay` and `enablingTool` exist on the readiness record (`observe.ts:1810-1830`) but are not merged into `context.workers` (`observation.ts:4489-4600`), so the Crew card cannot show a chore due day.
- A missing due day reads as nothing rather than "due day not reported" (`animals-desk.tsx:2145-2148`).
- The receipt cannot close the loop: it never shows readiness before -> after (`action-dialog.tsx:896-905`).

## Proposed UX

- **Herd care card, one row per animal group**: species, readiness word, exact chore, "day 14 - in 2 days", a tool chip with a human label, and an alternative chip with its trade-off ("farrier's kit - 2 h, $40, needs skill 2"). A blocked primary is struck through with its reason, never removed.
- **Care queue**: overdue first, then due today, then this week; each item shows owner, enabling tool and hours; one action opens the care form preselected.
- **Animal drawer**: condition, neglect meter with its source, the consequence preview ("mastitis risk rises tomorrow"), the recovery chore, care history and a snooze control bounded 1 to the days before due with a "days" unit that never moves the due day.
- **Crew readiness card**: the same shape as the herd card - worker, state, assigned chore, due day, hours owned, blocked skill or tool, alternative - so a blocked worker is as legible as a blocked animal.
- **Farm Desk chip**: "2 chores due today, 1 blocked" on the desk header, opening the care queue.
- **Day-ahead preview**: "Tomorrow: 2 chores due, 1 blocked" with the blocked one expanded in the day recap.
- **Alternative picker in the care form**: arrow-navigable list of working tools, each with cost, time and skill, with the blocked tool announced as disabled plus its reason.
- **Receipt**: chore, animal, tool used, cost and time, readiness before -> after, "Next chore" when the queue has more, and the same summary in the care history.
- **Empty state**: "No care is due today. Next due: day 21, shearing."
- **Primary flow**: notice the chip -> open the queue -> open one chore -> see the blocked tool and the alternative -> confirm after the preview -> the readiness row turns done and the history records the caretaker.

## Data and server needs

- Keep `dueYearIndex` in the frontend `HerdCareRow` and derive days remaining from the engine's due day, labelled as derived (`herd-plan.ts:76-139`).
- Structure `alternatives` as `{ tool, label, costCents, timeHours, skill }` instead of bare capability strings (`observe.ts:1962-1970`).
- Merge `standingDuties` (task, interval, dueDay, enablingTool) into `context.workers`, or add a `crewChores` projection beside `readiness.crew` (`observe.ts:1810-1830`; `observation.ts:4489-4600`).
- Add a snooze state if snoozing is to persist: either an engine reminder field that never edits the due day, or a client store clearly labelled as a reminder only.
- Publish a neglect consequence projection and a recovery chore so the preview is engine truth, not a UI guess.
- Add a day-ahead care summary to the observation so the recap can render it without recomputing due dates.
- Keep care due dates, neglect and their consequences engine-owned; the UI displays them.

## Accessibility

- Care rows are a keyboard list; Enter opens the drawer, Escape closes it and returns focus to the row, and the drawer traps focus while open.
- Readiness states are icon plus text plus a number ("due in 2 days"), never colour alone; the amber and red escalation keeps its words under reduced motion.
- Days, hours and counts use tabular figures with units; the snooze field states its "days" unit and its bound.
- The alternative picker is arrow-navigable, with the blocked tool announced as disabled plus its reason.
- 360 px: the care card stacks due day and tool chip under the species line with no horizontal overflow; chore rows and tool chips are 44 px; axe clean with the drawer open.
- The readiness row's accessible name carries the same chore, due day and days-remaining words that are visible ("Goats, hoof trim due day 14, in 2 days").

## Player mental model and learnability

- **Prerequisites:** animals need care and a day has phases.
- **Likely misconception:** "Neglected means the animal is already lost." The drawer separates the neglect meter from the consequence preview so recovery stays visible.
- **First success:** clearing one blocked chore through its alternative and watching the readiness row turn done.
- **Teaching order:** due chore -> due day -> tool chip -> alternative -> crew mirror -> neglect consequence, each introduced as it first occurs.
- **Safe practice:** practice mode; chores can be paused, and snoozing a reminder never moves the due day.

## Usability risks

- **"Busy" is mistaken for "healthy"** - prevention: every state names the chore and the due day; recovery: the drawer explains what busy means for that animal.
- **A blocked capability reads as a dead end** - prevention: the row always shows an alternative or says none exists; recovery: the alternative is preselected in the form.
- **Crew readiness is too coarse to act on** - prevention: the crew card uses the same fields as the herd card; recovery: expand a worker to their assignment detail.
- **Trust risk: days remaining is a UI guess** - prevention: it is derived from the engine's due day and labelled as derived; recovery: the due day itself is always shown.
- **A blocked chore's primary button is disabled with no visible reason** - prevention: the reason sits beside the disabled button and the alternative is preselected; recovery: the alternative path completes the same care with a different tool.
- **A missing due day is read as "not due"** - prevention: an absent due day shows "due day not reported", never a blank; recovery: the care history shows the last known cadence.

## Emotional experience and pacing

- **Before:** the gentle responsibility of walking the barn.
- **During:** focus - each animal is a clear, bounded task rather than a nagging worry.
- **After:** relief and competence when the care queue closes.
- **Peak and ending:** the peak is rescuing an animal from a neglect spiral with the alternative tool; the ending is the evening care summary. Remove the guilt of not knowing what an animal needs.

## Juice and feedback moments

- **Chore completed** (level 2): the readiness row settles to done and the care queue shortens; reduced motion: static row; sound: soft animal cue, opt-in.
- **Blocked chore rescued** (level 2): the alternative chip takes over and the warning clears; reduced motion: instant swap; sound: none.
- **Neglect resolved** (level 3): the meter returns to healthy and the history records the recovery; reduced motion: static meter; sound: warm chime, opt-in.

## Open questions

- How much care detail can a player hold before the herd card becomes a wall of chores?
- Should a blocked capability always offer an alternative, or is some scarcity part of the lesson?
- Does a due day need a countdown, a calendar date, or both for students to plan?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every due chore names the chore, the due day and the tool that satisfies it.
- [ ] A blocked capability shows a usable alternative or explicitly says none exists.
- [ ] Crew readiness carries the same chore, due-day and tool detail as herd readiness.
- [ ] Completing a chore updates the readiness row and records it in the care history.
- [ ] A neglect consequence is previewed before it happens and a recovery path is shown.
- [ ] The chore form ends in an in-dialog receipt (tool, cost, readiness before -> after) and the preview names the alternative when the primary tool is blocked.
- [ ] Snooze days are bounded below the due day with a unit, and every readiness number is unit-labelled and derived from the engine's due day.
- [ ] At 360 px the care card stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with the drawer open.
- [ ] A test names the closed loop: completing a chore turns the readiness row from due to done and records the tool and caretaker in the care history.

## Core dependencies (out of scope)

- Care due dates, neglect computation and their consequences are engine-owned; the UI displays them.
- The readiness fields the observation carries - and whether an alternative tool exists - are engine contract.
- Crew assignments, owner hours and skill blocking are engine state.
- If readiness omits a due day or an alternative, that is an engine observation fix, not a UI guess.
