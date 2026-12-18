# Livestock worker - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-05-livestock-worker.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — rich worker readiness, no duty roster or welfare loop.** The People desk's `WorkerCard` surfaces exactly the human-side signals a barn needs: morale, fatigue band, duty count with overdue duty ids, night-work exposure count, stock-chores qualified list, parlour-milking qualification, no-show probability and blocked capabilities with alternatives (`src/_astro/src/components/game/people-desk.tsx:325-441`), and `workerReadiness` reads them all from the server projection (`src/_astro/src/game/crew-plan.ts:954-1060`). A `DutyRow` and delegation board exist (`people-desk.tsx:1208-1262,1264-1370`). But there is no weekly roster grid with day/chore cells, no barn card with bedding age and a seven-day welfare threshold, no chore timeline with done/late/missed pills, no overtime/night-work preview at assignment, and no "Cover chore" recovery from a missed-duty alert. The crew is visible; the *barn routine* is not.

## What the prompt asks for

- Turn animal care into a readable daily routine: feed, water, bedding, clean, vaccinate, deworm, trim, shear, inspect, dispose, vet.
- Make duty attendance honest: present, late, no-show, and what it cost the herd.
- Make welfare proactive: bedding age, missed chores and night work show up before losses.
- Keep the crew sustainable: night work is paid attention, rested after and never hidden.
- Reward a well-managed barn with healthier animals, fewer emergencies and steadier morale.
- Guided Farm livestock hands, barn/herd card, duty roster sheet, welfare alerts, daily journal.
- Manual workforce, standing-duty, delegation and payroll tools with duty/review forms.
- AI per-day chore timeline with duty status, bedding age, night-work exposure and welfare readings.
- Roster controls: chore picker grouped by animal group, hand picker with availability reasons, weekday multi-select default today, bounded start time; preview days/hours/cost/night count before Save.
- Deal line before commitment and in-dialog receipts for duty save and covered chore.
- Accessibility: keyboard roster grid with arrow keys, status pills with text + icon, numbers plus words, reduced motion, long names wrap, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = a projection or form exists but the decision-critical piece is missing; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Livestock hand card with skill/specialty/status | partial | yes | no | Worker card with role, specialty, morale, fatigue, status badges (`people-desk.tsx:300-368`) |
| Stock-chores / parlour qualification shown | partial | yes | no | "Can bind: ... · parlour milking qualified" (`people-desk.tsx:389-406`) |
| Duty count + overdue duty ids | partial | yes | no | "Duties N · overdue ..." (`people-desk.tsx:415-421`); `overdueDutyIds` (`crew-plan.ts:974,1020`) |
| Night-work exposure + rest hint | partial | yes | no | "Night work N" badge (`people-desk.tsx:425-436`); no rest hint at assignment |
| Weekly roster grid with day/chore cells | no | no | no | `DutyRow` is a generic record list (`people-desk.tsx:1208-1262`); no grid |
| Chore picker grouped by animal group | no | no | no | `manage_workforce.task` is a plain label (`action-fields.ts:675`); no grouped picker |
| Weekday multi-select + bounded start time | no | no | no | No roster form override exists |
| Duty preview days/hours/cost/night count | no | no | no | No roster preview in `people-desk.tsx` |
| Barn card bedding age + 7-day threshold | no | no | no | No bedding projection in `src/_astro/src/game` |
| Chore timeline with done/late/missed pills | no | no | no | Delegation lanes, not a chore timeline (`people-desk.tsx:1311-1313`) |
| Missed-chore alert with Cover now | no | partial | no | Generic "critical unreviewed" banner (`people-desk.tsx:1296-1309`), not chore-specific |
| Health-sensitive chores need owner review | no | partial | no | `set_autonomy_policy` generic (`people-desk.tsx:569-571`); no health-chore flag |
| Duty save / cover receipt | no | no | no | Shared receipt stage unused (`game-flows.tsx:216,295`) |
| AI chore timeline view | no | no | no | No such job view |

## Gaps

- **No roster grid.** `DutyRow` renders a record's kind, id, label and status fields (`people-desk.tsx:1217-1237`); there is no week grid of chores × days with hand chips, no sticky headers and no arrow-key navigation. The prompt's core automation surface is a list, not a roster.
- **No barn care state.** `crew-plan.ts` has no bedding, welfare or herd-health projection; `water-plan.ts`'s `winterisationChecklist` recognises "drain/purge" but not bedding. The seven-day welfare threshold and "No bedding record — inspect" state have no data source in the UI.
- **Chore attendance is a field, not a consequence.** The delegation board shows `attendance ${row.attendance}` as text (`people-desk.tsx:1353-1355`), with no welfare or money result afterwards and no `Cover chore` button.
- **Night work is a label, not a cost.** The "Night work N" badge (`people-desk.tsx:425-436`) has no rest recommendation at assignment and no next-day fatigue preview.
- **Health chores are undifferentiated.** The generic blocked-capabilities line (`people-desk.tsx:407-414`) does not mark vaccinate/deworm/vet as owner-review-only; `parlorQualified` is shown (`people-desk.tsx:399-401`) but no health-task gate exists.
- **Raw ids everywhere.** Worker/duty/task ids render in mono (`people-desk.tsx:324,1224,1331`); `manage_workforce.assignees` is a multiselect of ids (`action-fields.ts:679-683`).
- **No receipts.** Duty save and covered chore have no in-dialog receipt stage (`game-flows.tsx:216,295`).
- **No "Cover chore" recovery from an alert.** `CoverageGapList` suggests "check in with the worker" for low morale (`people-desk.tsx:487-500`) but there is no one-click cover for a missed chore.

## Proposed UX

- **Barn/herd card** (Guided Farm): bedding freshness meter with age in days and the "welfare starts dropping after 7" sentence, welfare badge, last vet visit, next health tasks and open alerts. Empty: "No bedding record — inspect", never `0 days`.
- **Duty roster sheet:** a week grid of chores × days with hand chips; night chores carry a moon icon **and** a "night work" text tag. `Add duty` uses a chore picker grouped by animal group, a hand picker with availability reasons, weekday multi-select chips defaulting to today, and a bounded start time. Preview shows days, hours, wage cost and night-work count before `Save`; end on a receipt with saved rows, weekly hours and cost plus `Add another`/`Done` (`game-flows.tsx:216,295`).
- **Assignment of night watch:** "Night check / Lambing watch" with a hand defaulted to the next rested one and a visible "needs rest tomorrow" hint on the confirm block — not only a badge after the fact.
- **Chore timeline:** today's chores with status pills (`done`, `late`, `missed`, `upcoming`) pairing colour with text + icon; a missed chore stays open with "No one showed up" and a `Cover chore` button that opens a priced recovery receipt showing the welfare and money result.
- **Health tasks:** vaccinate/deworm/vet are flagged "needs owner review" unless a policy explicitly allows delegation; show the gate on the chore row with an enabling action, reusing `SaleGateBanner`'s reason + remedy pattern (`sale-gate-banner.tsx:70-132`).
- **Human side:** keep morale/no-show/injury badges (`people-desk.tsx:317-368`) and add "Unavailable: injured, back in N days" on queued chores with reassign.
- **Per mode:** Guided Farm starts with feed + water only and a recoverable missed chore; Manual keeps the standing-duty, delegation and payroll tools; the AI cockpit shows a per-day chore timeline with duty status, bedding age, night exposure and welfare readings, with `humanizeTool` labels (`decision-trace-panel.tsx:48-50`), no celebration of routine chores.

## Data and server needs

- Publish a barn/welfare slice: `beddingAgeDays`, `welfareBand`, `lastVetDay`, `healthTasksDue[]`, and a `no-bedding-record` state distinct from zero.
- Publish a roster projection: `duties[]` with `choreGroup`, `handLabel`, `weekdays[]`, `startTime`, `hoursPerWeek`, `costCents`, `nightWorkCount`, plus `attendance` states (`present|late|no-show|upcoming`) and per-chore consequence lines.
- Publish owner-review flags for health-sensitive chores and a `coverChore` enabling action with a priced result.
- Return duty-save and cover receipts (rows, weekly hours, cost, welfare/money result) into inbox/journal. Privacy: farm labour and animal-health data; AI cockpit calls keep autonomy labels.

## Accessibility

- Keyboard path through the roster grid with arrow keys for days and chores; Escape closes sheets with focus returned (`action-dialog.tsx:166,264`); status pills pair colour with text + icon.
- Bedding age and welfare written as numbers plus words, not just a coloured bar; reduced motion disables the day-timeline animation and the timeline is also readable as a list (`global.css:216-218,263-264`).
- Long chore names wrap rather than truncate; the roster scrolls both ways with sticky headers; night work is always labelled in text, not only by a moon icon.
- At 360 px the week grid becomes a per-day list with no horizontal overflow; hand chips and status pills keep 44 px targets; axe serious/critical clean; each grid cell's accessible name is the visible chore, day and hand, not a coordinate.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need daily care and can assign a worker to a chore.
- **Likely misconception:** one hand can cover everything. Night watches stack fatigue, welfare drops after seven days of stale bedding, and a missed chore costs more than the wage saved.
- **First success:** set a daily feed duty, see it executed on the chore timeline, and watch herd welfare hold.
- **Teaching order:** barn card alerts → roster grid → night-work tags → bedding refresh → health tasks.
- **Safe practice:** the first barn needs only feed and water, and a missed chore is recoverable with `Cover now`.

## Usability risks

- **Leaving bedding past seven days** - prevention: barn card shows age and threshold sentence; recovery: `Refresh bedding` restores welfare.
- **Stacking night watches** - prevention: night chip and next-day rest hint at assignment; recovery: `Rest tomorrow` or `Assign someone else`.
- **Status pill read as done when chore was missed** - prevention: pills pair colour with text and icon; recovery: missed-chore alert stays open with a cover button.
- **No-show assumed complete** - prevention: chore card stays open with "No one showed up"; recovery: `Cover chore`.
- **Empty cell read as "no chore" instead of unattempted** - prevention: unattempted chores show `No one showed up`, never a blank or done-style pill; recovery: `Cover chore` from the cell.
- **Bedding age missing read as fresh** - prevention: `No bedding record — inspect`, never `0 days`; recovery: `Refresh bedding` creates the record.
- **`Cover chore` disabled by no available hand** - prevention: button states "No rested hand — Hire or Rest first" with both actions beside it; recovery: those actions open the crew panel with focus returned.

## Emotional experience and pacing

- **Before:** responsibility for the barn. **During:** the rhythm of the week grid and small surprises.
- **After:** pride in a healthy herd; a clear consequence when a chore is missed.
- **Peak and ending:** a clean week with no welfare alerts is the peak; the nightly timeline is the ending. Remove the feeling that missed chores are silent.

## Juice and feedback moments

- **Chore done** (level 2): status pill turns done and bedding/welfare value moves; reduced motion: instant pill; sound: none.
- **Missed chore alert** (level 1): alert states welfare and money consequence; reduced motion: same; sound: none — a knock, not a jackpot.
- **Bedding refreshed** (level 2): bedding meter resets and welfare badge steadies; reduced motion: instant reset; sound: none.

## Open questions

- Is the seven-day bedding threshold memorable after one warning?
- Does night work feel like a real cost, or just a label?
- Should the roster grid start as a list for first-week players?
- Should health chores be owner-review-only by default, or opt-in per policy?

## Acceptance criteria

- [ ] A student can set a daily feed duty and see it executed on the duty timeline without reading JSON.
- [ ] Duty status (present, late, no-show) is always visible and consequential.
- [ ] Bedding age is shown with the seven-day welfare threshold before it causes a loss.
- [ ] Night work is disclosed at assignment with a rest recommendation.
- [ ] Missed chores stay on screen with a one-click cover path.
- [ ] A chore is never marked done when it did not happen.
- [ ] A barn with no bedding record reads `No bedding record`, never `0 days`; an unattempted chore is not a blank or done cell.
- [ ] Saving a duty ends in a receipt with rows, weekly hours and cost.
- [ ] No raw tool name, JSON, worker id, chore id or duty id appears on a player surface.
- [ ] At 360 px the roster becomes a per-day list with no horizontal overflow, 44 px targets and axe-clean.
- [ ] A test names that a missed chore keeps its alert and consequence and a no-show never marks done.

## Core dependencies (out of scope)

- Welfare scoring math, attendance probabilities, injury rolls and night-fatigue recovery live in the engine (`src/farmbench/engine/...`); the UX shows states and explains them.
- Off-duty life is not simulated — no housing or family screen.
- Exact herd-health effects of each chore are engine-driven; the UX surfaces the outcome and contributing chores.
- A barn/welfare slice and roster projection must be published before the UI can promise the bedding threshold and grid described here.
