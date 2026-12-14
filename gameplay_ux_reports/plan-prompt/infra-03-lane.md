# Lane - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-03-lane.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a failed lane really does pause field work and the engine names the asset, but the dashboard shows the lane only as a generic drainage row and reports the pause as weather: there is no blocked-work banner, no served-field list, no repair verb and no calendar against harvest.

## What the prompt asks for

- Show lane condition, inspection clock and overdue risk as clearly as a field's crop stage.
- Make the access consequence concrete: a failed lane blocks machinery and field work.
- Tie maintenance to the farming calendar: inspect and repair in the quiet window, not during harvest.
- Make repair a work order with crew, machine and time, and make the reopening visible.
- Let a student reason about cost versus the value of access.
- Guided Farm: a `Roads and access` group with condition, `Inspect in N days` and a `Field access` chip; a blocked-work-order banner naming the field and lane; the inspection day on the Deadline wall.
- Manual: an asset picker with inspect/repair/construct and a service panel listing fields reached.
- AI cockpit: an Access watchlist with lane condition, due day, fields blocked and the model's calls.
- Screens: lane card, blocked-work banner, repair sheet with `Days of access this restores`, service panel, calendar view, receipts and an empty state.
- Feedback: before repair show cost, time, fields reopened and queued work unblocked; on failure pause the queued order visibly rather than failing it; on repair resume it and post one cost line.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lane condition and due day visible | partial | partial | no | the Drainage card lists lane assets with a condition gauge, `failed` badge and due day (`water-desk.tsx:366-373`, `water-desk.tsx:1169-1210`); the 150-day clock is `infrastructure-service.ts:54-56` |
| `Field access` service chip and served fields | no | partial | no | `assetWatch` for a lane advertises only `field_access` (`observe-views.ts:1975-1985`); `get_infrastructure_status` returns the field gate per asset (`registry/infrastructure.ts:391-440`); no UI lists served fields |
| Blocked work order connected to the lane | partial | partial | no | the scheduler pauses with `field blocked by lane asset(s) …` (`scheduler/index.ts:960-985`); the pause is stored as `paused_weather` via `pauseWorkOrder(order, 'weather', reason, …)` (`scheduler/index.ts:977-984`); `pausedWorkOrderIds` is projected in `assetWatch` (`observe-views.ts:2157-2193`) but not rendered |
| Queued work visibly paused, not failed | no | partial | no | paused orders keep their status (`scheduler/index.ts:960-990`); the journal shows a generic paused notice, and the banner with `Queue work` does not exist |
| `Inspect` action | no | partial | no | `inspect_infrastructure_asset` (`registry/infrastructure.ts:234-273`); risk rises with condition and overdue days (`infrastructure-assets.ts:915-930`) |
| `Repair` as a work order | no | partial | no | `repair_infrastructure_asset` with a completed construct order (`registry/infrastructure.ts:274-390`); construct binding at `registry-work-orders.ts:429` |
| Calendar view against planting and harvest | no | no | no | the only farm calendar is a season ribbon (`season-journey.tsx:4-15`); `CalendarStrip` appears in finance, equipment and contractor desks only (`finance-desk.tsx:1073-1087`) |
| Deadline wall item for the inspection | no | no | no | no lane due-day deadline is produced (`observe-alerts.ts:517-680`); the `lane_culvert_check` chore exists (`task-assignments.ts:146-149`) but is unlinked |
| Records > Infrastructure table | partial | partial | no | assets are generic records and Drainage rows (`water-desk.tsx:1143-1214`); no table with served fields or history |
| Receipts for failure, repair, NAV | partial | partial | no | generic journal results (`journal-panel.tsx:135-279`); no lane-specific receipt |
| Access watchlist and replay | no | no | partial | `AIScreen.tsx:167-213` log text; decision trace only on the run detail page (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The blocked-work story is mislabelled: a failed lane pauses the order as `paused_weather` (`scheduler/index.ts:977-984`) even though the reason text names the lane. A student reads "weather" and looks at the sky, not the lane.
- No banner connects `Field 5 cannot be reached` to lane `L-2` and offers `Repair lane`, `Queue work` or `Choose another field`; the gate data exists (`infrastructure-service.ts:319-360`).
- The `assetWatch` row for a lane lists only `field_access` (`observe-views.ts:1982`), yet a lane is also in `DRAINAGE_ASSET_KINDS` and derates field drainage (`infrastructure-service.ts:168-174`, `infrastructure-service.ts:210-230`). The watch row under-reports the service.
- Served fields are never shown: `Serves: Field 5, Field 6` requires the field gate or the asset's `fieldId`, and no desk renders it.
- No inspect, repair or construct buttons: the action catalog has no infrastructure entries and the water desk quick actions only filter catalog actions (`water-desk.tsx:26-27`, `water-desk.tsx:1313-1330`).
- No calendar that compares the 150-day inspection or a planned repair with planting and harvest windows; the season ribbon carries no field windows (`season-journey.tsx:4-15`).
- No Deadline wall item or Inbox reminder for the lane inspection day, and no harvest-window warning.
- The NA V change on failure and repair (`infrastructure-service.ts:378-400`) never appears in the journal as a readable line.
- The empty state (`water-desk.tsx:1146-1149`) does not explain that lanes let machines reach fields; the glossary has no `lane`, `field access` or `work order paused` entry; `explainCode` has no `FIELD_BLOCKED_BY_LANE` or `WORK_ORDER_PAUSED` copy (`language.ts:47-57`).
- `maintenanceDue` (`shop.ts:271-283`) computes overdue with `dueDay < day`, ignoring the year, while `infrastructureOverdueDays` is the authority (`infrastructure-service.ts:103-121`); the two can disagree across a year boundary.

## Proposed UX

- **Farm board > `Buildings & works` > `Roads and access`:** a `Lane L-2` row with a condition bar and number, a word status (`Condition 48% · inspect in 6 days`), a `Field access` chip, and a chevron into the lane card.
- **Lane card:** id, condition bar, due day and countdown, overdue chip, `Serves: Field 5, Field 6`, last inspected, and a small calendar marker for the inspection day.
- **Blocked-work banner (pinned on the field board and the work-order row):** `Field 5 work is paused - lane L-2 has failed.` with `Repair lane`, `Queue work` and `Choose another field`.
- **Repair sheet:** machine, crew, days, cost, condition after, and `Days of access this restores`, plus the queued work orders it will unblock by id.
- **Service panel:** each served field with `reachable` or `blocked`, and the work orders waiting.
- **Calendar view:** inspection due and planned repair drawn against planting and harvest windows, with a plain warning when a repair lands in harvest.
- **Receipts:** inspection, failure (lane, fields, paused orders), storm damage with cap, repair (cost versus lost days), NAV change - one card each.
- **Empty state:** "No lanes yet. Lanes let machines reach fields. Add one from the Shop."
- **Manual:** an asset picker filtered to lanes with `Inspect`, `Repair` and `Construct`, and a service panel listing fields reached and waiting orders.
- **AI cockpit:** an Access watchlist with lane id, condition, due day, fields blocked, paused order ids, the model's calls and the resumed queue after repair.

## Data and server needs

- Render `assetWatch.pausedWorkOrderIds` and `enablingTool` for each lane; both are already projected (`observe-views.ts:2079-2230`).
- Extend the `assets` slice with `overdueDays`, `daysUntilDue`, `lastInspectedDay`, `repairCostCents`, `serviceFactor`, `fieldGate` and served `fieldIds` from `get_infrastructure_status` (`registry/infrastructure.ts:391-440`).
- Distinguish an access pause from a weather pause in the work-order status or expose the pause reason separately, so the UI never says "weather" for a failed lane (`scheduler/index.ts:977-984`).
- Push lane due days and harvest-window proximity into the named deadline list with an enabling tool (`observe-alerts.ts:517-680`).
- Project queued and paused work orders per field with their resume condition, and the NAV delta on failure/repair (`infrastructure-service.ts:378-400`).
- Add catalog actions `infrastructure-inspect`, `infrastructure-repair`, `infrastructure-construct` and `queue-field-work` with property keys the ActionDialog can prefill.

## Accessibility

- Condition is a number and a word, not just colour; the blocked banner is announced politely (`aria-live="polite"`) and is keyboard reachable.
- The calendar has a list alternative with dates and window names.
- Amounts and days use units and separators; the pause reason is a plain sentence, not a code.
- Keyboard path from banner to repair sheet to confirm, with focus returned to the paused order afterwards.
- Reduced motion keeps the access change instant and the resumed order state readable.

## Player mental model and learnability

- **Prerequisites:** the student knows machines must reach fields and that a work order needs access.
- **Likely misconception:** a lane matters only when driving. A failed lane blocks the work order itself; the field banner must connect "cannot work" to the lane.
- **First success:** inspect a lane before its 150-day due day and see the served fields list.
- **Teaching order:** condition and served fields, inspect, blocked work, repair and reopen, then timing against harvest.
- **Safe practice:** a lane serving one small field lets the first failure pause rather than ruin a harvest.

## Usability risks

- **Discovering a failed lane only when the work order fails** - prevention: the lane card shows condition and due day and the Deadline wall carries the inspection; recovery: the blocked banner names the lane and offers `Repair lane`, `Queue work` and `Choose another field`.
- **Blaming the weather for a lane pause** - prevention: the reason text and banner name the lane and the paused order; recovery: one `Repair lane` action resumes it.
- **Repairing during harvest** - prevention: the calendar view compares the due day with planting and harvest windows; recovery: the repair sheet shows days of access restored.
- **Trust risk: reading NAV as stable** - prevention: the receipt shows the NAV change on failure and repair; recovery: the journal keeps one line per change.

## Emotional experience and pacing

- **Before:** urgency before harvest.
- **During:** focused repair planning with a crew and a clock.
- **After:** the small triumph of a reopened lane.
- **Peak and ending:** the queued work order starting again is the peak; the cost-versus-lost-days receipt is the ending.

## Juice and feedback moments

- **Blocked banner** (level 2): the field and lane names appear together with buttons; reduced motion: static banner; sound: none.
- **Inspection** (level 2): the condition bar moves and last inspected updates; reduced motion: instant; sound: none.
- **Repair complete** (level 3, milestone): the lane reopens and the queued work order moves to running; reduced motion: instant state; sound: none.
- **Storm damage** (level 2): the receipt shows the cap and NAV line; reduced motion: static receipt; sound: none.

## Open questions

- Is a failed lane better taught by a paused work order or by a lost harvest day?
- Does the calendar view actually change when students schedule repairs?
- Should the lane card show fields served as a map or a list first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why a failed lane stops field work.
- [ ] The lane card shows condition, due day and served fields.
- [ ] Repair visibly reopens access and resumes queued work.
- [ ] The blocked banner always names the lane and offers a next action.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Field-access blocking from lane condition is engine-owned (`infrastructure-service.ts:319-360`).
- The observation projection needs an asset list for the watchlist (`observe-views.ts:2079-2230`).
- Work-order pause and resume on access must be engine state, not a UI trick (`scheduler/index.ts:960-990`).
- Storm damage and NAV pricing come from the engine (`infrastructure-assets.ts:1308-1420`, `infrastructure-service.ts:378-400`).
- The 150-day inspection clock and its risk are engine rules (`infrastructure-service.ts:54-56`, `infrastructure-assets.ts:915-930`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: power & backup card, automation asset cards, nightly log, infrastructure watch, energy site card, rule-bound state.
- **Still open** (this report's own Gaps):
  - The blocked-work story is mislabelled: a failed lane pauses the order as `paused_weather` (`scheduler/index.ts:977-984`) even though the reason text names the lane. A student reads "weather" and looks at the sky, not the lane. - still open
  - No banner connects `Field 5 cannot be reached` to lane `L-2` and offers `Repair lane`, `Queue work` or `Choose another field`; the gate data exists (`infrastructure-service.ts:319-360`). - still open
  - The `assetWatch` row for a lane lists only `field_access` (`observe-views.ts:1982`), yet a lane is also in `DRAINAGE_ASSET_KINDS` and derates field drainage (`infrastructure-service.ts:168-174`, `infrastructure-service.ts:210-230`). The watch row under-reports the service. - still open
  - Served fields are never shown: `Serves: Field 5, Field 6` requires the field gate or the asset's `fieldId`, and no desk renders it. - still open
  - No inspect, repair or construct buttons: the action catalog has no infrastructure entries and the water desk quick actions only filter catalog actions (`water-desk.tsx:26-27`, `water-desk.tsx:1313-1330`). - still open
  - No calendar that compares the 150-day inspection or a planned repair with planting and harvest windows; the season ribbon carries no field windows (`season-journey.tsx:4-15`). - still open
  - No Deadline wall item or Inbox reminder for the lane inspection day, and no harvest-window warning. - still open
  - The NA V change on failure and repair (`infrastructure-service.ts:378-400`) never appears in the journal as a readable line. - still open
  - The empty state (`water-desk.tsx:1146-1149`) does not explain that lanes let machines reach fields; the glossary has no `lane`, `field access` or `work order paused` entry; `explainCode` has no `FIELD_BLOCKED_BY_LANE` or `WORK_ORDER_PAUSED` copy (`language.ts:47-57`). - still open
  - `maintenanceDue` (`shop.ts:271-283`) computes overdue with `dueDay < day`, ignoring the year, while `infrastructureOverdueDays` is the authority (`infrastructure-service.ts:103-121`); the two can disagree across a year boundary. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
