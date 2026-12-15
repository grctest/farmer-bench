# Waste duty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-06-waste-duty.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Manure hub's Waste duties board already sorts overdue, due-soon and clear rows out of the generic deadline and alert stream, shows rider cover, groups penalties by year and puts a Respond button on notices; but the eleven duty kinds, their intervals and their published costs never reach the board (it says so inline), the dead-stock 24-72 hour clock is a generic "Disposal" slice on the Market desk, the notice countdown and per-day fine are not shown, and the rider opens a raw whole-cents form with no premium quote.

## What the prompt asks for

- A legible duty wheel: eleven duty kinds, each with a due date and a consequence.
- The recurring rhythm taught: weekly collection, a 24-72 hour dead-stock window, a 14-day notice to comply.
- The cost of a miss in plain money, plus the recovery step.
- The pollution rider made understandable: what it covers, what it costs, when to activate it.
- A real urgency ladder - calm board, amber due-soon, red overdue - without panic.
- Full recoverability: a missed pickup is a fee and a reschedule, never a lost season.
- Guided Farm: a Waste duties card in the Manure hub with a weekly board, an urgent dead-stock banner and an inbox notice for a compliance letter.
- Manual: More Tools > Manure > Waste (view duties, schedule collection, dispose of stock, activate rider); Records > Compliance > Waste.
- AI cockpit: what the model scheduled, missed or paid, in the trace.
- A duty-board grid - name, next due, status chip, penalty if missed, next action - and a dead-stock card with an hours countdown, animal list, disposal options and pickup request that is the loudest card when active.
- A notice-to-comply card (type, issue date, 14-day countdown, what is asked, Respond), a rider card (coverage, premium quote, status) and a penalty history (each miss, fine and resolution).
- An empty state: `No waste duties yet. They start when you have animals or stored manure.`
- Before/after feedback: pickup or disposal cost and penalty avoided; a receipt line and the duty reset to Clear.
- Warnings: due within 24 hours, dead-stock window closing, notice deadline, spill reported; one red banner for a closing dead-stock window and no red for routine pickups.
- In-dialog receipts for scheduling, disposal, notice response and rider activation, with Done rather than a toast, and the deal visible before commitment.
- Accessibility: text countdowns with an hours value, words plus icon for status, a keyboard-navigable captioned table, the dead-stock banner announced once politely, reduced motion stopping the countdown pulse, 360 px one-card-per-row reflow and 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Duty board with rows and next due | partial | partial | no | Rows are deadlines plus alerts filtered by regex (`manure-desk.tsx:870-873`), each a `<details>` with days left (`1041-1080`) |
| All eleven duty kinds listed | no | no | no | Kinds live only in the engine (`waste-system.ts:77-103`); the board shows whatever matches `WASTE_DUTY` (`manure-desk.tsx:31-32`) |
| Per-duty interval, last done, cost, penalty | no | no | no | `Interval, last done, cost and penalty: not published for this duty` (`manure-desk.tsx:1063-1066`); cost bands exist (`waste-system.ts:109-121`) |
| Urgency ladder (clear / due soon / overdue) | partial | partial | no | Count badges (`manure-desk.tsx:920-928`) and an Urgent/Routine split by keyword (`885-889`, `1020-1085`); no per-row amber chip and no 24-hour rule |
| Dead-stock hours window as loudest card | no | partial | partial | Window is 24-72 h (`waste-system.ts:71-74`); deadline slice is published (`observe-views.ts:1575-1605`) but rendered as a generic Disposal slice on the Market desk (`market-desk.tsx:1136`); trace has no outcome |
| Notice to comply with 14-day countdown | partial | partial | no | Notices list code, message, day/year and Respond (`manure-desk.tsx:979-1014`); `Days left and fine per day: not published` (`995-997`); 14 days and 500c/day exist (`waste-system.ts:47,56`) |
| Pollution rider coverage and premium | partial | partial | no | Cover badge and premium line (`manure-desk.tsx:929-966`) from `pollutionRider` (`observe.ts:3671-3675`, `3888-3895`); premium is 10% of cover (`waste-system.ts:887`) |
| Rider quote before activation | no | no | no | `Add pollution rider` opens a generic form with a raw `capCents` field and no quote (`manure-desk.tsx:954-964`; `manure.ts:856-924`) |
| Weekly collection rhythm | partial | yes | no | `get_waste_status`/`collect_waste` are tools (`operations.ts:72-161`, `194-243`); the board never shows the next pickup day |
| Cost of a miss and recovery step | partial | partial | no | Penalty notices and journal fines (`manure-desk.tsx:1087-1139`); no fine-per-day, no recovery action on the history |
| Penalty history with resolution | partial | partial | no | Notices grouped by year (`manure-desk.tsx:1095-1117`; `manure-plan.ts:310-334`); ledger rows ungrouped (`1120-1143`); no resolution column |
| Empty state that teaches | no | no | no | `No waste deadlines or alerts right now` (`manure-desk.tsx:1015-1018`) conflates "no duties" with "no open alerts" |
| In-dialog receipt and deal before commit | partial | partial | no | Shared action dialog has preview and receipt stages (`action-dialog.tsx:86`, `428-530`, `930-1005`); cost details print as raw strings (`outcome-banner.tsx:596-607`) |
| Tutorial chain for waste duty | no | no | no | Objectives cover plant, tend, harvest, sell, species chores, bees, wildlife, pond (`tutorial.ts:97-172`); none for a duty board |
| Accessibility of the board | partial | partial | no | Details rows and text badges are keyboard-reachable (`manure-desk.tsx:920-1080`); no captioned table, no live region for the countdown, no per-row 360 px card |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **No waste projection.** The board stringifies untyped deadlines and alerts (`manure-desk.tsx:163-169`) so it can only show what matched a regex this turn; there is no per-duty status, interval or next-due list even though `WASTE_DUTY_KINDS` is the engine's wheel (`waste-system.ts:91-103`).
- **The dead-stock clock is in the wrong room.** The engine publishes `deadlineHours`, `daysSinceDeath` and `disposed` (`observe-views.ts:1581-1603`), but the player meets them as an untyped `EngineSlice` titled Disposal on the Market desk (`market-desk.tsx:1136`), not as an hours countdown in the Manure hub.
- **Dispose means two different things.** The guided `dispose` action is labelled "Dispose or compost waste" but calls `collect_waste` (`action-catalog.ts:822-826`), whose handler only reads `collected` (`operations.ts:199-207`); the `method` field the catalog adds is silently ignored, while real dead-stock disposal is the animal-care `dispose` task (`animal-care.ts:657-690`).
- **No 24-hour warning and no amber chip.** Grouping is by keyword, not time (`manure-desk.tsx:884-889`), so a duty due in six hours and one due in six weeks can share the Urgent group with the same outline badge.
- **Notices have no countdown or fine.** The notice card prints the issue date and admits it does not know the days left (`manure-desk.tsx:991-997`), though `noticeToComplyDeadline` and `noticeFineCents` are published (`waste-system.ts:398-421`).
- **The rider is a cap input, not a decision.** The form takes whole cents with no tiers, no coverage summary in words and no premium before commitment (`manure.ts:862-924`); the premium is only revealed after activation (`manure-desk.tsx:944-948`).
- **Collection has no home on the board.** `collect_waste` is one of fourteen quick-action buttons (`manure-desk.tsx:1206-1215`) and the next pickup day from `get_waste_status` (`operations.ts:95-159`) is never surfaced.
- **Inspection and standing hits are invisible.** Three of eleven duties are sampled per Night (`waste-system.ts:106`) and a miss costs 5 standing points each (`447-453`), posted as a `WASTE_INSPECTION` notice (`684-734`) that the board renders as plain text.
- **The MMP deadline warning never fires.** `mmpStatus` can read a deadline day (`manure-plan.ts:93-118`) but the hub publishes none, so the "within 14 days" warning (`543-549`) has no data path in the Manure desk.
- **Records has no directory.** `Records > Compliance > Waste` does not exist; the records dialog is a flat list with a kind `<select>` (`records-dialog.tsx:24-80`).
- **Manual is a flat tool list with raw names.** The tool index filters by domain only and prints `action.toolName` on every row (`tool-index-dialog.tsx:97-116`).
- **The AI trace says the call, not the duty.** `collect_waste` maps to manure (`decision-trace.ts:24`) but rider, spill and notice tools fall to `other` (`20-90`), and the panel shows only counts and error codes (`decision-trace-panel.tsx:163-238`).
- **No glossary, hint or suggestion for waste.** The glossary has AU and compost (`glossary.ts:243`, `594-598`) but no duty, rider or notice-to-comply term; no waste hint exists (`hints.ts:3-36`); the generic alert fallback adds no action id (`suggestions.ts:384-399`).

## Proposed UX

- **Waste duties card (Guided Farm, top of the Manure hub):** one calm header line `Waste duties · next pickup in 3 days · rider none` with three counters (Overdue, Due soon, Clear) as words plus icon, never red for routine rows (`manure-desk.tsx:1287-1292` is the anchor).
- **Duty rows:** eleven fixed rows in the engine's order, each `Container return · next due day 214 · $40 handling · Clear`, with a status chip `Clear / Due soon (≤7 d) / Overdue 3 d` and one next-action button; rows with no data say `not started` rather than 0 (`waste-system.ts:91-103`).
- **Dead-stock banner:** when a carcass is outstanding, a single red banner `Dead stock: 41 h of 72 h left · Herd H-2` with `Dispose now` and `View notice`; it repeats the countdown as text and retracts once, not a pulse (`waste-system.ts:71-74`).
- **Notice-to-comply card:** `Notice to comply · issued day 198 · 9 of 14 days left · $5.00/day after` with what is asked, a `Respond` primary and a `What happens if late` disclosure (`waste-system.ts:47-56`, `398-421`).
- **Rider card:** `No pollution rider · a spill penalty is carried in full` with three labelled offers - e.g. `$10,000 cover - $1,000 premium`, `$25,000 - $2,500`, `$50,000 - $5,000` - each showing what it absorbs before the player confirms (`waste-system.ts:887`).
- **Collection sheet:** a bounded date picker (tomorrow to +7 days, default the next slot), the hauling cost and the missed-pickup penalty avoided, then a receipt `Pickup booked day 214 · $40 · next due day 221`.
- **Penalty history:** one row per miss `day 201 · container_return · $40 · resolved by pickup on day 203` or `unresolved - Reschedule`; the year grouping stays (`manure-desk.tsx:1095-1117`) but gains the amount and the resolution.
- **Empty state:** `No waste duties yet. They start when you have animals or stored manure.` plus `The wheel turns nightly: 3 duties are inspected each night.` (`waste-system.ts:106`).
- **Primary flow:** read the board -> open the due row -> see cost and penalty avoided -> confirm -> read the receipt -> the row resets with the next date; when a carcass appears, the banner takes over the top of the card and the board dims behind it.
- **Manual:** a Waste section in the tool index grouping `get_waste_status`, `collect_waste`, `get_spill_status`, `record_spill`, `contain_spill`, `activate_pollution_rider` and `file_report` under human names (`operations.ts:72-380`; `manure.ts:856-924`).

## Data and server needs

- A `wasteReadiness` projection on the turn context: per duty `{ kind, label, dueYearIndex, dueDay, daysUntil, handlingCostCents, status, lastDoneYearIndex, enablingTool }`, sourced from `WASTE_DUTY_KINDS` and the persisted duty stamps (`waste-system.ts:91-121`, `684-734`).
- Publish the next collection day, last pickup and missed-pickup notice id from the state the `get_waste_status` tool already reads (`operations.ts:95-159`).
- Publish the notice-to-comply deadline and accrued fine using `noticeToComplyDeadline` and `noticeFineCents` (`waste-system.ts:398-421`) on the notices the inbox already carries (`observe.ts:2162`).
- Publish a rider quote list (cap tiers and `pollutionRiderPremiumCents` per tier, `waste-system.ts:887`) and keep the active cover/premium on `pollutionRider` (`observe.ts:3671-3675`).
- Publish dead-stock entries into the Manure readiness projection - `herdId`, `deathDay`, `deadlineHours`, `hoursLeft`, `disposed`, `enablingTool` - instead of only the sales disposal slice (`observe-views.ts:1575-1605`).
- Keep the standing-hit and sampled-duty counts in the `WASTE_INSPECTION` notice payload so the banner can say `2 of 3 sampled duties missed` (`waste-system.ts:684-734`).
- Add perennial/waste tool prefixes to the decision-trace domain map so one duty workflow is not split across `manure`, `crops` and `other` (`decision-trace.ts:20-90`).
- Ensure the rider action's `capCents` input carries option labels and a cents-to-money display in the protocol, not a bare number (`manure.ts:864-871`).

## Accessibility

- Countdowns are text first - `41 h left` - with a polite live region that announces once per state change (`manure-desk.tsx:967-977` is the only current alert).
- Status chips pair word and icon; colour is never the only carrier (`manure-desk.tsx:922-928` uses badge variants only).
- The board is a real table with a caption and scoped headers, or a list of labelled rows at 360 px, one duty per card, with no horizontal overflow.
- Every duty row's action is at least 44 px and keeps its disabled reason visible as text, not a `title` only (`manure-desk.tsx:1067-1078`).
- The dead-stock banner is `role="alert"` once, then static; reduced motion stops any pulse.
- Money is shown as `$40.00` with the unit, and the rider premium is labelled a quote until activation.
- Focus returns to the duty row after the schedule sheet closes, and Escape triggers a discard guard (`action-dialog.tsx:215-221` is the shared pattern).

## Player mental model and learnability

- **Prerequisites:** the player has animals or stored manure, can read a due date, and has met a storage gauge (`manure-desk.tsx:262-272`).
- **Likely misconception:** all eleven duties are one chore. The board must show each duty's own interval, cost band and penalty so dead stock (hours) reads differently from container return (weekly) (`waste-system.ts:109-121`).
- **First success:** book one weekly pickup and watch the row reset to Clear with a receipt.
- **Teaching order:** read the board -> schedule a pickup -> meet the dead-stock window -> answer a notice -> weigh the rider.
- **Safe practice:** every miss leaves a history entry with a fine and a next step, and the inspection only charges published costs (`waste-system.ts:172-197`).

## Usability risks

- **Treating the dead-stock window as a weekly chore** - prevention: an hours countdown and the single red banner; recovery: `Dispose now` stays available after the deadline with the fine shown (`livestock-husbandry.ts:1502-1513`).
- **Ignoring a notice to comply** - prevention: the card shows the 14-day countdown and the daily fine; recovery: responding late explains the escalation and the accrued total (`waste-system.ts:588-650`).
- **Buying the rider without understanding cover (trust risk)** - prevention: tiered offers with premium and absorbed-penalty examples; recovery: the receipt states the cap and premium charged.
- **Trusting a calm board while a duty is due soon** - prevention: amber Due soon chips appear before red Overdue; recovery: the history shows each miss and how it resolved.
- **Reading a missing value as zero** - prevention: `not started` and `not published` replace 0 for the window and the fine; recovery: once a duty is recorded the row fills in and announces.

## Emotional experience and pacing

- **Before:** mild weekly pressure - the wheel turns whether or not the player looks.
- **During:** triage - routine pickups are calm, the dead-stock timer is sharp focus with one loud surface.
- **After:** relief when the board is calm and the rider is in place.
- **Peak and ending:** clearing a closing dead-stock window is the peak; a clean-year streak is the ending. Remove panic from routine work - red is reserved for the hours window.

## Juice and feedback moments

- **Collection scheduled** (level 1): the row shows the booked date and returns to Clear after pickup; reduced motion: instant row update; sound: none.
- **Dead-stock resolved** (level 2): the countdown clears and the banner retracts once; reduced motion: static banner removal; sound: none.
- **Rider activated** (level 2): the card turns Active with cap and premium; reduced motion: static state; sound: soft stamp, opt-in.
- **Inspection notice posted** (level 1): the notice card appears with the sampled/missed counts; reduced motion: same; sound: none.

## Open questions

- Is one red banner enough for the dead-stock window, or must it follow the player across screens?
- Do students learn the rider's value before a spill, or only after an uninsured one?
- Should the board start with three duties and unlock the rest, or show all eleven from day one?

## Acceptance criteria

- [ ] A student can see every duty, its due date, its handling cost and its consequence.
- [ ] A weekly collection can be scheduled, and its receipt appears in the ledger.
- [ ] The dead-stock window is urgent, text-readable, recoverable and announced once.
- [ ] A notice to comply shows the countdown, the fine per day and a Respond action.
- [ ] Missing a duty posts a specific penalty and a recovery step, never a silent failure.
- [ ] The pollution rider can be quoted, compared by cover tier, activated and understood.
- [ ] The board is a captioned table or labelled list, keyboard-readable and axe-clean.
- [ ] No raw tool name, duty code or contractor id appears on the board or in the sheets; duties are named in words.
- [ ] Dates and animal counts are bounded, unit-labelled and defaulted; the premium is labelled a quote until activation.
- [ ] Each pickup, disposal, notice response and rider activation ends in an in-dialog receipt with cost and next due date.
- [ ] The board reflows to one card per duty at 360 px with no horizontal overflow and 44 px targets.

## Core dependencies (out of scope)

- The eleven duty kinds, weekly interval, dead-stock hour window, notice days and penalty amounts are engine constants (`waste-system.ts:41-121`).
- The pollution rider premium and liability math are server-side pricing (`waste-system.ts:887-940`).
- The Night tick that charges duties and runs the seeded inspection is server-side (`waste-system.ts:466-760`); the UI only reflects settled state.
- Disposal compounding under a ruleset is engine configuration (`livestock-husbandry.ts:1490-1520`).
