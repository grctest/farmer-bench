# Livestock worker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-05-livestock-worker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - livestock hands can be hired, chores show on the herd board with bedding age and care-due chips, and night exposure is counted on the worker card, but there is no duty roster grid, no night-work disclosure at assignment, no attendance result on a duty, and no barn card that states the seven-day bedding threshold before welfare slides.

## What the prompt asks for

- A readable daily care routine: feed, water, bedding, clean, vaccinate, deworm, trim, shear, inspect, dispose, vet.
- Honest duty attendance: present, late, no-show, and what each cost the herd.
- Proactive welfare: bedding age, missed chores and night work visible before losses.
- A sustainable crew: night work paid attention, rested after, never hidden.
- A barn that rewards good management with healthier animals, fewer emergencies and steadier morale.
- A duty roster sheet, a barn card, a herd-health panel, a chore timeline and a livestock-hand empty state.
- Night chores tagged in text with a rest hint, and a roster preview showing days, hours, cost and night-work count before saving.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire a livestock hand | partial | partial | no | `hireRole` offers `Livestock hand` (`src/_astro/src/game/action-fields.ts:159-165`); the same generic hire form applies (`:633-648`); no role-specific skill or specialty guidance |
| Set a standing duty | partial | partial | no | `manage_workforce` carries `task`, `assignees` and `intervalDays` (`action-fields.ts:649-660`); duty records render as a flat list with status fields only (`src/_astro/src/components/game/people-desk.tsx:1209-1263, 1738-1760`); no week grid and no preview of days or night count |
| Assign tonight's watch | partial | partial | no | `assign_task` chore picker includes `night_check` and `lambing_watch` (`worker-task-wizard.tsx:17-33`); the engine charges night fatigue (`src/farmbench/engine/labor-system.ts:100-118`) and cover factors (`src/farmbench/engine/task-assignments.ts:229-240`); no moon tag or rest hint at assignment |
| Night-work chip on the hand | partial | partial | no | `nightExposureCount` renders as `Night work N` (`people-desk.tsx:433-435`) from the readiness projection (`src/farmbench/engine/observe-alerts.ts:4360`); no tomorrow-rest hint |
| Duty attendance (present, late, no-show) | partial | partial | no | Attendance is a task field (`src/_astro/src/game/crew-plan.ts:428`) shown on a delegation card (`people-desk.tsx:1354-1356`); `dutyStatus` is read (`crew-plan.ts:1004, 1039`) but no duty row shows a per-day attendance result |
| Review a chore (pass / fail) | partial | partial | no | `verify_task` opens from the in-review lane with Approve/Reject (`people-desk.tsx:1367-1388`); no reason note is captured from the board |
| Bedding age with threshold | partial | partial | no | `beddingAgeDays` from `readiness.herdCare` (`herd-plan.ts:99-137`) renders `Bedding Nd` turning destructive past 7 (`animals-desk.tsx:2155-2158`); the engine threshold lives in `livestock-husbandry.ts:789-819`; only a chip, never a sentence or a refresh verb |
| Barn / herd welfare card | partial | partial | no | Welfare band, score and premium multiplier on the herd board (`animals-desk.tsx:2980-3010`) from `welfareReadout` (`herd-plan.ts:1631-1692`); components list is plain text; no bedding meter, vet history or open-alert block |
| Herd health panel | partial | partial | no | Care-due chips include disease, quarantine and headroom (`animals-desk.tsx:2132-2170`); treatment clocks render on the herd page (`herd-plan.ts:1692-1730`); no vaccination-due list or diagnostics panel |
| Chore timeline | partial | partial | no | Species chores with due counts (`animals-desk.tsx:1580-1650`) from `desks.speciesChores` (`src/_elysia/app/src/protocol.ts:2452`); herd work sessions and fridge temperature (`animals-desk.tsx:85-160`) from `desks.herdWork` (`protocol.ts:2472`); no per-day status pills (done, late, missed, upcoming) |
| Missed chore stays visible | partial | partial | no | `Care due` and `Neglected` badges (`animals-desk.tsx:2144-2149`); no welfare or money consequence line and no cover button |
| Empty state for livestock hands | no | no | no | No livestock-hand-specific empty state exists; the generic `No workers are employed yet.` (`people-desk.tsx:520-521`) is the only text |
| AI cockpit chore timeline per day | no | no | no | `AIScreen` is a job launcher with log and timeline (`src/_astro/src/islands/AIScreen.tsx:1-120`); no duty, bedding or welfare view |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No roster grid.** Duties are list rows (`people-desk.tsx:1738-1760`); there is no chores x days matrix, no hand chips, no moon tag and no weekly hours or cost preview before `Save`.
- **Night work is silent at the moment of choice.** `assign_task` knows `night_check` and `lambing_watch` are night work (`task-assignments.ts:229-240`) but the wizard shows no night tag and no tomorrow-rest hint; the worker card only counts past exposure (`people-desk.tsx:433-435`).
- **Bedding has no threshold sentence and no verb.** The chip turns red past 7 days (`animals-desk.tsx:2156`) but never says `welfare starts dropping after 7` and offers no `Refresh bedding`.
- **A missed chore is a badge, not a consequence.** `Care due: feed, water` and `Neglected` (`animals-desk.tsx:2144-2149`) carry no welfare or money delta and no `Cover now`.
- **Attendance is not shown on the duty.** The task field exists (`crew-plan.ts:428`) but duty rows render only status-like fields (`people-desk.tsx:1218-1238`), so a no-show reads as an ordinary row.
- **The herd-health panel is a chip cluster.** Disease, quarantine and headroom are chips; there is no vaccination-due list, no diagnostics, no quarantine pen with days remaining and release criteria.
- **No barn card.** Welfare lives on the herd board, bedding on a chip, fridge on the herd-work card - three places, no one decision surface.
- **The AI job timeline is generic.** It shows tool calls and log lines, not chores, duty status or bedding age (`src/_astro/src/islands/AIScreen.tsx`).

## Proposed UX

- **Crew panel -> Livestock hands:** cards with skill, specialty badges (`milker`, `stockperson`), today's chores, fatigue, night-work count with a moon icon and a status chip.
- **Barn card (one per barn):** bedding freshness meter with `9 days old · welfare drops after 7`, welfare badge, last vet visit, next health tasks and open alerts, each with one verb (`Refresh bedding`, `Cover chore`, `Book vet`).
- **Duty roster sheet:** a week grid of chores x days with hand chips; night chores carry a moon plus `night work` text; `Add duty` uses a chore picker grouped by animal group, a hand picker with availability reasons, weekday chips defaulting to today, and a bounded start time.
- **Roster preview and receipt:** before `Save`, show days, total hours, wage cost and the night-work count; after `Save`, keep the sheet open with the saved rows plus `Add another` and `Done`.
- **Chore timeline:** today's chores with status pills (`done`, `late`, `missed`, `upcoming`), assignee and a one-click `Cover` on a missed row.
- **Cover receipt:** covering a missed chore shows the welfare and money result in its own receipt instead of clearing a red dot.
- **Night watch dialog:** defaults to the next rested hand, states `Night work: rest needed tomorrow`, and warns when the hand already has two night watches in a row.
- **Primary flow:** barn card says `Evening feed not covered` -> roster assigns a hand -> preview shows days, hours, cost and one night chore -> save receipt -> the timeline pill turns done at the evening pass -> bedding resets after `Refresh`.
- **Empty state:** `No livestock hands yet. Hire one to cover the barn, or keep the chores on your own list.`

## Data and server needs

- Project per-duty attendance results (present, late, no-show) from task assignments into the duty rows (`crew-plan.ts:304-318` reads the fields; `task-assignments.ts:1012-1035` produces them).
- Publish the night-work flag and the rest hint on the assignable chore list so the wizard can label `night_check` and `lambing_watch` before commitment (`task-assignments.ts:229-240`; `labor-system.ts:100-118`).
- Surface `BEDDING_DRY_DAYS` and the current welfare delta beside `beddingAgeDays` in `readiness.herdCare` (`livestock-husbandry.ts:789-819`; `observe-views.ts:4785-4903`).
- Expose the herd diagnostics already assembled for `herdCare` (kind, value, basis, day) that `herdCareRows` currently drops (`herd-plan.ts:99-137`).
- Add an AI job timeline card kind for chore events so the cockpit can replay a day (`src/_elysia/app/src/protocol.ts` job events; `AIScreen.tsx`).
- Add `CODE_TEXT` entries for the chore no-show and missed-chore notice codes (`language.ts:3-30`).

## Accessibility

- Arrow keys move across the roster grid by day and chore; Esc closes the sheet and returns focus to its trigger.
- Status pills pair colour with text and an icon (`done`, `late`, `missed`).
- Bedding age and welfare are numbers plus words, never only a coloured bar (`animals-desk.tsx:2156` is the model to extend).
- Reduced motion disables the day-timeline animation; the timeline is also readable as a list.
- Long chore names wrap, and the roster scrolls both ways with sticky headers.
- Night work is always labelled in text, not only by a moon icon.
- At 360 px the week grid becomes a per-day list with no horizontal overflow, and chips keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need daily care and can assign a worker to a chore.
- **Likely misconception:** one hand can cover everything. Night watches stack fatigue (`labor-system.ts:100-118`), bedding welfare starts dropping after seven days (`livestock-husbandry.ts:789-819`), and a missed chore costs more than the wage saved.
- **First success:** set a daily feed duty, see it executed on the chore timeline, and watch the welfare badge hold.
- **Teaching order:** the barn card alert, the roster grid, night-work tags, bedding refresh, then health tasks.
- **Safe practice:** the first barn needs only feed and water, and a missed chore is recoverable with `Cover now`.

## Usability risks

- **Leaving bedding past seven days** - prevention: the barn card shows the age and the threshold sentence; recovery: `Refresh bedding` restores welfare.
- **Stacking night watches** - prevention: the moon tag and the next-day rest hint appear at assignment; recovery: `Rest tomorrow` or `Assign someone else`.
- **Reading a row as done when the chore was missed** - prevention: pills pair colour with text and an icon; recovery: the missed row keeps its `Cover` button.
- **Assuming a no-show completed the chore** - prevention: the row stays open with `No one showed up`; recovery: `Cover chore`.
- **An empty cell read as "no chore"** - prevention: unattempted chores read `No one showed up`, never blank and never a done-style pill.
- **Bedding age missing read as fresh** - prevention: a barn with no bedding record says `No bedding record - inspect`, never 0 days; recovery: `Refresh bedding` creates the record.

## Emotional experience and pacing

- **Before:** responsibility for the barn.
- **During:** the rhythm of the week grid and small surprises.
- **After:** pride in a healthy herd; a clear consequence when a chore is missed.
- **Peak and ending:** a clean week with no welfare alerts is the peak; the nightly timeline is the ending. Remove the feeling that missed chores are silent.

## Juice and feedback moments

- **Chore done** (level 2): the pill turns done and the bedding or welfare value moves; reduced motion: instant pill; sound: none.
- **Missed chore alert** (level 1): the alert states the welfare and money consequence; reduced motion: same; sound: none.
- **Bedding refreshed** (level 2): the meter resets and the welfare badge steadies; reduced motion: instant reset; sound: none.

## Open questions

- Is the seven-day bedding threshold memorable after one warning?
- Does night work feel like a real cost, or just a label?
- Should the roster grid start as a list for first-week players?

## Acceptance criteria

- [ ] A student can set a daily feed duty and see it executed on the duty timeline without reading JSON.
- [ ] Duty status (present, late, no-show) is always visible and consequential.
- [ ] Bedding age is shown with the seven-day welfare threshold before it causes a loss.
- [ ] Night work is disclosed at assignment time and followed by a rest recommendation.
- [ ] Missed chores stay on screen with a one-click path to cover them.
- [ ] The player never sees a chore marked done that did not happen.
- [ ] The roster preview shows days, hours, cost and night-work count before saving, and saving ends in a receipt.
- [ ] A barn with no bedding record reads `No bedding record`, never 0 days, and an unattempted chore is never a blank or done cell.
- [ ] Roster sheet and barn card are axe clean, keyboard complete (arrow keys, Escape) and overflow-free at 360 px.
- [ ] A test names the behaviour: a missed chore keeps its alert and consequence, and a no-show never marks done.

## Core dependencies (out of scope)

- Welfare scoring math, attendance probabilities, injury rolls and night-fatigue recovery live in the engine; the UX shows the states and explains them (`livestock-husbandry.ts:789-819`; `labor-system.ts:100-118`).
- Off-duty life is not simulated; there is no housing or family screen to design.
- Exact herd-health effects of each chore are engine-driven; the UX surfaces the outcome and the contributing chores.
