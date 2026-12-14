# Readiness-blind-spot farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/03-readiness-blind-spot-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already computes per-herd care reasons with due days and per-worker duties, blocked hauls and enabling tools, but the dashboard reduces them to a boolean "Care" badge, a generic care wizard and a training hint, with no chore name, due day, tool chip, alternative, queue, care chip or day-ahead preview.

## What the prompt asks for

- Every readiness state names the due chore in plain language: feed, water, vet check, hoof trim, shearing.
- Each due chore carries the day it is due and how many days remain.
- Each due chore names the tool or capability that satisfies it before the player commits.
- When a capability is blocked, readiness names a usable alternative instead of a dead end.
- Crew readiness carries the same specificity as herd readiness.
- After the chore, readiness updates so the player can see it is resolved.
- The player learns each species' care rhythm by doing, without a wiki.
- The herd care card, animal drawer, crew readiness card, chore queue, day-ahead preview and journal entries for due and completed chores all exist.
- A care alert chip appears on the farm desk when a chore is due today or overdue.
- A blocked capability stays visible with its reason, and neglect escalates visibly with a consequence preview.
- Snoozing a chore moves the reminder, never the due day.
- Readiness states are icon plus text plus a number, never colour alone.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Named due chore per herd | partial | partial | no | `HerdCareObservation.due` carries reason strings (`observe.ts:1629-1660`, built at `observe-views.ts:4135-4180`); the dashboard never reads it |
| Due day and days remaining | no | no | no | `herdCareWithDueDay` adds `dueDay`/`dueYearIndex` (`observe.ts:3175-3200`, applied at `3929`); no UI shows them |
| Named tool per chore | no | no | no | `enablingTool: husbandry_task` is published (`observe-views.ts:3932`, `4178`); the herd page has no tool chip |
| Alternative when blocked | no | no | no | `blockedCapabilities`/`alternatives` are declared on `HerdCareObservation` (`observe.ts:1646-1647`) but no producer ever fills them |
| Crew readiness parity | partial | partial | no | `people-desk.tsx:545-553` merges `desks.readiness.crew` into training rows only; `overdueDutyIds`, `standingDuties` and `blockedHauls` are dropped |
| Readiness updates after a chore | partial | partial | no | The herd page re-renders from fresh context, but no due/done state is shown to compare |
| Care alert chip on the desk | no | no | no | No chip exists; care appears only as a boolean badge in the Animals desk (`animals-desk.tsx:910-911`) |
| Chore queue sorted by due day | no | no | no | No queue component exists |
| Day-ahead care preview | no | no | no | `day-recap-dialog.tsx:17-24` shows delta lines and suggestions, not due chores |
| Neglect escalation and consequence preview | no | no | no | `neglected` exists in the observation (`observe.ts:1633`); no UI shows it |
| Snooze without moving the due day | no | no | no | No snooze control exists anywhere |
| Care history | no | no | no | No care history surface; the inbox only keeps tool results (`manager.ts:168-192`) |
| Animal drawer with neglect source | no | no | no | `animals-desk.tsx:640-760` is a tabbed herd page with no neglect meter or care block |
| Blocked chore stays visible with its reason | no | no | no | Crew `blockedHauls` carry codes and reasons (`observe-views.ts:4029-4055`); nothing renders them |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/components/game/animals-desk.tsx:795-800` derives care as a boolean from health below 70, empty feed or water, or a hint matching a regex; the care reasons, due day and tool are lost.
- `src/_astro/src/components/game/animals-desk.tsx:949-951` renders that boolean as a red "Care" badge; there is no chore, day or tool beside it.
- `src/_astro/src/game/herd-plan.ts:128-236` `herdSections` returns health, feed and water, reproduction, production and housing rows - no due chore, due day or enabling tool.
- `src/_astro/src/components/game/animal-care-wizard.tsx:26-36` asks only for a herd and an operation; it never shows what is due, what it costs, or what to do when the primary tool is blocked.
- `src/_astro/src/components/game/people-desk.tsx:567-575` consumes crew readiness only for `trainingProgress`; duties, overdue ids and blocked hauls are discarded even though the engine published them.
- `src/_astro/src/components/game/farm-board.tsx:102-114` gives each herd tile a health band and at most three alert words (heat, bedding, withdrawal); care due is not on the map.
- No care chip, chore queue, day-ahead preview, snooze or care history exists anywhere in `src/_astro/src`.
- The engine declares `alternatives` on both herd care and owner readiness (`observe.ts:1646-1647`, `2831-2832`) but no code path populates it, so the UI cannot show an alternative even if it wanted to.

## Proposed UX

- **Care chip on the farm map header:** "3 chores due, 1 blocked" with an icon and a jump to the care card; it turns amber when one is due today and red only when one is overdue.
- **Herd care card** above the herd board: one row per herd with species, readiness state, the due chore names, due day, days remaining and a tool chip. Rows sort overdue first, then by due day.
- **Animal drawer** (extend the existing Herd page): condition, a neglect meter with its source, due chore, blocking reason, an alternative button, and care history entries with outcome and caretaker.
- **Crew readiness card** above the roster: the same shape - worker, state, assignment, due day, tool - so a blocked worker reads exactly like a blocked animal.
- **Chore queue:** sorted by due day, each item with its enabling tool and owner; overdue items carry an amber icon at one day and a red icon plus a consequence sentence after that.
- **Day-ahead preview** in the day recap: "Tomorrow: 2 chores due, 1 blocked" with the blocked one expanded.
- **Empty state:** "No care is due today. Next due: day 21, shearing."
- **Primary flow:** notice the care chip -> open the herd row -> read the chore, day and tool -> press the tool chip -> preview cost and expected readiness -> confirm -> the row turns done-to-today and the journal records it.

## Data and server needs

- Type `TurnContext.desks.readiness` instead of `readiness?: unknown` (`protocol.ts:955`), and project `readiness.herdCare` and `readiness.crew` into it (`observation.ts:636`, `observe.ts:3921-3934`).
- Carry per herd: `due`, `dueDay`, `dueYearIndex`, `daysRemaining`, `enablingTool`, `alternativeTool?`, `neglected`, `beddingAgeDays`, `withdrawalTicks`, `disease`, `housingHeadroom` (`observe.ts:1629-1660`).
- Carry per worker: `overdueDutyIds`, `standingDuties` with due days and tools, `blockedHauls` codes and reasons, `dutyStatus`, `hoursUsedToday` (`observe-views.ts:3980-4110`).
- Derive days remaining in the engine from the engine's due day; the UI must not estimate it.
- Populate `blockedCapabilities` and `alternatives` in the herd and owner readiness projections, or say explicitly that no alternative exists.
- Add a snooze record to session state (or localStorage keyed by session and herd) that never touches `dueDay`.
- Care history can reuse the persisted transcript or the inbox; a dedicated `careHistory` projection avoids parsing tool output.

## Accessibility

- Care rows are keyboard reachable; the drawer traps focus (`useFocusTrap`) and restores it to the invoking row on close.
- Readiness states are icon plus text plus a number ("due in 2 days"), never colour alone.
- Days, hours and head counts use tabular figures with units.
- Reduced motion removes the escalation pulse; amber and red remain as text and icon (`global.css:216-226`).
- Species and chore names get first-use tooltips through the glossary; copy stays at an 8th-grade level.
- The neglect meter has a text value and a source line, not just a bar.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need care and that a day has phases.
- **Likely misconception:** "Neglected means the animal is already lost." The drawer must separate the neglect meter from the consequence preview so recovery still looks possible.
- **First success:** clearing one blocked chore through its alternative and watching the readiness row turn done.
- **Teaching order:** due chore -> due day -> tool chip -> alternative -> crew mirror -> neglect consequence, introduced as each first occurs.
- **Safe practice:** practice mode; chores can be paused and snoozing a reminder never moves the due day.

## Usability risks

- **"Busy" is mistaken for "healthy"** - prevention: every state names the chore and the due day; recovery: the drawer explains what busy means for that animal.
- **A blocked capability reads as a dead end** - prevention: the row always shows an alternative or says none exists; recovery: the alternative is preselected in the form.
- **Crew readiness is too coarse to act on** - prevention: the crew card uses the same fields as the herd card; recovery: expand a worker to assignment detail.
- **Trust risk: days remaining is a UI guess** - prevention: derive it from the engine's due day and label it as derived; recovery: the due day itself is always shown.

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

## Core dependencies (out of scope)

- Care due dates, neglect computation and their consequences are engine-owned; the UI displays them.
- The readiness fields the observation carries - and whether an alternative tool exists - are the engine contract.
- Crew assignments, owner hours and skill blocking are engine state.
- If readiness omits a due day or an alternative, that is an engine observation fix, not a UI guess.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/animals-desk.tsx:795-800` derives care as a boolean from health below 70, empty feed or water, or a hint matching a regex; the care reasons, due day and tool are lost.
  - `src/_astro/src/components/game/animals-desk.tsx:949-951` renders that boolean as a red "Care" badge; there is no chore, day or tool beside it.
  - `src/_astro/src/game/herd-plan.ts:128-236` `herdSections` returns health, feed and water, reproduction, production and housing rows - no due chore, due day or enabling tool.
  - `src/_astro/src/components/game/animal-care-wizard.tsx:26-36` asks only for a herd and an operation; it never shows what is due, what it costs, or what to do when the primary tool is blocked.
  - `src/_astro/src/components/game/people-desk.tsx:567-575` consumes crew readiness only for `trainingProgress`; duties, overdue ids and blocked hauls are discarded even though the engine published them.
  - `src/_astro/src/components/game/farm-board.tsx:102-114` gives each herd tile a health band and at most three alert words (heat, bedding, withdrawal); care due is not on the map.
  - No care chip, chore queue, day-ahead preview, snooze or care history exists anywhere in `src/_astro/src`.
  - The engine declares `alternatives` on both herd care and owner readiness (`observe.ts:1646-1647`, `2831-2832`) but no code path populates it, so the UI cannot show an alternative even if it wanted to.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
