# Field worker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-04-field-worker.md` against the current FarmBench dashboard.

## Verdict

Partially supported - field chores (scout, soil test, irrigate, harvest) exist as one-shot Guided actions and the Crew card lists hired hands, but there is no task board, soil-lab pending queue, onboarding or fatigue preview, or hand-picking flow.

## What the prompt asks for

- Hire field hands whose skills match field work, at a wage inside the posted band, with an onboarding badge.
- Assign field work (scouting, soil sampling, irrigation, harvest support) to a named hand with instructions and hours.
- Make instruction clarity matter: vague briefs add time, clear checklists do not.
- Keep soil tests visibly pending for one to three days with an expected return day, then deliver the reading and a recommendation to the inbox.
- Make the true cost of a hand legible before commitment: onboarding multiplier, long-day fatigue, overtime, wage cost.
- Support training, scheduling, overtime, rest and reassignment so blocked work is recoverable.
- Show a Crew panel of field hands with skill, wage, hours, fatigue meter plus value, onboarding progress and status chip.
- Provide a worker detail drawer (skills, ramp explanation, work log, pending assignments, Train, Schedule).
- Give fields a detail view with soil moisture, crop stage, nutrients, a pending soil-test chip and recent field work.
- Provide a task board (Queued / Today / Waiting on results / Done) and a work-order dialog with hand comparison, clarity hint, hours stepper, live preview and one Confirm.
- Warn before commitment and explain every rejection in plain language with the next valid action.
- In AI mode, expose each hand-day as a job card with tasks, hours and results.
- Full keyboard path, non-color-only status, spelled units, reduced motion and a live region.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire a field hand with a candidate, wage band and onboarding badge | partial | partial | no | `workforce-panel.tsx` "Hire" shortcut opens the generic `ActionDialog` for `hire_worker`; `action-catalog.ts` `hire-worker`; the form has a role field but no candidates, wage band or onboarding chip |
| Assign field work to a named hand with instructions and hours | partial | partial | no | `scout`, `irrigate`, `harvest` actions in `action-catalog.ts` target a field only; no hand picker, instruction or hours input is defined |
| Soil test pending for 1-3 days with expected day, then inbox reading | partial | partial | no | `soil-test` action exists; `manager.ts` only copies informational tool results into the inbox; no pending queue or expected-day card is rendered |
| Crew card with hours, fatigue meter, onboarding and status | partial | partial | no | `workforce-panel.tsx` shows role, id, skill, wage, fatigue, morale, certs, injured/ill/off; `holdings-card.tsx` worker rows show skill and injured/ill only |
| Worker detail drawer | no | no | no | No worker detail component exists; `records-dialog.tsx` lists a worker id with a short detail string |
| Field detail with moisture, stage, nutrients and recent work | partial | partial | no | `selected-entity.tsx` shows crop/stage/acres; `farm-map.tsx` and `holdings-card.tsx` in Manual are the only field surfaces |
| Task board and work-order dialog with hand comparison | no | no | no | No task board; `action-dialog.tsx` is a generic schema input list with a Preview button |
| Hours/cost/fatigue preview before commitment | partial | partial | no | `action-dialog.tsx` preview renders `PreviewResult.code`, sections and primitive details only; no hours breakdown or fatigue delta |
| Train, schedule, rest, reassign | partial | partial | no | `train-worker` is catalogued; `set_worker_schedule` and `rest_worker` appear only as specialist tools in Manual's tool browser |
| Plain-language journal, toast and inbox for results | partial | partial | no | `journal-panel.tsx` and `language.ts` explain codes; the Guided journal is localStorage-only and write results never reach the inbox |
| AI crew-day job view | no | no | no | `AIScreen.tsx` streams raw log lines; `RunDetail.tsx` transcript shows tool names and error codes |

## Gaps

- `src/_astro/src/components/game/workforce-panel.tsx` is the whole crew surface: a flat list and four raw tool-name buttons (`hire_worker`, `manage_workforce`, ...). There are no field-hand cards, no onboarding ramp, no hours today and no status chip beyond injured/ill.
- `src/_astro/src/game/action-catalog.ts` has no hand dimension: scouting, irrigation, soil testing and harvesting produce a single call with no worker, instruction or hours argument even though the engine tools accept them.
- `src/_astro/src/game/view-model.ts` throws away field detail: `fieldTiles` keeps only id, crop, stage and acres. `TurnContext.fields` already carries the full observation record.
- `src/_astro/src/components/game/action-dialog.tsx` cannot show the prompt's preview: hours breakdown, wage cost, fatigue after, or the field outcome. It shows a code, changed sections and primitive key/value details.
- `src/_elysia/app/src/sessions/manager.ts` `captureBatchResult` only files informational results in the inbox; a pending soil test and its later reading have no durable, inspectable record.
- `src/_astro/src/game/tutorial.ts` is crop-first ("Plant a crop", "Tend an animal"); there is no scouting or soil-test objective.
- `src/_astro/src/components/game/suggestions.ts` never suggests field-hand work, soil-test follow-up or rest.

## Proposed UX

- **Crew panel, "Field hands" tab:** card per hand - name/role, skill, `$18.50/hr`, today `6 h`, fatigue `42` with a meter and the words "tired above 70", onboarding "Day 6 of 14", and a status chip (Available / Working / Tired / Injured / Off today). A "Hire" button opens candidate cards with wage band, skills and expected ramp.
- **Worker drawer:** header with wage, shift and status; skill rows with the specialty floor; a one-line ramp explainer ("New hands take longer for their first 14 days"); recent work log; pending assignments; Train and Schedule buttons. Schedule uses an hours stepper with an overtime toggle and a live "fatigue 42 -> 57" warning.
- **Field card:** add a soil-test chip ("Sample sent day 8 - results in 1-3 days, expected day 12"), soil moisture/stage/nutrient rows and a "Field work" list of recent jobs. Primary actions Scout, Sample soil, Irrigate, Harvest support.
- **Work order dialog:** step 1 pick task, step 2 pick hand from a compare table (skill, fatigue, onboarding, wage), step 3 instructions (checklist chips + free note with "Specific instructions: no time penalty" / "Vague brief: about +50% time"), step 4 hours stepper, step 5 preview showing `6 h base x 1.25 onboarding = 7.5 h`, `$142 wage`, `Fatigue 42 -> 57`, `Scouting reveals pest pressure`. One Confirm; Add to plan stays available.
- **Soil lab tab:** table of samples with status (In transit / At lab / Ready), field, sampled day, expected day, hand and a recommendation once ready. Rows open the reading and a "Queue follow-up" button.
- **Task board:** Queued / Today / Waiting on results / Done columns; cards show field, task, hand and hours; blocked cards state the reason and offer Reassign, Train or Pick another hand.
- **Empty state:** "No field hands yet. Hire your first hand in the Shop, or keep doing the work yourself." with Hire.
- **Primary flow:** field card says "Needs scouting" -> Scout -> compare hands -> write a short checklist -> preview hours/cost/fatigue -> Do it -> journal line "Ana scouted Hill Quarter, 7.5 h, $142; found aphid pressure" -> inbox/toast when the soil test lands -> recommendation opens the follow-up.

## Data and server needs

- Extend the `TurnContext.workers` projection in `src/_elysia/app/src/sessions/observation.ts` (and `protocol.ts`) with `hoursToday`, `shiftHours`, `onboardingDaysLeft`, `specialty`, `status`, `dutiesToday`, `attendance`, `wageBand` and `payrollDueCents`.
- Add typed `soilTests` (field, sampledDay, expectedDay, status, reading, recommendation), `duties` and `workOrderDetail` projections to `TurnContext` instead of leaving them buried in `observation`.
- Keep `redactSeeds` as is; no worker or soil reading field contains seed material.
- Extend `PreviewResult.details` in `manager.ts` `preview()` (currently `primitiveDetails`) with the hours breakdown, wage, fatigue delta and outcome text for field-work tools.
- Put write results into `SessionDetail` (a `results` list) or widen the inbox beyond `isInformationalResult`, so a pending soil test and its later result survive refresh and are inspectable.
- Add `GET /api/sessions/:sessionId/workers` and `GET /api/sessions/:sessionId/workers/:workerId` (or one embedded `workerDetail` block) plus `GET /api/sessions/:sessionId/soil-tests`; reuse `GET /api/sessions/:sessionId/preview` for the work-order preview.

## Accessibility

- Keyboard: field card -> Scout -> target select -> hand table (arrow keys) -> instructions -> Preview -> Confirm. `useFocusTrap` already traps `ActionDialog`; restore focus to the Scout button on close, Enter confirms and Esc cancels.
- Fatigue, onboarding and soil-test state always pair color with text and an icon; the meter carries `aria-valuenow` and the value.
- Units spelled out: hours, $/hour, bu/acre, fatigue points; money uses thousands separators.
- Reduced motion stops the meter and field pulse; the journal and soil-lab tables announce new results in a polite live region.
- Task-board cards are large targets and reflow to a single column; long hand names wrap instead of truncating.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can hire a field hand and assign scouting without reading JSON or a tool name.
- [ ] The hours preview includes the onboarding multiplier before the player confirms.
- [ ] A soil test stays visibly pending for up to three days with an expected day, then arrives in the inbox.
- [ ] Going over eight hours shows the fatigue consequence before commitment and recovers overnight.
- [ ] A blocked assignment names the reason and offers the next valid action.
- [ ] Injured or absent hands never silently drop queued work; it stays visible and reassignable.

## Core dependencies (out of scope)

- The exact lab latency draw, ramp extension in peak seasons, field skill floor and fatigue formula live in the engine. The UX displays and explains them; it does not recompute them.
- Payroll penalties and workers' compensation math are engine-side. Show totals and plain-language reasons only.
- Off-duty life is intentionally not simulated; no housing, family or after-hours screens.
