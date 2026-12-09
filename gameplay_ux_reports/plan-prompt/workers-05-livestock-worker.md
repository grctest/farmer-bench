# Livestock worker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-05-livestock-worker.md` against the current FarmBench dashboard.

## Verdict

Partially supported - herd care verbs (feed, water, treat, collect) are Guided actions and the Crew card lists hands, but there is no duty roster, attendance, bedding-age card, chore timeline or night-work disclosure.

## What the prompt asks for

- Turn animal care into a readable daily routine: feed, water, bedding, clean, vaccinate, deworm, trim, shear, inspect, dispose, vet.
- Make duty attendance honest: present, late, no-show, and what it cost the herd.
- Make welfare proactive: bedding age, missed chores and night work surface before losses.
- Keep the crew sustainable: night work is disclosed, paid attention, rested after and never hidden.
- Reward a well-managed barn with healthier animals, fewer emergencies and steadier morale.
- Provide a Crew panel of livestock hands with skill, specialty badges, today's chores, fatigue and status.
- Provide a duty roster sheet (week grid of chores x days with hand chips, moon icon and "night work" tag).
- Provide a barn card (bedding freshness, welfare badge, last vet visit, next health tasks, open alerts), a herd health panel and a chore timeline with status pills.
- Preview hours, wage cost, night-work exposure and affected days before commitment.
- Show missed critical chores with their welfare and money consequence, not just a red dot.
- Offer failure recovery for missed chores, stale bedding, night overload, no-show and injured hands.
- In AI mode, show each chore decision (assign, execute, review, outcome) and allow replay of a day's timeline.
- Keyboard-operable roster grid, non-color-only pills, numeric bedding/welfare, reduced motion and a list alternative.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire a livestock hand with specialty | partial | partial | no | `workforce-panel.tsx` raw `hire_worker` shortcut; `action-catalog.ts` `hire-worker`; role select in the schema form, no specialty chips |
| Daily care chores (feed, water, treat, collect) | partial | partial | no | `action-catalog.ts` `feed`, `water`, `treat`, `collect` fixed on `manage_livestock`; `ActionDialog` picks a herd and generic inputs |
| Duty roster and standing duties | no | partial | no | `manage_workforce` is a Guided shortcut and a Manual tool; no roster grid is rendered anywhere |
| Attendance (present, late, no-show) | no | no | no | `TurnContext.workers` has no attendance field; `observation.ts` drops duty records |
| Bedding freshness and welfare card | partial | partial | no | Bedding is a care task inside the herd tool surface; `selected-entity.tsx` shows only species and head |
| Herd health panel (vaccinations, treatments, quarantine, diagnostics) | partial | partial | no | `quarantine` and `herd-diagnostic` actions exist; `herds` in `TurnContext` is rendered only as a tile summary |
| Chore timeline with status pills | no | no | no | No timeline component; `journal-panel.tsx` groups only player turns |
| Night-work disclosure and rest hint | no | partial | no | `assign_task` and `rest_worker` exist only in Manual's tool browser; no night tag or rest recommendation |
| Preview of hours, wage, night exposure, affected days | partial | partial | no | `action-dialog.tsx` preview is code + changed sections + primitive details |
| Missed-chore consequence and recovery | no | no | no | Alerts render as one-line text in `journal-panel.tsx` with no action buttons |
| AI chore-decision view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/components/game/workforce-panel.tsx` has no livestock specialty badge, chore list, night tag or attendance; it is a flat worker list with wage/fatigue text.
- `src/_astro/src/game/action-catalog.ts` offers feed/water/treat/collect but no bedding, clean, vaccinate, deworm, trim, shear, inspect or dispose verbs, and no hand assignment.
- `src/_astro/src/game/view-model.ts` `herdTiles` keeps only id, species and head; welfare, bedding, health and production fields in the herd observation are discarded.
- `src/_elysia/app/src/sessions/observation.ts` builds `workers` from a handful of worker fields and never projects duty assignments, completions or attendance.
- `src/_astro/src/components/game/journal-panel.tsx` renders alerts as plain strings; there is no Cover chore, Reassign or Review schedule path.
- `src/_astro/src/game/tutorial.ts` only has generic "Tend an animal"; there is no barn-routine objective.

## Proposed UX

- **Crew panel -> Livestock hands:** cards with skill, specialty badge (Milker, Stockperson), today's chores as chips, fatigue and a status chip. Hire opens candidate cards with wage band and specialty.
- **Duty roster sheet:** a seven-day grid of chores x days with hand chips. Night chores carry a moon icon plus the words "night work". A footer shows "3 duties, 9 h, $167 this week"; Save duty is previewed with affected days and night exposure.
- **Barn card:** bedding meter "9 days old" with the "welfare starts dropping after 7" line, welfare badge, last vet visit, next health tasks and open alerts. Primary Refresh bedding.
- **Herd health panel:** vaccinations due, active treatments, quarantine pens, recent diagnostics - each row with a plain-language "why it matters" and a Run action.
- **Chore timeline:** today's chores as a vertical list with pills (Done / Late / Missed / Upcoming), assignee and a note. A missed chore card says "Evening feed was missed. The herd lost condition." with Cover now, Reassign, Review schedule.
- **Night watch dialog:** chore type (night check, lambing watch), hand, and a disclosure "Night work: this hand will need rest tomorrow" before confirming.
- **Primary flow:** barn card shows a stale-bedding warning -> open roster -> pick hand and days -> preview hours, wage and night exposure -> Save -> timeline pills update during the day -> journal line "Jesse fed and watered the dairy herd, 2 h" -> missed chore stays on screen with Cover now.
- **Empty state:** "No livestock hands yet. Hire one to cover the barn, or keep the chores on your own list."

## Data and server needs

- Extend `TurnContext.workers` in `protocol.ts`/`observation.ts` with specialty, assigned duties, attendance status, night-work days, rest state and payroll due.
- Add a typed `duties` projection (dutyId, task, herdId, assignees, intervalDays, lastDoneDay, nextDueDay, nightWork, completions with worker and outcome) sourced from the workforce seam.
- Add `herdDetail` (welfare, bedding age, vaccinations due, treatments, quarantine, diagnostics) instead of relying on raw `herds`.
- Expose missed/late duty records as actionable `alerts` with `enablingTool` and a target id; today `journal-panel.tsx` only has the message.
- Extend `PreviewResult` for roster and care tools with hours, wage, night exposure and affected days; `manager.ts` currently returns `primitiveDetails` only.
- Put duty and care results in `SessionDetail` (inbox or a results list); the inbox currently accepts informational tools only.
- Add `GET /api/sessions/:sessionId/duties` and `GET /api/sessions/:sessionId/workers/:workerId`; reuse `/preview` for roster preview.

## Accessibility

- Roster grid keyboard path: arrow keys move between days and chores, Enter opens the hand picker, Esc closes the sheet.
- Pills always pair color with text and an icon; bedding and welfare are numbers plus words, not colored bars.
- Night work is labelled in text as well as the moon icon.
- Reduced motion disables the timeline animation; the timeline is also a plain list.
- Long chore names wrap, and the roster scrolls both ways with sticky headers.
- A polite live region announces duty saves, misses and rest recommendations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can set a daily feed duty and see it executed on the duty timeline without reading JSON.
- [ ] Duty status (present, late, no-show) is always visible and consequential.
- [ ] Bedding age is shown with the seven-day welfare threshold before it causes a loss.
- [ ] Night work is disclosed at assignment time and followed by a rest recommendation.
- [ ] Missed chores stay on screen with a one-click path to cover them.
- [ ] The player never sees a chore marked done that did not happen.

## Core dependencies (out of scope)

- Welfare scoring math, attendance probabilities, injury rolls and night-fatigue recovery live in the engine. The UX shows the states and explains them.
- The exact herd-health effect of each chore is engine-driven; the UX surfaces the outcome and the contributing chores.
- Off-duty life is not simulated; no housing or family screen.
