# Waste duty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-06-waste-duty.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The waste engine is deep - eleven duty kinds, a weekly collection interval, a 24-72 hour dead-stock clock, a 14-day notice with a daily fine, spill liability and pollution-rider math - but the dashboard reduces all of it to an "Open waste duties" count and a read-only deadline list, so there is no duty board, countdown, notice card, rider card or penalty history.

## What the prompt asks for

- The duty wheel made legible: eleven duty kinds, each with a due date and a consequence.
- The recurring rhythm taught: weekly collection, the 24-72 hour dead-stock window, the 14-day notice to comply.
- The cost of a miss in plain money, plus the recovery step.
- The pollution rider made understandable: coverage, premium, when to activate.
- A real urgency ladder - calm board, amber due-soon, red overdue - without panic.
- Full recoverability: a missed pickup is a fee and a reschedule, never a lost season.
- A Guided Farm Waste card in the Manure hub, an urgent dead-stock banner, an inbox notice for a compliance letter.
- Manual access through the tool index and a Compliance > Waste records directory.
- An AI trace of what the model scheduled, missed or paid.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Duty board with eleven duties, due dates, status and penalty | partial | partial | partial | `manure-desk.tsx:209-211` only counts matching deadlines/alerts into a badge; no per-duty rows exist; the eleven kinds are defined in `waste-system.ts:91-102` |
| Schedule a weekly collection and see a receipt | partial | partial | no | `collect_waste` (`operations.ts:193-240`) stamps `lastCollectionDay` and charges the `container_return` duty; `get_waste_status` (`operations.ts:40-160`) is a raw tool form; no date picker, no receipt card |
| Dead-stock countdown, animal list, disposal options | no | partial | partial | disposal only through `manage_predation action=dispose` or an animal-care task (`animal-care.ts:643-740`); overdue notice at `predation.ts:1045`; no countdown card anywhere |
| Notice-to-comply countdown and response | no | no | partial | notices arrive as raw alert text (`journal-panel.tsx:346-361`, `observe-views.ts:4527-4580`); no response tool is mapped for a `NOTICE_TO_COMPLY` notice (`observe-alerts.ts:3905-3915`); the 14-day window is `waste-system.ts:47` |
| Pollution rider quote, coverage and activation | partial | partial | no | a quick-action button at `manure-desk.tsx:445-466` or the tool form (`manure.ts:856-928`); premium is 10% of cap (`waste-system.ts:883-893`); no status, coverage or premium card |
| Penalty history per miss with fine and resolution | no | partial | partial | fines post to the ledger (`waste-system.ts:532-546`, `597-610`); journal turn entries show codes (`journal-panel.tsx:290-310`); no waste-specific history |
| Urgency ladder (calm / amber / red) | no | no | no | waste alerts render as plain text with no severity (`journal-panel.tsx:352-360`) |
| Spill report, containment and liability | partial | partial | partial | `get_spill_status` and `contain_spill` (`operations.ts:150-190`, `323-380`); reportability math `waste-system.ts:199-266`; no spill card or "report" verb |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **The duty wheel is a number.** The Manure desk's only waste signal is `Open waste duties: N` (`manure-desk.tsx:257-278`); the player cannot see which duty is due, when, or what a miss costs.
- **Dead stock has no card.** The 24-72 hour deadline (`waste-system.ts:71-74`, `358-373`) surfaces only inside an overdue notice sentence (`predation.ts:1045`); there is no countdown, animal list or disposal chooser.
- **Notices are unactionable text.** `AlertsTab` prints the first ten alert summaries as plain lines (`journal-panel.tsx:346-361`) even though actionable notices carry `enablingTool` (`observe-views.ts:4527-4552`).
- **No notice-to-comply surface.** The notice, its issue day, the 14-day countdown and the $5/day fine (`waste-system.ts:47-56`, `395-425`) never appear as a card with a Respond verb.
- **The rider is invisible.** The persisted rider (`extendedSystems.pollutionRider`, `waste-system.ts:919-947`) has no id, so it never becomes a record for the desk; the only player verb is an unlabeled quick action.
- **Penalty history is not kept as waste history.** Fines are ledger lines and generic turn entries; there is no list of miss → cause → fine → resolution.
- **The collection schedule is derived, not shown.** `get_waste_status` explains `collectionDaySource` in tool JSON (`operations.ts:97-135`), but the desk shows only a days-to-full badge.
- **Related duties read as tool ids.** `dutyLine` appends `titleCase(enablingTool)` (`manure-desk.tsx:161-169`), producing text like "Notice to comply · in 9d · Get waste status".
- **The urgency ladder does not exist.** Dead-stock, notice and routine pickup all arrive through the same alert channel at the same volume.
- **Nothing is capped or aged.** Alerts and deadlines are sliced to ten in the journal (`journal-panel.tsx:352`, `370`) and notices cap at 100 (`observe-views.ts:31`), so an old notice can silently drop.
- **No teaching.** The tutorial chain stops at plant, tend, harvest, sell and day 7 (`tutorial.ts:74-107`); no waste objective exists.

## Proposed UX

- **Waste duties card** at the top of the Manure hub, above the structures list: a week header ("Waste duty board - week 31"), three summary chips (`Overdue 1`, `Due soon 2`, `Clear 8`), and a rider pill (`Rider active · $5,000 cap` or `No rider`).
- **Urgent banner**, rendered only when a dead-stock clock, a notice deadline or an uncontained spill is live: one red-bordered card with the duty name, an hours or days countdown, the affected ids, and two buttons (`Dispose now`, `View notice`). It is announced once and does not follow the player.
- **Duty board table**: columns Duty, Next due, Status, If missed, Action. Rows for the eleven kinds, grouped `Routine` (collection, containers, oil, tyres, twine, dust) and `Urgent` (dead stock, spill cleanup, manure storage, well decommission, noxious weeds). A row expands into a drawer with interval, last done, cost, penalty and one primary verb.
- **Collection flow**: `Schedule collection` → date field defaulting to the next weekly slot derived from the last pickup → preview (`Pickup fee $40`, `Missed-pickup penalty avoided $5 + rebooking`) → confirm → receipt line and the row resets to Clear with the next date.
- **Dead-stock flow**: card → disposal method (`Renderer $50`, `Compost $15 - needs a hot pile`) → animal list → preview → receipt. `Dispose now` stays enabled after the deadline and shows the late fine instead of hiding.
- **Notice card**: notice type, issue day, "9 of 14 days left", what is asked, and `Respond` opening the mapped report form prefilled.
- **Rider card**: status, cap, premium quote (`10% of cap`), a one-sentence coverage summary, and `Activate` with a cap input and a confirm that states the premium.
- **Penalty history**: a year-grouped list of each miss with fine, cause and how it was resolved.
- **Empty state**: "No waste duties yet. They start when you have animals or stored manure." with a link to the animals desk.
- **Progressive disclosure**: summary chips → board row → drawer → the underlying tool form. The board never opens more than one drawer.

## Data and server needs

- A typed `desks.waste` projection (or a dedicated waste record family) carrying: duties (`kind`, `dueDay`, `daysUntil`, `status`, `penaltyCents`, `costCents`, `enablingTool`, `lastDoneDay`), dead stock (`herdId`, `head`, `oldestAgeHours`, `deadlineHours`, `methods[]` with cost), notices (`id`, `code`, `day`, `deadlineDay`, `fineCents`, `enablingTool`), spills (`id`, `quantity`, `reportable`, `containedAt`, `liabilityCents`), rider (`active`, `capCents`, `premiumCents`), and `lastCollection` (`day`, `yearIndex`, `nextDueDay`).
- `get_waste_status` and `get_spill_status` already return most of the collection and spill facts (`operations.ts:40-190`); fold them into the desk projection instead of leaving them as raw tool output.
- `pollutionRiderFor` and `pollutionRiderPremiumCents` (`waste-system.ts:889-947`) need a read path; only `activate_pollution_rider` returns them today (`manure.ts:856-928`).
- Spill and fine notices already carry `enablingTool` (`observe-alerts.ts:3908-3915`); render it as a button rather than a title-cased word, and map a response tool for a notice to comply.
- `records.ts` deliberately skips `notices` (`records.ts:17-30`); project them explicitly in the waste desk instead of relying on the record walk.
- Keep cents in the payload and format dollars in the view; do not round the rider cap or the fines.

## Accessibility

- The countdown is text first ("about 41 h left, due day 214 at 06:00") with a static bar; no ticking seconds, no pulse-only urgency.
- Status chips carry a word, an icon and a shape, never colour alone.
- The board is a real table with a caption, column headers and row headers; each row is keyboard-expandable and the drawer receives focus.
- The dead-stock banner uses `role="status"` with polite announcement once, and never steals focus.
- Money is tabular with units (`$5.00`, not `500c`), and the rider premium is labelled as an estimate of 10% of the chosen cap.
- `prefers-reduced-motion` removes the overdue pulse (`global.css:216-224`); the information stays in text.
- Row actions keep a visible focus ring and a hit target of at least 24 px.

## Player mental model and learnability

- **Prerequisites:** the student has animals or stored manure and can read a due date on a task board.
- **Likely misconception:** "waste duty" means the weekly trash pickup. The board separates the weekly wheel from the hour-scale dead stock and the day-scale notice, and the urgent banner is the only red thing.
- **First success:** schedule one weekly collection, see the row return to Clear and a receipt post.
- **Teaching order:** board and summary chips → collection → dead-stock window → notice to comply → pollution rider.
- **Safe practice:** every miss leaves a priced history entry and a next step, so the week can be replayed in practice mode without score pressure.

## Usability risks

- **Treating the dead-stock window like a weekly chore** - prevention: the hours countdown lives in a single red banner and the dead-stock row is sorted first; recovery: `Dispose now` remains available after the deadline with the fine shown.
- **Ignoring a notice to comply** - prevention: the notice card shows "9 of 14 days left" and a Respond action; recovery: a late response explains the escalation and the accruing daily fine.
- **Activating the rider without understanding coverage** - prevention: the confirm step shows cap, premium and what is absorbed before it is bought; recovery: the spill card shows either rider cover used or liability due.
- **Trusting a calm board while a duty is due soon** - prevention: amber Due soon chips appear before red Overdue; recovery: the penalty history shows each miss and how it was cleared.
- **Reading a cents-denominated notice as dollars** - prevention: every notice card formats money with units; recovery: the ledger line is linked from the card.

## Emotional experience and pacing

- **Before:** a mild weekly hum - the wheel turns whether the player looks or not.
- **During:** triage. Routine rows are quiet; the dead-stock timer is sharp, narrow focus.
- **After:** relief when the board is calm and the rider is in place.
- **Peak and ending:** clearing a closing dead-stock window is the peak; a clean-year streak and an untouched rider cap is the ending. Remove panic from routine pickups.

## Juice and feedback moments

- **Collection scheduled** (level 1): the row's date settles into place and the status chip returns to Clear after pickup; reduced motion: instant row update; sound: none.
- **Dead-stock resolved** (level 2): the countdown collapses into one receipt line and the banner retracts once; reduced motion: static banner removal; sound: none.
- **Notice responded** (level 1): the countdown stops and the card seals with a receipt id; reduced motion: same; sound: none.
- **Rider activated** (level 2): the card flips to Active with the premium and cap; reduced motion: static state; sound: a soft stamp, opt-in only.
- **Overdue chip** (level 1 maximum): one pulse on arrival, never a loop; reduced motion: no pulse; sound: none.

## Open questions

- Is one red banner enough for the dead-stock window, or does it need to persist across screens until resolved?
- Do students learn the rider's value before a spill, or only after an uninsured one teaches it expensively?
- Eleven duties: should the board start with three and unlock the rest, or show all from day one?
- Do players read "waste duty" as environmental compliance, as trash pickup, or as both?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All duties, their due dates and their consequences are visible in one board.
- [ ] A weekly collection can be scheduled and its receipt appears in the ledger.
- [ ] The dead-stock window is urgent, visible and recoverable.
- [ ] A notice to comply shows the countdown and a response action.
- [ ] Missing a duty posts a specific penalty and a recovery step, never a silent failure.
- [ ] The pollution rider can be quoted, activated and understood.
- [ ] The board is readable by keyboard and screen reader.

## Core dependencies (out of scope)

- A per-duty schedule with due dates for all eleven kinds is engine work; today only collection, spills, notices and the rider persist.
- The eleven duty kinds, the weekly interval, the dead-stock hour window, the notice days and the fine amounts are engine constants (`waste-system.ts:41-117`).
- The pollution rider premium rate, cap and liability math are engine pricing (`waste-system.ts:883-947`).
- Whether disposal compounding applies under a ruleset is engine configuration.
- The Night tick that advances waste deadlines and posts fines is server-side; the UI reflects settled state.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - typed manure/value-added/postharvest slices
  - Manure hub
- **Still open** (this report's own Gaps):
  - **The duty wheel is a number.** The Manure desk's only waste signal is `Open waste duties: N` (`manure-desk.tsx:257-278`); the player cannot see which duty is due, when, or what a miss costs. - still open
  - **Dead stock has no card.** The 24-72 hour deadline (`waste-system.ts:71-74`, `358-373`) surfaces only inside an overdue notice sentence (`predation.ts:1045`); there is no countdown, animal list or disposal chooser. - still open
  - **Notices are unactionable text.** `AlertsTab` prints the first ten alert summaries as plain lines (`journal-panel.tsx:346-361`) even though actionable notices carry `enablingTool` (`observe-views.ts:4527-4552`). - still open
  - **No notice-to-comply surface.** The notice, its issue day, the 14-day countdown and the $5/day fine (`waste-system.ts:47-56`, `395-425`) never appear as a card with a Respond verb. - still open
  - **The rider is invisible.** The persisted rider (`extendedSystems.pollutionRider`, `waste-system.ts:919-947`) has no id, so it never becomes a record for the desk; the only player verb is an unlabeled quick action. - still open
  - **Penalty history is not kept as waste history.** Fines are ledger lines and generic turn entries; there is no list of miss → cause → fine → resolution. - still open
  - **The collection schedule is derived, not shown.** `get_waste_status` explains `collectionDaySource` in tool JSON (`operations.ts:97-135`), but the desk shows only a days-to-full badge. - still open
  - **Related duties read as tool ids.** `dutyLine` appends `titleCase(enablingTool)` (`manure-desk.tsx:161-169`), producing text like "Notice to comply · in 9d · Get waste status". - still open
  - **The urgency ladder does not exist.** Dead-stock, notice and routine pickup all arrive through the same alert channel at the same volume. - still open
  - **Nothing is capped or aged.** Alerts and deadlines are sliced to ten in the journal (`journal-panel.tsx:352`, `370`) and notices cap at 100 (`observe-views.ts:31`), so an old notice can silently drop. - _likely addressed - verify_ (wave: "typed manure/value-added/postharvest slices")
  - **No teaching.** The tutorial chain stops at plant, tend, harvest, sell and day 7 (`tutorial.ts:74-107`); no waste objective exists. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
