# Livestock worker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-05-livestock-worker.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Husbandry chores, a herd health page, bedding and night-chore actions exist, and the engine tracks duties, night exposure and bedding age, but there is no livestock-hand card, no duty roster grid, no attendance timeline and no bedding-age threshold surface.

## What the prompt asks for

- Turn animal care into a readable daily routine: feed, water, bedding, clean, vaccinate, deworm, trim, shear, inspect, dispose, vet.
- Make duty attendance honest: present, late, no-show, and what each cost the herd.
- Make welfare proactive: bedding age, missed chores and night work appear before losses.
- Keep the crew sustainable: night work is disclosed, paid attention, rested after and never hidden.
- Reward a well-managed barn with healthier animals, fewer emergencies and steadier morale.
- Provide livestock-hand cards, a barn card, a duty roster sheet, a chore timeline, welfare alerts and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hire a livestock hand | partial | yes | no | `Hire a worker` Guided chore (`src/_astro/src/game/action-catalog.ts:425-430`); role `livestock` is accepted by `hire_worker` (`src/farmbench/tools/registry/labor.ts:330-360`) |
| Livestock-hand card with specialty and chores | partial | partial | no | Shared crew list shows skill/wage/fatigue/certs only (`src/_astro/src/components/game/workforce-panel.tsx:60-128`); `specialty`, `dutyCount` and `dutyStatus` are published on `crewReadiness` (`src/farmbench/engine/observe-views.ts:4054-4088`) but dropped by the workers projection (`src/_elysia/app/src/sessions/observation.ts:1049-1064`) |
| Barn/herd card with bedding age and welfare | partial | partial | no | Herd page has Home/Feed/Health/Breeding/Sell/History (`src/_astro/src/components/game/animals-desk.tsx:520-545`, `:680-760`); bedding appears only as a stale boolean on the map (`farm-board.tsx:105`) and a suggestion (`suggestions.ts:226-247`); `beddingAgeDays` and `neglected` sit unread in `readiness.herdCare` (`observe-views.ts:4135-4174`) |
| Duty roster sheet (week grid) | no | partial | no | Standing duties render as flat records (`people-desk.tsx:783-805`); the roster is a `manage_workforce` form (`src/farmbench/tools/registry/workforce.ts:93-128`) over `StandingDutyRecord` (`src/farmbench/engine/workforce.ts:136-166`) |
| Night watch with night-work tag and rest hint | partial | partial | no | `night_check` and `lambing_watch` are in the chore wizard (`worker-task-wizard.tsx:11-27`); night premium and morale cost are engine data (`src/farmbench/engine/task-assignments.ts:60-77`, `:220-221`) and recovery days live on `WorkerState` (`src/farmbench/engine/labor.ts:122-130`); none are shown |
| Chore timeline with done/late/missed pills | no | no | no | `dutyStatus` and `overdueDutyIds` are observed (`observe-views.ts:4088-4089`) but have no frontend; the queue table is static (`people-desk.tsx:887-955`) |
| Review a chore (pass/fail) | no | partial | no | `verify_task` is a Manual tool (`src/farmbench/tools/registry/delegation.ts:69-120`); no review card or reason entry in Guided Farm |
| Refresh bedding | yes | yes | no | `Set bedding` action (`action-catalog.ts:384-392`) over `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:344-351`); the form never shows the current age or the seven-day threshold |
| Train or certify a hand | partial | yes | no | Training card and exam attempts (`people-desk.tsx:996-1041`); `certify` action in `manage_workforce` (`workforce.ts:264-285`) |
| Coach or warn | no | partial | no | `coach_worker` / `warn_worker` are tools only (`src/farmbench/tools/registry/labor-performance.ts:23-67`) |
| Reassign a missed chore | partial | partial | no | Reassignment hints are read-only (`people-desk.tsx:957-994`; `crew-plan.ts:355-394`); no verb |
| AI chore timeline / replay | no | no | partial | The cockpit offers a raw log and a decision timeline (`src/_astro/src/islands/AIScreen.tsx:759-820`, `:951-992`), not a per-day chore replay |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No livestock-hand identity.** Specialty (`milker`, `stockperson`), assigned duties and today's duty status are computed in `observe-views.ts:4054-4088` and never reach a card.
- **Bedding welfare is a boolean.** The herd page cannot say `Bedding 9 days old - welfare starts dropping after 7` even though `beddingAgeDays` is published (`observe-views.ts:4158`).
- **Attendance is invisible.** Present/late/no-show outcomes are rolled at assignment settlement (`task-assignments.ts:1027-1122`) and the UI shows no pill, no consequence and no no-show recovery.
- **Night work is a plain chore name.** The `moon` tag, 1.25x premium, morale cost and next-day rest hint have no surface.
- **The roster is a form, not a schedule.** There is no week grid, no coverage read, and no way to see which days a chore is already covered.
- **Missed chores are silent.** Alerts feed the generic suggestion list, but no chore card stays open with `Cover now`.
- **No empty state that teaches.** The barn flow starts from the Animals desk (`animals-desk.tsx:935`) with no livestock-hand prompt.

## Proposed UX

- **Crew card - Livestock hands section:** one card per hand with specialty chips (`Milker`, `Stockperson`), `2 duties today`, fatigue with its number, and a status chip (`Available`, `On duty`, `Night watch`, `Injured`, `Off today`). A single `Open duty roster` button; the rest of the crew stays one disclosure down.
- **Barn card on the herd page:** a compact strip above the tabs with a bedding meter (`9 days - welfare drops after 7`), a welfare badge (`Steady`, `Slipping`, `At risk`), `Last vet visit`, and the open-alert count. It expands to the full herd health panel, never all at once.
- **Duty roster sheet (one sheet, progressive):** a week grid of chores x days with hand chips. Night rows carry a moon icon and the words `night work`; today's column is highlighted. A summary line reads `3 duties covered, 1 gap Thursday`. On narrow screens the grid becomes a day list.
- **Chore timeline - today:** a vertical list with status pills (`Done`, `Late`, `Missed`, `Upcoming`), the assigned hand and hours. A missed row stays open with `Cover now`, `Reassign` and `Review schedule`.
- **Assignment preview:** before saving a duty, show `2 h x 3 days`, wage, `night work: +25% and rest tomorrow`, and the days affected. The player sees the cost of a night watch before committing.
- **Review card:** `Pass` or `Send back` with a short reason, and the chore stays in the hand's list until resolved.
- **Reassign verb:** from a missed or blocked row, pick another hand from a filtered list that shows fatigue and specialty, keeping the chore and its due day.
- **Empty state:** `No livestock hands yet. Hire one to cover the barn, or keep the chores on your own list.` with `Hire` and `See chores`.
- **Primary flow:** the barn strip says `Bedding 9 days old` -> `Refresh bedding` opens pre-targeted -> the player picks a hand and sees `0.5 h, fatigue 38 -> 38` -> confirms -> the meter resets and the welfare badge steadies -> tomorrow the roster shows the next duty and any gap.

## Data and server needs

- Extend the workers projection (`src/_elysia/app/src/sessions/observation.ts:1049-1064`) with `specialty`, `dutyCount`, `dutyStatus`, `overdueDutyIds`, `standingDuties`, `nightWorkExposure`, `nightExposureCount`, `noShowProb`, `hoursUsedToday` and `timeOffDays` from `observe-views.ts:4054-4098`.
- Type and surface `readiness.herdCare` (`protocol.ts:955` is `unknown`): `herdId`, `beddingAgeDays`, `neglected`, `due`, `withdrawalTicks`, `disease`, `dueDay` (`src/farmbench/engine/observe.ts:1629-1648`).
- Add a typed task-assignment view with `attendance` (`present` / `late` / `no_show`), `status`, `workerId`, `kind`, `hours` and `instructionQuality` from `task-assignments.ts:852-1122`.
- Project the standing-duty roster (`duties`, `completions`, `overdue`) as a bounded `desks.readiness.duties` view rather than records only (`workforce.ts:217-300`, `:824-847`).
- Include `wagesPayableCents` and per-hand accrued pay (`src/farmbench/engine/labor.ts:134-147`).
- Add a reassign route for open chores and a `coverChore` preview that reuses `assign_task` validation with the existing due day.

## Accessibility

- Keyboard path through the roster grid with arrow keys for days and chores; Esc closes the sheet and returns focus.
- Status pills pair colour with text and an icon (`Done`, `Late`, `Missed`).
- Bedding age and welfare are numbers plus words, not only a coloured bar.
- Reduced motion disables the day-timeline animation; the timeline is also readable as a list.
- Long chore names wrap rather than truncate; the roster scrolls both ways with sticky headers.
- Night work is always labelled in text, not only by a moon icon.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need daily care and can assign a worker to a chore.
- **Likely misconception:** one hand can cover everything. Night watches stack fatigue, bedding welfare starts dropping after seven days, and a missed chore costs more than the wage saved.
- **First success:** set a daily feed duty, see it executed on the chore timeline, and watch herd welfare hold.
- **Teaching order:** the barn card alerts, the roster grid, night-work tags, bedding refresh, then health tasks.
- **Safe practice:** the first barn needs only feed and water, and a missed chore is recoverable with `Cover now`.

## Usability risks

- **Leaving bedding past seven days** - prevention: the barn card shows the age and the threshold sentence; recovery: `Refresh bedding` restores welfare.
- **Stacking night watches** - prevention: the night-work chip and next-day rest hint appear at assignment; recovery: `Rest tomorrow` or `Assign someone else`.
- **Reading a status pill as done when the chore was missed** - prevention: pills pair colour with text and an icon; recovery: the missed alert stays open with a cover button.
- **Assuming a no-show completed the chore** - prevention: the chore card stays open with `No one showed up`; recovery: `Cover chore`.
- **Treating welfare as a settled number** - prevention: the badge is a band beside the raw readings and any projection is tagged `estimate`; recovery: the journal posts the settled change.

## Emotional experience and pacing

- **Before:** responsibility for the barn and a fresh roster.
- **During:** the rhythm of the week grid and small surprises at each day's chores.
- **After:** pride in a healthy herd; a clear, fair consequence when a chore is missed.
- **Peak and ending:** a clean week with no welfare alerts is the peak; the nightly timeline is the ending. Remove the feeling that missed chores are silent.

## Juice and feedback moments

- **Chore done** (level 2): the status pill turns done and the bedding or welfare value moves; reduced motion: instant pill; sound: none.
- **Missed chore alert** (level 1): the alert states the welfare and money consequence; reduced motion: same; sound: none.
- **Bedding refreshed** (level 2): the bedding meter resets and the welfare badge steadies; reduced motion: instant reset; sound: none.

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
- [ ] The result is visible in the journal/inbox and inspectable.

## Core dependencies (out of scope)

- The welfare scoring math, attendance probabilities, injury rolls and night-fatigue recovery live in the engine; the UX shows the states and explains them.
- Off-duty life is not simulated; there is no housing or family screen to design.
- The exact herd-health effect of each chore is engine-driven; the UX surfaces the outcome and the contributing chores.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - delegation board
- **Still open** (this report's own Gaps):
  - **No livestock-hand identity.** Specialty (`milker`, `stockperson`), assigned duties and today's duty status are computed in `observe-views.ts:4054-4088` and never reach a card. - still open
  - **Bedding welfare is a boolean.** The herd page cannot say `Bedding 9 days old - welfare starts dropping after 7` even though `beddingAgeDays` is published (`observe-views.ts:4158`). - still open
  - **Attendance is invisible.** Present/late/no-show outcomes are rolled at assignment settlement (`task-assignments.ts:1027-1122`) and the UI shows no pill, no consequence and no no-show recovery. - still open
  - **Night work is a plain chore name.** The `moon` tag, 1.25x premium, morale cost and next-day rest hint have no surface. - still open
  - **The roster is a form, not a schedule.** There is no week grid, no coverage read, and no way to see which days a chore is already covered. - still open
  - **Missed chores are silent.** Alerts feed the generic suggestion list, but no chore card stays open with `Cover now`. - still open
  - **No empty state that teaches.** The barn flow starts from the Animals desk (`animals-desk.tsx:935`) with no livestock-hand prompt. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
