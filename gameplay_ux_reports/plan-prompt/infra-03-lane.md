# Lane - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-03-lane.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the access-block half working and the timing/repair half missing. The Water desk lists lanes as infrastructure assets (`src/_astro/src/components/game/water-desk.tsx:466-473`, `:1934-1975`) and the engine's watch list carries `serviceState`, `affects: field_access`, `pausedWorkOrderIds` and an enabling repair tool (`src/_astro/src/game/water-plan.ts:1189-1265`); the blocked-field banner says "Field access is blocked - <kind> <id> has failed" and offers `Repair <kind>` (`water-desk.tsx:1989-2032`). What a student cannot do today is see the 150-day inspection clock in words, link the pause to a named work order (the row prints raw ids, `water-desk.tsx:2094-2098`), compare the repair against planting/harvest windows, or preview machine/crew/days/cost and condition-after before confirming. No AI `Access watchlist` panel exists.

## What the prompt asks for

- Lane condition, inspection clock and overdue risk as clearly as crop stage.
- Concrete access consequence: failed lane blocks machinery and field work.
- Tie maintenance to the farming calendar: inspect/repair in the quiet window, not harvest.
- Repair a work order with crew, machine and time; reopening must be visible.
- Student can reason about cost versus the value of access.
- Guided Farm: `Buildings & works` / `Roads and access` group, `Field access` chip, blocked-work-order banner naming field and lane, Deadline-wall inspection day.
- Manual: `More tools -> Infrastructure` with picker, inspect/repair/construct, served-fields service panel.
- AI cockpit: `Access watchlist` with condition, due day, fields blocked and model calls.
- Repair sheet: machine, crew, days, cost, condition after and `Days of access this restores`.
- Failure copy: lane failed/paused work, insufficient cash, no machine, overdue, pledged, damage already applied.
- Accessibility: condition number+word, polite banner announcement, calendar list alternative, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lane row with condition + due day | partial | partial | no | `water-desk.tsx:1934-1975`, `:2074-2081` |
| 150-day clock / overdue in words | no | no | no | no lane-specific copy; `glossary.ts:511-515` only |
| Served fields chip | partial | partial | no | `affects` badges `water-desk.tsx:2083-2093` |
| Blocked-work banner naming field + lane | partial | partial | no | `water-desk.tsx:1989-2032` |
| Paused (not failed) work order shown | partial | partial | no | raw ids `water-desk.tsx:2094-2098`; `water-plan.ts:1196` |
| Queue field work action | no | no | no | no queue affordance on banner |
| Calendar vs planting/harvest | no | no | no | generic deadline list `evidence-lists.tsx:484-525` |
| Repair sheet with machine/crew/days/cost | no | partial | no | no deal lines `action-summary.ts:466-483` |
| NAV change on failure and repair | no | no | no | no lane value projection |
| Records > Infrastructure | partial | partial | no | search list `water-desk.tsx:2125-2149` |
| AI access watchlist | no | no | no | log stream `log-panel.tsx:239` |

## Gaps

- **No lane-specific card.** The row is a generic `kind` badge plus id and condition gauge (`water-desk.tsx:1934-1975`); there is no `Serves: Field 5, Field 6` list, last inspected or calendar marker.
- **Pause is ids, not named work orders.** `pausedWorkOrderIds` renders as `holds <id>, <id>` (`water-desk.tsx:2094-2098`), so a student cannot see which job is paused or that it is paused rather than failed.
- **No queue/resume control.** The banner offers `Repair <kind>` and "choose another field" (`water-desk.tsx:2014-2025`) but no `Queue work` that holds the job until access returns.
- **No calendar comparison.** `DeadlineList` (`evidence-lists.tsx:484-525`) and `financeCalendar` (`finance-plan.ts:683-744`) do not show lane inspection against planting/harvest windows.
- **No repair preview.** The enabling action (`water-desk.tsx:2106-2116`) opens the generic form; `actionSummaryLines` has no infrastructure case (`action-summary.ts:466-483`), so machine, crew, days, cost and reopened fields are absent.
- **No NAV line.** The asset projection carries no value, so a condition write-down is invisible.
- **No AI watchlist.** `AIScreen.tsx:432`, `:697` and `log-panel.tsx:239` stream logs only.

## Proposed UX

- **Roads and access group** in the Water desk (`office-dialog.tsx:288`): a `Lane L-2` row with condition number + word + shape, `Inspect in 6 days · due day 118`, `Serves: Field 5, Field 6`, last inspected and a calendar marker.
- **Blocked-work banner** keeps `role="alert"` (`water-desk.tsx:1991`), is announced politely, and reads "Field 5 work is paused - lane L-2 has failed", with `Repair lane L-2`, `Queue work` and `Choose another field`. The queued order stays visibly `paused`, never `failed`.
- **Service panel**: each field with `reachable`/`blocked` in words and the named work orders waiting, built from `affects` and `pausedWorkOrderIds` (`water-plan.ts:1189-1197`).
- **Calendar view**: inspection due and planned repair shown against planting and harvest windows, with a list alternative for screen readers and small widths.
- **Repair sheet** reuses the action dialog (`action-dialog.tsx:471-505`): machine and crew pickers with availability reasons, days, cost, condition after and `Days of access this restores`; `Confirm` disabled with `Assign a machine first` on its face.
- **Receipts**: inspection, failure, storm damage, repair and NAV; the repair receipt lists the work orders that resumed, one line each.
- **Empty state** and Records list already exist (`water-desk.tsx:1911-1914`, `:2125-2149`); keep them. Manual exposes the same actions in `More tools -> Infrastructure`; AI gets a level 0-1 `Access watchlist`.

## Data and server needs

- Publish lane inspection period, last-inspected day and a status word; the watch row carries condition and service state only (`water-plan.ts:1189-1197`).
- Publish named paused work orders with type, crop, planned day and why-paused, instead of ids (`water-desk.tsx:2094-2098`).
- Publish a repair quote (machine, crew, days, cost, condition after, fields reopened) and a queue/resume action with engine state.
- Publish the NAV delta once per failure/repair from a single engine authority.
- Publish calendar windows (planting/harvest) to the deadline projection so the repair can be compared against them.
- Redaction: asset and work-order ids in disclosures; visible copy uses lane name, field names and days.

## Accessibility

- Condition is number + word + shape; `MetricGauge` (`game-ui.tsx:138-202`) supplies number/bar, add the word to its name.
- The blocked banner is a `role="alert"` region (`water-desk.tsx:1991`) and keyboard reachable; give each action an accessible name including lane and field (`Repair lane L-2`).
- Calendar has a text list alternative; amounts and days use tabular figures and units.
- Keyboard path card -> banner -> repair -> confirm; Escape with discard guard (`action-dialog.tsx:446-463`) and focus returns to the card.
- Reduced motion keeps access changes instant; global seed at `global.css:216`.
- At 360 px the lane card and service panel stack; banner buttons keep 44 px targets; axe clean with the banner open.

## Player mental model and learnability

- **Prerequisites:** machines must reach fields and a work order needs access.
- **Likely misconception:** a lane matters only when driving. A failed lane pauses the work order itself; the banner must connect "cannot work" to the lane.
- **First success:** inspect a lane before its 150-day due day and see the served-fields list.
- **Teaching order:** condition and served fields, inspect, blocked work, repair and reopen, timing against harvest.
- **Safe practice:** a lane serving one small field where the first failure pauses a low-stakes order; no such tutorial exists today.

## Usability risks

- **Discovering a failed lane only when work fails** - prevention: lane card with condition/due day and Deadline-wall inspection; recovery: banner names the lane and offers `Repair`, `Queue work`, `Choose another field`.
- **Repairing during harvest** - prevention: calendar compares due day with harvest; recovery: repair sheet shows days of access restored.
- **Losing a queued work order** - prevention: banner says `paused`, not failed; recovery: repair visibly resumes the queue.
- **Trust risk - NAV read as stable or a missing condition as zero** - prevention: receipt shows the NAV change and `Not published` for missing figures; recovery: journal keeps one line per change.
- **Disabled `Confirm` with no reason** - prevention: the button says `Assign a machine first` on its face; recovery: unavailable machines stay listed with reasons.

## Emotional experience and pacing

- **Before:** urgency before harvest.
- **During:** focused repair planning with a crew and a clock; decisions stay at level 1 (`juice.ts:11-16`).
- **After:** the small triumph of a reopened lane.
- **Peak and ending:** the queued work order starting again is the peak; the cost-versus-lost-days receipt is the ending. Remove the dead time of a mystery pause.

## Juice and feedback moments

- **Blocked banner** (level 2): field and lane names appear together with buttons; reduced motion: static; sound: none.
- **Inspection** (level 2): condition bar moves and last inspected updates; reduced motion: instant; sound: none.
- **Repair complete** (level 3): lane reopens and queued work animates to running; reduced motion: instant; sound: none.
- **Storm damage** (level 2): receipt shows cap and NAV line; reduced motion: static; sound: none.

## Open questions

- Is a failed lane better taught by a paused work order or by a lost harvest day?
- Does the calendar view actually change when students schedule repairs?
- Should served fields appear as a map or a list first?

## Acceptance criteria

- [ ] A student can inspect and repair a lane without reading a tool name, JSON or an id.
- [ ] Every expensive action has a preview and confirmation.
- [ ] Inspection, failure, storm and repair results appear in the journal/inbox and are inspectable.
- [ ] A student can explain why a failed lane stops field work.
- [ ] Lane card shows condition, due day and served fields.
- [ ] Repair visibly reopens access and resumes named queued work.
- [ ] The banner names lane and field and offers `Repair`, `Queue work`, `Choose another field`.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing; missing values read `Not published`.
- [ ] At 360 px the card and service panel do not overflow and axe is clean.
- [ ] A test would fail if a paused order were labelled failed or a repair did not resume it.

## Core dependencies (out of scope)

- Field-access blocking from lane condition is engine-owned (`water-plan.ts:1258-1265`).
- Work-order pause/resume on access must be engine state, not a browser trick.
- The 150-day clock, inspection risk and seeded outcomes are engine rules.
- Storm damage and NAV pricing come from the engine; the UI reads the seam.
- Named paused work orders must be published before the banner can show them.
