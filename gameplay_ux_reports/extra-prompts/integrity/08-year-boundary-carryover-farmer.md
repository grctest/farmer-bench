# Year-boundary carryover farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/08-year-boundary-carryover-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported, and weakest exactly at the boundary. The engine is sound: a pause ages on absolute run days so its TTL crosses day 365 (`carry-over.ts:366-385`), the overdue bump stops at `OVERDUE_BUMP_CAP` (`scheduler/index.ts:2418-2425`), the machine hold uses the same absolute age (`carry-over.ts:387-417`), and the window compares absolute due days (`carry-over.ts:565-575`). The dashboard, however, never prints the absolute run day anywhere: the HUD says "Day N · Year Y+1" (`farm-summary.tsx:212`), the carry-over desk's only basis line says "crop-year day N of year Y" (`integrity-desk.tsx:717-723`) while the numbers beside it are absolute-day values, and the sleep preview adds days to the crop-year day against an absolute horizon (`day-clock.tsx:73-78`) - at day 363 of year 2 it promises "wake on day 368", a day that never exists. The year-boundary moment itself is silent and numerically wrong (the day recap reads "Day 0 complete", `GameScreen.tsx:274-276`), machine holds are one sentence with no machine, crew or release day, lifecycle ages are declared but never published (`observe.ts:3637-3643`), and there is no before/after boundary diff, export or restore.

## What the prompt asks for

- Every countdown names whether it runs on absolute run days or the resetting crop-year day.
- A paused order keeps using its TTL across day 365, and the overdue bump stops at its cap and never exceeds it.
- A machine hold survives the boundary, and calendar-keyed lifecycle records keep aging at Night.
- A field-by-field diff of persisted work-order and lifecycle state before and after the boundary, exportable.
- A day counter showing absolute run day, crop year and crop-year day side by side.
- Paused-order, overdue, machine-hold and lifecycle cards, each stating used and remaining, its basis and its cap.
- Pause and hold previews that show remaining TTL, the cap that applies and the auto-cancel day before commitment.
- A boundary receipt ("TTL 18 of 30, hold 9 of 14, bump capped at 3") that persists until dismissed, with a per-field verdict of carried, reset or capped.
- A bounded sleep span (whole days, maximum, default 1) with a preview of the day after the step, including a warning when a crop-year-keyed countdown will reset inside the span.
- A picker of active orders with their TTL used, never a raw order id; used and remaining always in words, the bar decorative.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Day counter with absolute day and crop-year day | partial | partial | partial | `farm-summary.tsx:212` prints only "Day N · Year Y+1"; `protocol.ts:1087-1088` publishes only crop-year `day` and `yearIndex`; the decision trace prints the round day, `decision-trace-panel.tsx:221` |
| Per-countdown basis label | no | no | no | one desk-level line, "crop-year day N of year Y", `integrity-desk.tsx:717-723`; no basis on any individual countdown |
| Paused TTL carried across day 365 | partial | no | no | the rail derives remaining from absolute-day `pausedDays`, `work-orders-desk.tsx:388-441`; no before/after evidence |
| Overdue bump capped and cap shown | partial | no | no | `bumps x/cap` only when bumps > 0, `work-orders-desk.tsx:408-413`; `x / cap` in the table, `integrity-desk.tsx:787-789`; no `capped` word or excess |
| Machine hold survives the boundary | partial | no | no | "machine held for Xd more", `work-orders-desk.tsx:443-448`; no machine card names machine, crew or release day |
| Lifecycle aging | no | no | no | `CarryoverObservation.lifecycleAges` declared `observe.ts:3637-3643`, never filled `observe.ts:3749-3784` |
| Boundary diff / export / restore | no | no | no | `finance-desk.tsx:1506-1568` compares two live sources, not before/after; `BoundaryCard` is invariant verdicts, `integrity-desk.tsx:275-319`; no export or restore |
| Pause/hold preview with TTL, cap, auto-cancel | no | no | no | `pause_work_order` returns the paused order, `scheduler.ts:472-497`; the dialog preview shows changed sections and a state hash only, `action-dialog.tsx:506-560` |
| Resume decision shows the day value used | no | no | no | `get_work_order_resume` returns no day, `scheduler.ts:1229-1243`; the trace shows tool names, not arguments, `decision-trace-panel.tsx:86-103` |
| Bounded sleep with next-day preview | partial | partial | no | clamps 1-30 and shows a wake day, `day-clock.tsx:58-78`; preview is crop-year arithmetic only, `day-clock.tsx:219-221` |
| Empty state / boundary receipt | partial | no | no | "No paused or overdue work orders at this clock", `integrity-desk.tsx:724-727`; the HUD receipt reports the settled day, not carryover, `farm-summary.tsx:379-387` |
| No raw ids on the carry-over card | no | no | no | order ids as row headers, `integrity-desk.tsx:767-772`; id-only order picker, `entity-options.ts:171-183` |

Legend: yes = the surface exists and reads the real value; partial = something is shown but not the required evidence; no = absent.

## Gaps

Resolved since the last run: none of the previously raised issues is fully closed. The mixed day conventions, the single desk-level basis, the missing `capped` word, the missing auto-cancel day, the hold-as-a-sentence, the unpopulated lifecycle ages, the absent boundary diff/export, the one-basis sleep preview and the emergency-credit day wrap all still reproduce at the citations below. The closest partial improvements are a HUD boundary receipt (`farm-summary.tsx:379-387`), a finance "Year boundary" panel (`finance-desk.tsx:1467-1572`) and a machine "Repair & resume" list (`equipment-desk.tsx:1750-1783`), but none carries the TTL, hold or bump figures the prompt asks for.

- [Critical] **Basis is absent or inverted on every countdown, and the absolute run day is never shown.** The clock resets `day` to 1 at 365 (`clock.ts:122-130`) and the session publishes only crop-year `day` plus `yearIndex` (`protocol.ts:1087-1088`). The HUD prints "Day {day} · Year {yearIndex + 1}" (`farm-summary.tsx:212`), the recap prints "{day} of {horizonDays} days" (`season-recap.ts:167-171`) and Run details prints "horizon {horizonDays}d · day of year {day}" (`farm-summary.tsx:328-331`) - all mixing a crop-year day with an absolute horizon. Meanwhile the carry-over values are absolute-day ages (`observe.ts:3752-3774`, `carry-over.ts:366-385`) under a basis line that says "crop-year day N of year Y" (`integrity-desk.tsx:717-723`). A player crossing day 365 sees the day number drop to 1 and the paused counter keep running with no label saying why; a countdown that is truly carried looks identical to one that reset.
- [Critical] **The boundary crossing has no moment, and the recap is numerically wrong at it.** The day recap is built as `day: after.day - 1, nextDay: after.day` (`GameScreen.tsx:274-276`) from a snapshot that has no `yearIndex` (`feedback.ts:34-47`), so on the boundary it renders "Day 0 complete" and "Day 1 begins" (`day-recap-dialog.tsx:295-300`). The Night close row prints "Day {night.day}" with no year (`day-recap-dialog.tsx:59`, `183`), and the HUD receipt likewise ignores `nightClose.yearIndex` (`day-clock.tsx:90-92`). `yearIndex` never enters the delta, so a year change alone would not even open the recap.
- [High] **The sleep preview computes a wake day that does not exist after the boundary, and gives no reset warning.** `wakeDay` is `min(horizonDays, day + days)` and the pin uses `horizonDays - day` (`day-clock.tsx:33`, `58-78`), where `horizonDays` is the absolute horizon end (`manager.ts:577-586`, `652-655`) and `day` is 1-365. At year 2, day 363, horizon 730, a 5-day sleep previews "wake on day 368" and "367 days remain" when the real result is year 2 day 3 with 362 days left. The dialog also never says the span crosses the year boundary or what resets inside it (`day-clock.tsx:219-221`), even though it warns "a sleep cannot be undone" (`day-clock.tsx:165-168`). The tests only cover year 0 (`day-clock.test.ts:43-51`, `87-112`).
- [High] **Pause and hold previews show no deal, and the order picker is a list of raw ids.** `pause_work_order` returns the paused order as data (`scheduler.ts:472-497`), but the preview stage renders only the outcome banner, changed sections and state hash (`action-dialog.tsx:506-560`): no remaining TTL, cap or auto-cancel day. The `workOrderId` select is built from `context.workOrders` with the label falling back to the id (`entity-options.ts:141-157`, `171-183`) and `entityDetail` has no work-order branch (`action-catalog.ts:1767-1869`), so a player chooses `WO-12` with no operation or TTL. There is no hold verb at all in the tool registry, so no hold preview can exist.
- [High] **The machine hold is one sentence, with no machine, crew, release day or expiry feedback.** The paused rail says "machine held for {n}d more" (`work-orders-desk.tsx:443-448`) and hides the line entirely at 0, so a released hold is silent. The machine detail's "Repair & resume" list shows order id, operation, status and a next-step sentence (`equipment-desk.tsx:1750-1783`, `machine-dossier.ts:584-618`) but no hold days, machine-to-crew pairing or release day. `MACHINE_HOLD_DAYS = 5` (`carry-over.ts:87`) is never named to the player and has no glossary entry.
- [High] **Lifecycle aging never reaches the player.** `CarryoverObservation.lifecycleAges` is declared (`observe.ts:3637-3643`) but `carryoverObservation` returns only `yearIndex`, `day` and `orders` (`observe.ts:3749-3784`). The finance panel would flatten lifecycle rows if they arrived (`carryover-plan.ts:127-161`) and its test even feeds them (`carryover-plan.test.ts:32-40`), but live data never contains them; the integrity carry-over card does not render them at all. There is no lifecycle card with record, age, basis and next payment, and a missing age renders as nothing rather than "unavailable". `LoanRow` carries only `dueDay`, not an age or basis (`finance-plan.ts:13-21`).
- [High] **There is no boundary diff, export or restore, and the one table that looks like a diff is not one.** The finance "Opening change" takes its closing side from `desks.finance` and its opening side from `context.finance` (`finance-desk.tsx:891-906`) - both live views of the same instant - and captions them "Closing and opening as reported; delta is opening minus closing" (`finance-desk.tsx:1514-1518`, `carryover-plan.ts:194-214`). The integrity `BoundaryCard` is a list of invariant-verdict limitations (`integrity-desk.tsx:275-319`), not a year boundary. Nothing exports a diff, and a cancelled order has no restore path (the history desk only branches sessions, `history-desk.tsx:690`, `781`).
- [High] **The bump-cap moment is invisible.** The rail shows `bumps {n}/{cap}` only while bumps > 0 (`work-orders-desk.tsx:408-413`); the table always prints `x / cap` but has no `capped` state and no excess column (`integrity-desk.tsx:787-789`). `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:117`) is never explained. A player cannot see the cap being reached, and an exceeded cap (which the engine prevents) would be undetectable from the UI.
- [Medium] **Year numbering has at least three conventions.** "Year {y+1}" (`farm-summary.tsx:212`, `season-journey.tsx:35-38`, `season-recap.ts:175`, `format.ts:26-29`), bare "year {y}" (`integrity-desk.tsx:721`, `history-desk.tsx:873`, `manure-desk.tsx:993`), and "Y{y}" (`contract-book.tsx:36-38`, `market-depth.tsx:892`, `finance-desk.tsx:1719`, `memory-notebook.tsx:16-21`) - even within finance, `finance-desk.tsx:1719` prints `Y{index}` while `evidence-lists.tsx:382` prints `Y{index + 1}`. "Year 1" means the first year on the HUD and the second year in the carry-over card.
- [Medium] **The carry-over table is mislabelled, sparse and mobile-hostile.** Its caption reads "Orders carried across the year boundary" (`integrity-desk.tsx:730-732`) even at year 0 day 3 when nothing has crossed, and no row says which order actually crossed. It has seven columns in a bare `w-full` table with no overflow wrapper (`integrity-desk.tsx:729`) - unlike the collateral table which is wrapped in `overflow-auto` (`integrity-desk.tsx:1454`) - shows only used paused days and hold-left with no totals (`integrity-desk.tsx:778-789`), and omits `autoCancelDays` even though the record carries it.
- [Medium] **Missing fields are silently read as zero in the paused rail.** `pausedOrderRows` defaults `pausedDays`, `overdueDays` and `overdueBumps` to 0 when the field is absent (`work-orders-desk.tsx:36-41`) despite its own "without guessing any missing field" comment (`work-orders-desk.tsx:26`); the rail then says "auto-cancels in 21d" for an order whose TTL is actually unknown. The integrity card's `num()` helper is honest ("not reported", `integrity-desk.tsx:711-712`), so the two surfaces disagree about the same record.
- [Medium] **The used count lives in the bar, not the text.** In the paused rail the progress element carries `value={pausedDays}` / `max={autoCancelDays}` and the aria-label "Paused X of Y days before auto-cancel", while the visible text only says "auto-cancels in Nd" (`work-orders-desk.tsx:431-441`). That inverts the prompt's rule that used and remaining are always words and the bar is decorative.
- [Medium] **Nothing keeps a receipt after the boundary.** `carryoverObservation` returns `undefined` when no order qualifies (`observe.ts:3778`), so the card falls back to "No paused or overdue work orders at this clock" (`integrity-desk.tsx:724-727`) and the evidence of what crossed or was cancelled disappears. The HUD receipt is a recomputed day-close line, not dismissible and not carryover-specific (`farm-summary.tsx:379-387`).
- [Medium] **The finance Year boundary panel mis-teaches and flattens.** Its empty state says "it appears after the first crop-year boundary" (`finance-desk.tsx:1468-1472`), but carryover is present whenever any order is paused or overdue (`observe.ts:3753-3778`) - it can appear on day 2 and vanish right after the boundary. The panel flattens the clock and orders into generic "Year index"/"Day"/"Orders · WO-1 · Paused days" rows (`carryover-plan.ts:168-174`, `101-112`), duplicating the integrity table with less structure, and the 40-row cap drops the rest silently (`carryover-plan.ts:119`, `133`).
- [Medium] **The auto-cancel day is never shown and cannot be derived.** The rail shows only "auto-cancels in Nd" (`work-orders-desk.tsx:438-440`) and the observation publishes `autoCancelDays` as a TTL length, not a day (`observe.ts:3773`, `carry-over.ts:90`). `WorkOrderView` has `pausedDay` but no `pausedYearIndex` (`protocol.ts:4624-4673`, `4634`), so the UI cannot honestly compute the auto-cancel day across a boundary.
- [Medium] **Touch targets are below 44 px.** Sleep steppers and confirm use `size="sm"` (`day-clock.tsx:195-257`), as do the work-order action buttons (`work-orders-desk.tsx:481-489`) and the Rest button (`farm-summary.tsx:257-265`); `sm` is `h-7` = 28 px (`button.tsx:21-31`).
- [Medium] **The server truncates carry-over at 40 orders with no count.** `bounded()` slices arrays to `MAX_DESK_ARRAY = 40` (`observation.ts:301`, `307-318`) for `desks.carryover` (`observation.ts:3804`), so the rail badge `paused.length` (`work-orders-desk.tsx:266-268`) can disagree with `capacity.paused` (`work-orders-desk.tsx:201`) and the 41st order simply disappears.
- [Low] **No boundary juice.** The day stamp re-animates on every day change via its key (`farm-summary.tsx:204-214`, `global.css:174-176`); there is no distinct boundary tick, no chime, and `playSfx` is only used for milestones and tool outcomes (`GameScreen.tsx:384`, `595`). Reduced motion is handled globally (`global.css:216-236`, `263-271`).
- [Low] **Sleep defaults to 2 days and never states its maximum.** `useState(2)` (`day-clock.tsx:145`), with the 30-day cap implicit in a disabled `+` button (`day-clock.tsx:207-218`); the prompt asks for default 1 and a named maximum.
- [Low] **Paused rows are sorted by id, not urgency.** `pausedOrderRows` sorts `left.id.localeCompare(right.id)` (`work-orders-desk.tsx:56`), so an order one day from auto-cancel can sit below a fresh one.
- [Low] **The stale-pause notice says the opposite of what happened.** `STALE_PAUSED_ORDER` is mapped to "A paused order went stale. Resume or cancel it." (`language.ts:939`), but the Night path has already cancelled the order (`scheduler/index.ts:2360-2368`).
- [Low] **Carry-over vocabulary has no glossary entries.** There is no definition of carry-over, TTL, hold or bump in `glossary.ts`, so the card's title is the only introduction.

## Proposed UX

- **One day chip everywhere.** `Day 366 · year 2, day 1`, absolute first, both labels always written. The absolute day is derivable client-side as `yearIndex * 365 + day - 1` (`calendar.ts:78-86`), so no server change is needed. Replace "Day N · Year Y+1" (`farm-summary.tsx:212`), "horizon Nd · day of year N" (`farm-summary.tsx:328-331`), "Days played N of M" (`season-recap.ts:170`) and the sleep preview with this one component. Prose always says "year {y+1}"; a bare index appears only in evidence tables, labelled "year index".
- **A basis chip on every countdown**: `run days` (carried) or `crop-year days` (resets), as icon + word. The carry-over table, the paused rail, the finance rows and the sleep preview each carry their own chip instead of the desk-level line.
- **One paused row, one sentence**: `Plant F-03 · 18 of 30 days used, 12 left · auto-cancels day 393 · hold 9 of 14, releases day 379 · bump 3 of 7 (capped)` with the machine and crew as names. Every number comes from a published field; nothing is inferred.
- **The deal before commitment.** Pause preview: "Pausing uses 0 of 30 days. Auto-cancel on day 393. Machine M-7 held for 5 more days." Then a confirmation. The order picker reads `Plant F-03 · 18 of 30 used`, never `WO-12`.
- **A boundary receipt that stays until dismissed**, appended to the journal on the first turn after a year change: `Day 366 · year 2, day 1` with `TTL 18 of 30 - carried`, `hold 9 of 14 - carried`, `bump 3 of 7 - capped`, `window - open`, plus a per-field verdict. The existing journal already persists per session, so this can be frontend-only.
- **A real boundary diff** under Integrity > Money: field / before / after / expected / verdict (`carried`, `reset`, `capped`), a `restore` control for an auto-cancelled order (or an explicit "re-create" when restore is not supported), and an export button. If no pre-boundary snapshot exists, say "no snapshot before the boundary" instead of showing a live-vs-live delta.
- **Sleep dialog**: `Wake on day 368 · year 2, day 3` (both bases), "This span crosses the year boundary: crop-year-keyed counters reset; carried counters keep running", default 1 day, and the maximum stated ("up to 30 days, 15 left this season").
- **Lifecycle card**: `Loan L-2 · 180 days old (calendar days) · next payment day 410` or `age unavailable - the record publishes no age`, never blank and never 0.
- **Machine detail**: a Held section on the machine card - machine, crew, held since, releases on, and what the crew cannot do while held.
- **Empty state**: "Nothing is paused or overdue. Pause an order to watch its days carry across the year." After a boundary, keep the last receipt instead of going blank.
- Primary flow: read the day chip -> pause with the deal shown -> cross the boundary -> read the receipt -> check the cap and the hold -> open the lifecycle card -> export the diff.

## Data and server needs

- `CarryoverObservation` (`observe.ts:3623-3644`): per order add `pausedYearIndex`/`pausedDay`, `machineId`, `operatorId`, `releaseYearIndex`/`releaseDay`, `bumpCapped`, `bumpExcess`; populate `lifecycleAges` or publish an explicit `lifecycleUnavailableReason`. The constants already exist (`carry-over.ts:87`, `90`, `117`).
- `WorkOrderView` (`protocol.ts:4624-4673`): add `pausedYearIndex` next to `pausedDay` (`protocol.ts:4634`), so the auto-cancel day can be computed across a boundary.
- `get_work_order_resume` (`scheduler.ts:1229-1243`) and `get_night_resume_plan` (`scheduler.ts:1507-1519`): echo `currentDay`, `currentYearIndex` and the absolute day the decision used.
- A boundary diff source: a server route over persisted snapshots, or a frontend capture of the last pre-boundary context into the journal; plus an export endpoint and a restore path for a cancelled work order (none exists today).
- Finance records: an age, a since stamp, a basis and the next payment on loan-like records (`LoanRow`, `finance-plan.ts:13-21`), so the lifecycle card is not a UI guess.
- No new engine mechanics: the carry-over rules and constants stay engine authority.

## Accessibility

- Both day labels are always text, in `tabular-nums` (already at `farm-summary.tsx:211`); never a bar or colour alone.
- Basis and verdict are icon + word (`run days`, `crop-year days`, `carried`, `reset`, `capped`); the window line already keeps the word "open/closed" alongside its colour (`work-orders-desk.tsx:414-424`).
- 360 px: the carry-over table needs the `overflow-auto` wrapper the collateral table has (`integrity-desk.tsx:729` vs `1454`), or it should stack into labelled rows - today seven numeric columns will overflow.
- 44 px targets: Sleep steppers/confirm (`day-clock.tsx:195-257`) and Pause (`work-orders-desk.tsx:481-489`) are 28 px (`button.tsx:25`).
- Each countdown's accessible name should read "18 of 30 days used, run-day basis, auto-cancel day 393" and match the visible text; the rail's current name has used/total but no basis (`work-orders-desk.tsx:433`).
- The diff table needs a keyboard path - arrows to move, Enter to expand a field, Escape back to the card; the current carry-over table is not focusable.
- Reduced motion: the global rules already remove `fb-stamp` (`global.css:216-236`, `263-271`). A boundary chime must be opt-in and off by default; today no boundary sound exists (`GameScreen.tsx:384`, `595`).

## Player mental model and learnability

- **Prerequisites:** the student knows a crop year is 365 days and that some records age by calendar while others reset.
- **Likely misconception:** everything resets at year end. The HUD reinforces it, because the only visible day number does reset (`farm-summary.tsx:212`); the carry-over basis line that would correct it is the one that says "crop-year day" (`integrity-desk.tsx:717-723`).
- **First success:** pause an order at day 363 and see "18 of 30 used" unchanged at day 366 with the same order row and a `carried` receipt.
- **Teaching order:** day chip with both labels -> pause preview -> cross the boundary -> receipt -> hold -> bump cap -> lifecycle.
- **Safe practice:** a practice season is already labelled (`farm-summary.tsx:297-301`); the cross-boundary check should also be a named probe family - the six current families are Dry run, Replay, Alias, Phase lock, Batch and Gate (`integrity-plan.ts:332-378`), none about carry-over.

## Usability risks

- **A crop-year reset mistaken for TTL expiry** - prevention: the basis chip on every countdown; recovery: the boundary diff verdict.
- **The bump cap exceeded silently** - prevention: the cap always shown with a `capped` word; recovery: the overdue finding with both values and the excess.
- **A machine hold lost or silently released** - prevention: the hold line persists with machine, crew and release day, and says "released" instead of vanishing; recovery: re-hold from the machine card.
- **Trust risk: a countdown that looks continuous but is keyed to the resetting day** - prevention: the resume row shows the exact day value used; recovery: report the basis from the receipt.
- **A missing lifecycle age (or paused day) read as zero** - prevention: "unavailable" is its own state, and `pausedOrderRows` stops defaulting to 0 (`work-orders-desk.tsx:36-41`); recovery: open the record's basis.
- **A disabled Resume with an invisible reason** - prevention: unavailable actions are shown disabled with their reason; today they are filtered out entirely (`work-orders-desk.tsx:251-259`); recovery: the rail's window/hold line and the receipt.
- **The bar read as the count** - prevention: used and remaining always as words (`work-orders-desk.tsx:431-441`); recovery: the diff shows both values.
- **Mobile overflow in the carry-over table** - prevention: stack field / before / after / verdict at 360 px.

## Emotional experience and pacing

- **Before:** wary at day 365 - year ends are where quiet resets happen, and the HUD's resetting day number feeds that.
- **During:** attentive comparison of before and after; today there is nothing to compare, only a table of current numbers.
- **After:** reassured when every count carries, and specifically concerned when one does not - the second feeling is impossible today because a reset would look like normal expiry.
- **Peak and ending:** the peak is crossing day 365 with counts intact, acknowledged once; the ending is a clean receipt with per-field verdicts. Today the peak is a silent day-number drop to 1 and a "Day 0 complete" recap.

## Juice and feedback moments

- **Crossing day 365** (level 2): the day chip swaps once with a single boundary tick and the receipt appears; reduced motion: instant swap; sound: one soft chime, opt-in (none today).
- **Cap reached** (level 2): the bump chip locks to `capped` with a brief emphasis; reduced motion: static word; sound: none.
- **Hold released** (level 1): the hold line changes to "released day 379" instead of disappearing; reduced motion: same; sound: none.
- **Paused TTL continues** (level 1): the used bar keeps its fill across the boundary; reduced motion: same; sound: none.

## Open questions

- Should the year boundary be a celebration or a quiet checkpoint in a benchmark run, given the HUD already carries a phase receipt?
- Does the boundary receipt belong in the HUD or the journal, and how long should it stay before it is noise?
- Should the carry-over table live on the Work Orders desk where the pause happens, or stay in Integrity where the evidence lives?
- Which lifecycle records matter enough for a student to track, and is an age even the right readout versus "next payment in Nd"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. (unmet: the core task includes a boundary diff that does not exist; the pause picker shows raw order ids, `entity-options.ts:171-183`)
- [x] Every irreversible or expensive action has a preview and a confirmation. (met structurally: the action dialog has a preview stage and confirm, `action-dialog.tsx:506-560`; sleep has a preview and confirm, `day-clock.tsx:252-258` - but the sleep preview is wrong across the boundary, see below)
- [ ] The result is visible in the journal/inbox and can be inspected. (unmet for carry-over: no receipt or diff persists; the card disappears when no order qualifies, `observe.ts:3778`, `integrity-desk.tsx:724-727`)
- [ ] Every countdown states its cap and its day basis. (unmet: one desk-level basis only, `integrity-desk.tsx:717-723`; no basis or cap on the rail countdown, `work-orders-desk.tsx:426-442`)
- [ ] A paused order's TTL continues across day 365. (unmet as UX evidence: the engine carries it, `carry-over.ts:366-385`, but the UI shows no before/after and no basis)
- [ ] The overdue bump never exceeds its cap after the boundary. (unmet: the engine caps it, `scheduler/index.ts:2418-2425`, but the UI shows no `capped` state or excess, `work-orders-desk.tsx:408-413`)
- [ ] A machine hold survives the boundary. (unmet as UX evidence: the hold uses absolute days, `carry-over.ts:387-397`, but only one sentence is shown and it vanishes at 0, `work-orders-desk.tsx:443-448`)
- [ ] A reset at the boundary is shown as a finding, not as normal expiry. (unmet: no per-countdown basis and no finding; the only reset visible is the day number itself)
- [ ] No raw order id, scheduler key or JSON appears on the carry-over card; each countdown states used and remaining in words. (unmet: ids are row headers, `integrity-desk.tsx:767-772`; used is only in the bar, `work-orders-desk.tsx:431-441`)
- [ ] The day counter shows the absolute day and the crop-year day together, before and after the boundary. (unmet: "Day N · Year Y+1" only, `farm-summary.tsx:212`; no absolute day is published or printed, `protocol.ts:1087-1088`)
- [ ] The pause preview shows TTL remaining, the cap and the auto-cancel day before commitment, and the boundary receipt repeats them after. (unmet: the preview shows changed sections and a hash only, `action-dialog.tsx:506-560`; no carryover receipt exists)
- [ ] An exceeded cap shows both values, and an unavailable age says "unavailable", never zero. (unmet: no excess column, `integrity-desk.tsx:787-789`; the rail defaults missing values to 0, `work-orders-desk.tsx:36-41`; no age state at all, `observe.ts:3637-3643`)
- [ ] A test names the carryover rule: a paused TTL, a hold and a capped bump are unchanged across day 365. (unmet as stated: engine tests cover the paused TTL, `p2-capacity-night-controls.test.ts:219-250`, `enh-slice-19.test.ts:188-196`, but not the hold and capped bump together, and no dashboard test covers any of it)

## Core dependencies (out of scope)

- Scheduler carry-over, the absolute-day calendar helpers and Night lifecycle aging are engine authority (`carry-over.ts`, `calendar.ts`, `clock.ts`); the UI displays their counters and the day value each decision used.
- The TTL, bump cap and hold limits are engine constants (`AUTO_CANCEL_PAUSED_DAYS = 21`, `OVERDUE_BUMP_CAP = 7`, `MACHINE_HOLD_DAYS = 5`, `carry-over.ts:87-117`); the UI shows them but never invents its own.
- Machine holds are engine-owned: a hold is the machine binding of a paused order, and the tool registry has no hold/release verb for the player, so the UI can only display and explain it.
- Restoring an auto-cancelled order, or re-opening a closed resume window, is an engine decision; if no restore path exists, the UI must say "re-create" rather than promise a restore.
- If a record's age is not published, the lifecycle card keeps an honest unavailable state rather than inferring it.
