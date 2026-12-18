# Herd and crew readiness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/03-readiness-blind-spot-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine publishes one care-due row per herd with plain-language due reasons, a due day, one enabling tool and string lists of blocked capabilities and alternatives (`src/_astro/src/game/herd-plan.ts:78-94`, `src/_elysia/app/src/sessions/observation.ts:3805-3815`), and the Animals desk renders them as chips while crew readiness reaches the People desk with the same blocked/alternative fields (`src/_astro/src/components/game/animals-desk.tsx:2243-2285`; `src/_astro/src/components/game/people-desk.tsx:407-420`). But the due day has no year and no days-remaining, alternatives are raw comma-joined strings with no trade-off, the guided care wizard filters blocked capabilities away entirely, and there is no chore queue, day-ahead care preview, snooze, neglect consequence preview, farm-desk care chip or readiness view in the AI cockpit. The strongest support is genuine data plumbing; the missing piece is the guided experience that turns it into a care decision.

## What the prompt asks for

- **Name the chore** - every readiness state says what is due (feed, water, vet check, hoof trim, shearing), not "busy" or "neglected".
- **Name the day** - each due chore carries the day it is due and how many days remain.
- **Name the tool** - each due chore names the tool or capability that satisfies it before commitment.
- **Offer an alternative** - a blocked capability names a usable alternative instead of a dead end.
- **Mirror the detail** - crew readiness carries the same specificity as herd readiness.
- **Close the loop** - after a chore, readiness updates and the player can see it resolved.
- **Teach care** - the player learns each species' care rhythm by doing, without a wiki.
- A herd care card, animal drawer, crew readiness card, chore queue, day-ahead preview in the day recap, and journal entries for due and completed chores.
- A care alert chip on the farm desk when a chore is due today or overdue.
- A care form with species/pen pickers, a chore picker and a "blocked capability" field showing alternatives.
- An AI job view listing each readiness record's chore, due day, named tool, blocked capability and alternative, flagging records missing one.

## Current UX support

Legend: yes = a working player-facing surface exists for this; partial = published data or a generic form exists but not the described experience; no = nothing renders it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Name the chore in plain language | yes | partial | no | `CareDueCard` prints `Care due: {row.due.join(', ')}` (`src/_astro/src/components/game/animals-desk.tsx:2247-2252`); `due` is a published string list (`src/_astro/src/game/herd-plan.ts:80,117`) |
| Name the due day | partial | partial | no | The chip appends `day ${row.dueDay}` with no year and no days remaining (`src/_astro/src/components/game/animals-desk.tsx:2249-2251`); `HerdCareRow` has no year field (`src/_astro/src/game/herd-plan.ts:78-94`) |
| Name the enabling tool | partial | partial | no | The tool is a raw mono chip (`src/_astro/src/components/game/animals-desk.tsx:2273-2277`), not a human label or a pre-commit explanation |
| Offer an alternative | partial | no | no | `or {row.alternatives.join(', ')}` with no trade-off (`src/_astro/src/components/game/animals-desk.tsx:2278-2282`); the server publishes bare string lists (`src/_elysia/app/src/sessions/observation.ts:5595-5608`) |
| Crew readiness mirrors herd detail | partial | partial | no | Worker cards show blocked capabilities, alternatives, duty count and overdue duty ids (`src/_astro/src/components/game/people-desk.tsx:407-420`), but no per-chore due day or enabling tool; fields are published in `src/_elysia/app/src/sessions/observation.ts:5585-5608` |
| Close the loop after a chore | partial | partial | no | Context is refreshed after the turn (`src/_astro/src/islands/GameScreen.tsx:632`), so the row changes only after a full refresh, not on the receipt screen |
| Herd care card | yes | no | no | Per-herd `CareDueCard` chips rendered inside each herd row (`src/_astro/src/components/game/animals-desk.tsx:3082-3085`, built at `:3188-3189`) |
| Animal drawer with care history | yes | no | no | The herd page carries record/history sections (`src/_astro/src/components/game/animals-desk.tsx:3081-3099`) but no care-specific history list |
| Crew readiness card | partial | partial | no | People desk worker cards exist (`src/_astro/src/components/game/people-desk.tsx:313-448`), not the same shape as the herd card |
| Chore queue sorted by due day | partial | no | no | A separate "Species chores" card sorts by severity/day (`src/_astro/src/components/game/animals-desk.tsx:1706-1756`); no herd-care queue, and it is a capped projection (`:1752-1756`) |
| Day-ahead care preview | no | no | no | The day recap shows night-close and suggestion sections (`src/_astro/src/components/game/day-recap-dialog.tsx:142-169`) with no care line |
| Care alert chip on the farm desk | no | no | no | `needsYouRows` reads work orders, deadlines, alerts and notices only (`src/_astro/src/components/game/farm-desk.tsx:45-179`) |
| Snooze a chore | no | no | no | No snooze control or reminder field in the animal desk or wizard (`src/_astro/src/components/game/animal-care-wizard.tsx:51-80`) |
| Neglect consequence preview | partial | no | no | A destructive "Neglected" badge exists (`src/_astro/src/components/game/animals-desk.tsx:2253`); no consequence preview or recovery chore |
| Blocked field with alternatives in the form | no | no | no | The wizard filters to `entry.available` operations, so a blocked capability disappears (`src/_astro/src/components/game/animal-care-wizard.tsx:32-36`) |
| In-dialog receipt with readiness before -> after | partial | partial | no | The shared receipt renders detail lines and cash before/after (`src/_astro/src/components/game/action-dialog.tsx:984-1022`, `1043-1070`); no readiness fields |
| AI job view of readiness records | no | no | no | `RunDetail` lists run logs and catalog provenance (`src/_astro/src/islands/RunDetail.tsx:603-632`), with no readiness projection |

## Gaps

- `HerdCareRow` exposes `dueDay` but no year or days-remaining (`src/_astro/src/game/herd-plan.ts:78-94`), and `CareDueCard` prints only `day N` (`src/_astro/src/components/game/animals-desk.tsx:2249-2251`). A chore near a year boundary is ambiguous and the countdown the prompt asks for never appears.
- `alternatives` and `blockedCapabilities` are unstructured string lists on both sides of the wire (`src/_astro/src/game/herd-plan.ts:92-93`; `src/_elysia/app/src/sessions/observation.ts:5595-5608`); the UI joins them with a comma (`src/_astro/src/components/game/animals-desk.tsx:2278-2282`), so there is no cost, time or skill trade-off and no named option to choose.
- The enabling tool is a raw mono chip (`src/_astro/src/components/game/animals-desk.tsx:2273-2277`), which is a tool name on a player surface rather than a human-readable capability.
- The guided animal-care wizard keeps only available operations (`src/_astro/src/components/game/animal-care-wizard.tsx:32-36`); a blocked capability vanishes rather than appearing as a disabled option with its reason and an alternative.
- Herd care never reaches the Farm Desk: `needsYouRows` has no care source (`src/_astro/src/components/game/farm-desk.tsx:45-179`), so there is no "due today / overdue" care chip.
- No herd-care chore queue and no day-ahead preview exist; the species-chores card is a different, capped projection (`src/_astro/src/components/game/animals-desk.tsx:1706-1756`), and the day recap has no care section (`src/_astro/src/components/game/day-recap-dialog.tsx:142-169`).
- There is no snooze: nothing in the animal drawer or wizard can move a reminder without moving the due day (`src/_astro/src/components/game/animal-care-wizard.tsx:51-80`).
- Neglect is a badge, not a consequence: nothing previews tomorrow's outcome or names a recovery chore (`src/_astro/src/components/game/animals-desk.tsx:2253`).
- Crew readiness is coarser than herd readiness: the worker card lists blocked/alternatives and duty counts (`src/_astro/src/components/game/people-desk.tsx:407-420`) but not the assigned chore's due day, tool or owner hours, even though those are readiness concepts in the published view (`src/_elysia/app/src/sessions/observation.ts:3805-3815`).
- A missing due day renders as no badge at all (`src/_astro/src/components/game/animals-desk.tsx:2249-2251`) rather than "due day not reported".
- The receipt cannot close the loop: it carries detail lines and cash before/after only (`src/_astro/src/components/game/action-dialog.tsx:984-1022`), so readiness before -> after never appears on the same screen as the chore.

## Proposed UX

Reuse the existing Animals desk, People desk, Farm Desk, action dialog, plan queue, suggestions, journal/inbox, schema-driven forms and entity pickers; add no new desk.

- **Herd care card (Guided Farm)** - one row per herd: species, a readiness word, the exact chore, "day 14 · in 2 days", a human-labelled tool chip and an alternative chip with its trade-off ("Farrier's kit · 2 h · $40 · needs skill 2"). A blocked primary is struck through with its reason and never removed. Upgrade `CareDueCard` from a badge strip to a two-line row with a one-tap "Do this chore" action that opens the care form with the herd preselected.
- **Care queue** - a sorted list on the Animals desk, overdue first, then due today, then this week, each with owner, enabling tool and hours; one action opens the care form. Replace the capped species-chores card's role as the primary chore surface rather than adding a second list.
- **Animal drawer** - condition, neglect meter with its source, a consequence preview ("mastitis risk rises tomorrow"), the recovery chore, care history, and a snooze control bounded 1 to the days before due with a "days" unit that never edits the due day.
- **Crew readiness card** - reshape the People desk worker card to the herd card's fields: worker, state, assigned chore, due day, hours owned, blocked skill or tool, alternative. Reveal blocked workers as legibly as blocked animals; the plan queue shows which chores crew will take and which fall back to the owner.
- **Farm Desk chip** - "2 chores due today, 1 blocked" in the Needs-you area, opening the care queue; this is a new row source in the existing `needsYouRows` pattern, not a new panel.
- **Day-ahead preview** - "Tomorrow: 2 chores due, 1 blocked", with the blocked one expanded, in the day recap beside night close.
- **Care form (Manual)** - keep the schema-driven form; add a blocked-capability field that lists only working tools, each with its trade-off, with the blocked tool shown as disabled plus its reason and the alternative preselected. Species, herd and pen stay entity pickers; the only typed number is snooze days with a "days" unit.
- **Receipt** - chore, animal, tool used, cost and time, readiness before -> after, and "Next chore" when the queue has more; the same summary is appended to the care history and the inbox.
- **Empty state** - "No care is due today. Next due: day 21, shearing."
- **AI cockpit** - a sober readiness table: herd/worker, chore, due day, named tool, blocked capability, alternative, and a flag on any row missing one of those fields. No celebration, no animation.
- **Primary flow** - notice the chip -> open the queue -> open one chore -> see the blocked tool and its alternative -> confirm after the preview -> the row turns done and the history records the caretaker.

## Data and server needs

- Keep `dueYearIndex` in the frontend `HerdCareRow` and derive days remaining from the engine's due day, explicitly labelled as derived (`src/_astro/src/game/herd-plan.ts:78-94`); the current row drops the year entirely.
- Structure `alternatives` and `blockedCapabilities` as objects `{ tool, label, costCents, timeHours, skill }` rather than bare strings (`src/_elysia/app/src/sessions/observation.ts:5595-5608`). This is a projection change in the observation slice, not a UI guess.
- Merge per-chore `dueDay`, `enablingTool` and owner hours into the worker readiness projection so the crew card can mirror the herd card (`src/_elysia/app/src/sessions/observation.ts:3805-3815`).
- Add snooze state if it must persist: an engine reminder field that never edits the due day, or a clearly labelled client-only reminder store.
- Publish a neglect-consequence projection and a recovery chore so the preview is engine truth, plus a day-ahead care summary so the recap does not recompute due dates.
- Carry chore, due day, named tool, blocked capability and alternative into the AI run view as typed fields.
- Keep due dates, neglect computation and crew assignment engine-owned; the UI only displays them. No seed, personal data or raw identifiers in any projection.

## Accessibility

- Care rows are a keyboard list; Enter opens the drawer, Escape closes it and returns focus, and the drawer traps focus while open.
- Readiness states are icon plus text plus a number ("due in 2 days"), never colour alone; amber and red escalation keeps its words under reduced motion.
- Days, hours and counts use tabular figures with units; the snooze field states its "days" unit and bound.
- The alternative picker is arrow-navigable, with the blocked tool announced as disabled plus its reason.
- 360 px: the care card stacks due day and tool chip under the species line with no horizontal overflow; rows and chips are 44 px; axe is clean with the drawer open.
- The row's accessible name carries the same words that are visible ("Goats, hoof trim due day 14, in 2 days").
- Names match visible content; no tool name or identifier appears in an accessible name where a human label is shown.

## Player mental model and learnability

- **Prerequisites:** animals need recurring care and a day has phases.
- **Likely misconception:** "Neglected means the animal is already lost." The drawer separates the neglect meter from the consequence preview so recovery stays visible.
- **First success:** clearing one blocked chore through its alternative and watching the readiness row turn done.
- **Teaching order:** due chore -> due day -> tool chip -> alternative -> crew mirror -> neglect consequence, each introduced when it first occurs.
- **Safe practice:** practice mode; chores can be paused, and snoozing a reminder never moves the due day.

## Usability risks

- **"Busy" is mistaken for "healthy"** - prevention: every state names the chore and due day; recovery: the drawer explains what busy means for that animal.
- **A blocked capability reads as a dead end** - prevention: the row always shows an alternative or says none exists; recovery: the alternative is preselected in the form.
- **Crew readiness is too coarse to act on** - prevention: the crew card uses the herd card's fields; recovery: expand a worker to assignment detail.
- **Trust risk: days remaining looks like a UI guess** - prevention: derive it from the engine's due day and label it derived; recovery: always show the due day itself. A missing due day reads "due day not reported", never blank or zero.
- **A blocked chore's primary button is disabled with no visible reason** - prevention: print the reason ("vet unavailable until day 9") beside the disabled button and preselect the alternative; recovery: the alternative completes the same care with a different tool.
- **A missing due day is read as "not due"** - prevention: show "due day not reported" with the care-history source link; recovery: the history shows the last known cadence.

## Emotional experience and pacing

- **Before:** the gentle responsibility of walking the barn.
- **During:** focus - each animal is a clear, bounded task rather than a nagging worry.
- **After:** relief and competence when the care queue closes.
- **Peak and ending:** the peak is rescuing an animal from a neglect spiral with the alternative tool; the ending is the evening care summary. Remove the guilt of not knowing what an animal needs.

## Juice and feedback moments

Guided Farm stays warm at level 2 default with level 3 only at a rare milestone; Manual stays at level 1; the AI readiness table stays at level 0.

- **Chore completed** (level 2): the readiness row settles to done and the queue shortens; reduced motion: static row and text; sound: soft animal cue, opt-in.
- **Blocked chore rescued** (level 2): the alternative chip takes over and the warning clears; reduced motion: instant swap; sound: none.
- **Neglect resolved** (level 3, earned): the meter returns to healthy and the history records the recovery; reduced motion: static meter; sound: warm chime, opt-in. Manual and cockpit render the same state at level 1 and 0 respectively.

## Open questions

- How much care detail can a player hold before the herd card becomes a wall of chores?
- Should a blocked capability always offer an alternative, or is some scarcity part of the lesson?
- Does a due day need a countdown, a calendar date, or both for students to plan?
- Would a crew card that mirrors herd detail overload the People desk, or does it need its own compact variant?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every due chore names the chore, the due day and the human-labelled tool that satisfies it.
- [ ] A blocked capability shows a usable alternative or explicitly says none exists, with its trade-off.
- [ ] Crew readiness carries the same chore, due-day and tool detail as herd readiness.
- [ ] Completing a chore updates the readiness row and records it in the care history on the same screen.
- [ ] A neglect consequence is previewed before it happens and a recovery path is shown.
- [ ] The chore form ends in an in-dialog receipt (tool, cost, readiness before -> after), and the preview names the alternative when the primary tool is blocked.
- [ ] Snooze days are bounded below the due day with a unit; every readiness number is unit-labelled and the countdown is derived from the engine's due day.
- [ ] A missing due day reads "due day not reported", never a blank or zero.
- [ ] At 360 px the care card stacks without overflow, targets are 44 px, and axe is clean with the drawer open.
- [ ] A test names the closed loop: completing a chore turns the row from due to done and records the tool and caretaker in the care history.

## Core dependencies (out of scope)

- Care due dates, neglect computation and their consequences are engine-owned; the UI displays them.
- The readiness fields the observation carries - including whether an alternative tool exists and its cost/time/skill - are an engine contract. Publishing structured alternatives requires an engine observation change, not a UI guess.
- Crew assignments, owner hours and skill blocking are engine state; a per-chore crew due day must exist in the engine projection before the card can show it.
- Snooze that must persist across turns needs an engine reminder field that never edits the due day.
- If readiness omits a due day or an alternative, that is an engine observation fix; the UI must not invent either.
