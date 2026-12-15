# Lane - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-03-lane.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a failed lane really blocks field work, pauses work orders with a named reason and derates access through the engine's field gate, and the Water & Energy desk shows the lane's condition, due day and the paused order ids, but there is no per-field access panel, no queue or resume verb, no calendar against harvest, no NAV receipt and no AI watchlist.

## What the prompt asks for

- Show lane condition, inspection clock and overdue risk as clearly as a field's crop stage.
- Make the access consequence concrete: a failed lane blocks machinery and field work.
- Tie maintenance to the farming calendar: inspect and repair in the quiet window, not during harvest.
- Make repair a work order with crew, machine and time, and make the reopening visible.
- Let a student reason about cost versus the value of access.
- Guided Farm: `Buildings & works` card, `Roads and access` group, a lane row with condition, `Inspect in N days` and a `Field access` chip, a blocked-work-order banner naming field and lane, and the inspection day on the deadline wall.
- Manual: `More tools` → `Infrastructure`, an asset picker, inspect/repair/construct and a service panel listing fields reached.
- AI cockpit: an `Access watchlist` with lane condition, due day, fields blocked and the model's calls.
- A lane card with id, condition bar, due day, overdue chip, `Serves: Field 5, Field 6`, last inspected and a calendar marker.
- A blocked-work banner with field, work order, lane and `Repair lane` / `Queue work` / `Choose another field`.
- A repair sheet with machine, crew, days, cost, condition after and `Days of access this restores`, plus a service panel and a calendar view.
- On failure: an Inbox notice, a red card, a field banner, and the queued work order clearly paused, not failed. On repair: access restored, queued work resumes, NAV recovers, one cost line.
- Warnings: harvest window approaching, lane overdue, low condition, storm forecast. Never silent: the player can trace "why can't I work this field?" to the card.
- Failure recovery for a failed lane, insufficient cash, no machine, overdue inspection, pledged asset and already-applied damage; a rejected action changes nothing.
- Accessibility: condition as a number and a word, a politely announced and keyboard-reachable banner, a calendar list alternative, units, reduced motion, 360 px, axe-clean with `Repair lane L-2` naming the lane and field.

## Current UX support

Legend: yes = the surface does the job today; partial = something adjacent exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Condition, due day, overdue risk | partial | partial | no | The drainage asset row shows a gauge and due day (`water-desk.tsx:1932-1973`); due day is 150 (`infrastructure-service.ts:53-54`); overdue days and last inspected are not projected (`observe-views.ts:2861-2874`) |
| Access consequence: field work blocked | partial | partial | no | A failed lane blocks the field gate (`infrastructure-service.ts:319-344`) and the scheduler pauses the order with a named reason (`scheduler/index.ts:1000-1038`); the banner says `Field access is blocked` without naming the field (`water-desk.tsx:1998-2004`) |
| Serves-field list | no | partial | no | Asset rows carry no `fieldId` (`observe-views.ts:2861-2874`); the status tool publishes the gate per field (`registry/infrastructure.ts:455-468`) |
| Repair as a work order with crew and machine | partial | partial | no | Direct cash repair (`registry/infrastructure.ts:300-416`); construct only through the generic `start_work_order` (`registry-work-orders.ts:414-436`); no machine or crew on the direct path |
| Queued work visibly paused, then resumed | partial | partial | no | Paused ids print as `holds WO-…` (`water-desk.tsx:2092-2096`); pause reason is engine state (`scheduler/index.ts:1010-1038`); auto-resume is attempted at Night with crew and machine gates (`scheduler/index.ts:1746-1900`), and `resume_work_order` is not offered on the card |
| Calendar against planting and harvest | no | no | no | The finance calendar lives in the Money desk (`finance-desk.tsx:1779-1793`); no farm-work calendar shows lane inspection against harvest windows on this card |
| NAV moves once on failure and repair | no | partial | no | NAV follows condition through one authority (`infrastructure-service.ts:346-359`); no receipt shows the delta |
| Inspection day on the deadline wall | partial | partial | no | The yearly Night notice is the only signal (`infrastructure-assets.ts:3271-3382`); named/scheduled deadlines are the only wall entries (`observe-views.ts:5131-5144`) |
| Repair sheet machine/crew/days/cost/fields reopened | no | partial | no | The generic form shows schema fields; no access-restored line exists |
| AI access watchlist | no | no | no | `assetWatch` is in the observation (`observe-views.ts:2818`); the cockpit streams logs (`AIScreen.tsx:792-803`) |

## Gaps

- No served-field list on the card: infrastructure asset rows carry no `fieldId` (`observe-views.ts:2861-2874`) even though the state stores it (`infrastructure-assets.ts:181-212`), while gates publish `servesFieldId` (`observe-views.ts:2890-2894`).
- The blocked banner never names the field or the work order: it prints `Field access is blocked - lane L-2 has failed` and a repair button or a phase note (`water-desk.tsx:1998-2024`). The paused order ids sit on the watch row, not the banner (`:2092-2096`).
- Overdue days, last inspected, status word and a condition trend are absent from the projection (`observe-views.ts:2861-2874`) although the state and status tool hold them (`infrastructure-assets.ts:181-212`, `registry/infrastructure.ts:417-473`).
- A healthy lane has no inspect entry: the watch row's enabling tool stays `get_infrastructure_status` until overdue (`observe-views.ts:2615-2622`).
- Repair and resume are disconnected. The order pauses with `paused_weather` and a reason (`scheduler/index.ts:1010-1038`); Night may auto-resume it if crew and machine are free (`scheduler/index.ts:1746-1900`), otherwise the player must find `resume_work_order`, which the lane row never offers.
- No `Queue work` or `Choose another field` verb exists on the banner; the only access-failure action is `Repair`.
- Repair is a direct cash button with no machine, crew or days (`registry/infrastructure.ts:300-416`); the crewed construct path is the generic work-order form (`registry-work-orders.ts:414-436`) and shows no `Days of access this restores`.
- No calendar view comparing the 150-day inspection, the repair window and harvest. The seasonal urgency the prompt describes has no visual home.
- No NAV receipt on failure or repair: condition pricing is inside scoring (`infrastructure-service.ts:346-359`) and the desk shows no delta.
- No storm damage receipt for lanes: weather damage settles at Night (`infrastructure-assets.ts:1330-1435`) and nothing surfaces it.
- No service percentage per field: the watch row shows `Field access` as a chip (`water-desk.tsx:2081-2091`) but not the derated factor or which field is unreachable.
- Records > Infrastructure is the generic record list (`office-dialog.tsx:803-862`), with no lane status or paused orders.
- The empty state cannot be built as written: the Shop does not sell lanes; registration is `register_infrastructure_asset` (`registry/infrastructure.ts:137-258`).

## Proposed UX

- **Roads card** in the Water & Energy desk: one row per lane - `L-2 · serves Field 5, Field 6 · condition 48% (Worn) · due day 61 · in 6 days · access 62%`, sorted by blocked, overdue, low condition.
- **Row verbs**: `Inspect`, `Repair`, `Queue work` (when orders are paused) and `View fields`, each opening a sheet with the deal first.
- **Blocked-work banner**: `Field 5 cannot be reached: lane L-2 has failed.` with `Repair lane L-2`, `Queue work` and `Choose another field`; it lists the paused order ids and never says "failed" when the order is only paused.
- **Repair sheet**: machine, crew, days, cost, condition after and `Days of access restored`; a construct work order is the primary path, direct repair the fallback when no crew is free.
- **Resume affordance**: after repair, the banner becomes `Access restored · WO-12 ready to resume` with `Resume work` (or `Auto-resumes tonight` when the engine will do it).
- **Service panel**: each field `reachable` or `blocked`, with the waiting orders and the access factor.
- **Calendar strip**: one row per lane showing inspection due, planned repair and the planting/harvest windows it collides with, with a list alternative.
- **Receipts**: inspection, failure at Night, repair completion with NAV delta and resumed orders.
- **AI cockpit**: an access watchlist fed by `assetWatch` - lane, condition, due, fields blocked, paused orders, service state, the model's calls and the notices they produced.

Primary flow: the player sees `Lane L-2 · condition 48% · inspect due in 6 days` and the fields it serves → tries a field work order and sees it paused → the banner names the field, the lane and the order → `Inspect` shows the risk → `Repair` previews machine, crew, days and cost → confirm runs the job → completion reopens the lane, clears the banner and shows the queued order running (or a `Resume work` button) → the receipt shows cost against lost days and the NAV recovery.

## Data and server needs

- Add `fieldId`, `servedFieldIds`, `overdueDays`, `daysUntilDue`, `lastInspectedDay`, `repairCostCents` and the access factor to the asset projection (`observe-views.ts:2861-2874`), from state and the status tool (`infrastructure-assets.ts:181-212`, `registry/infrastructure.ts:417-473`).
- Publish the per-field gate (failed asset ids, kinds, scope) with the desk slice, not only inside `get_infrastructure_status` (`registry/infrastructure.ts:455-468`).
- Add a resume verb or a `resumePendingWorkOrderIds` flag to the watch row so the UI can distinguish `will auto-resume` from `needs resume` (`scheduler/index.ts:1746-1900`).
- Publish the NAV delta per asset on failure and repair (`infrastructure-service.ts:346-359`).
- Add a calendar entry for the lane inspection day with `inspect_infrastructure_asset` as the enabling tool (`observe-views.ts:5131-5144`).
- Surface the paused order reason in plain words on the banner; the engine already writes `field blocked by … asset(s) …` (`scheduler/index.ts:1016`).
- Add `language.ts` copy for `NO_REPAIR_NEEDED`, `UNKNOWN_ASSET` and resume-refusal codes.

## Accessibility

- Condition is a number, a word and a bar, never colour alone (`water-desk.tsx:1958-1970`).
- The blocked banner is announced politely (`role="alert"` only when it blocks work) and is keyboard reachable; its buttons keep 44 px targets.
- The service panel and calendar each have a text list alternative.
- Amounts and days use units and separators; fields are named in full (`Field 5`), not by id alone.
- The keyboard path row → sheet → confirm returns focus to the row; Escape keeps a discard guard (`action-dialog.tsx:215-235`).
- Reduced motion keeps the access change instant; the banner appears without a slide.
- At 360 px the lane card and service panel fit without horizontal scroll.
- Axe must be clean with the banner open, and `Repair lane L-2` must name the lane and the field.

## Player mental model and learnability

- **Prerequisites:** machines must reach fields, and a work order needs access.
- **Likely misconception:** a lane matters only when driving. A failed lane blocks the work order itself; the field banner must connect "cannot work" to the lane.
- **First success:** inspect a lane before its 150-day due day and see the served-fields list.
- **Teaching order:** condition and served fields, inspect, blocked work, repair and reopen, timing against harvest.
- **Safe practice:** a lane serving one small field lets the first failure pause rather than ruin a harvest.

## Usability risks

- **Discovering a failed lane only when the work order fails** - prevention: the lane card shows condition and due day and the deadline wall carries the inspection; recovery: the banner names the lane and offers `Repair lane`, `Queue work` and `Choose another field`.
- **Repairing during harvest** - prevention: the calendar view compares the due day with planting and harvest windows; recovery: the repair sheet shows days of access restored.
- **Losing a queued work order** - prevention: the banner states the order is paused, not failed; recovery: repair visibly resumes the queue or offers `Resume work`.
- **Reading NAV as stable** - prevention: the receipt shows the NAV change on failure and repair; recovery: the journal keeps one line per change.
- **A missing condition or NAV read as zero** - prevention: an absent value shows `Not published` with its reason; recovery: the journal keeps one line per NAV change.
- **The repair sheet confirming with no machine assigned** - prevention: `Confirm` is disabled with `Assign a machine first` on its face; recovery: the picker keeps unavailable machines listed with reasons.

## Emotional experience and pacing

- **Before:** urgency before harvest.
- **During:** focused repair planning with a crew and a clock.
- **After:** the small triumph of a reopened lane.
- **Peak and ending:** the queued order starting again is the peak; the cost-versus-lost-days receipt is the ending.

## Juice and feedback moments

- **Blocked banner** (level 2): the field and lane names appear together with the buttons; reduced motion: static banner; sound: none.
- **Inspection** (level 2): the condition bar moves and last inspected updates; reduced motion: instant; sound: none.
- **Repair complete** (level 3): the lane reopens and the queued order moves to running; reduced motion: instant state; sound: opt-in gravel.
- **Storm damage** (level 2): the receipt shows the cap and the NAV line; reduced motion: static receipt; sound: none.

## Open questions

- Is a failed lane better taught by a paused work order or by a lost harvest day?
- Does the calendar view actually change when students schedule repairs?
- Should the lane card show fields served as a map or a list first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [x] The result is visible in the journal/inbox and inspectable - notices and ledger lines exist.
- [ ] A student can explain why a failed lane stops field work.
- [ ] The lane card shows condition, due day and served fields.
- [ ] Repair visibly reopens access and resumes queued work.
- [ ] The blocked banner always names the lane and offers a next action.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.
- [ ] The repair sheet shows machine, crew, days, cost and fields reopened before confirm.
- [ ] The blocked banner names the lane and the field and offers `Repair lane`, `Queue work` and `Choose another field`.
- [ ] A paused work order is labelled `paused`, never failed, and resumes after repair.
- [ ] A missing condition or NAV reads `Not published`, never zero.
- [ ] A test names the behaviour: a failed lane pauses a queued order and repair resumes it - the pause and watch row are tested (`tests/unit/engine/enh-asset-watch-list.test.ts:74-120`), resume is engine-attempted (`scheduler/index.ts:1746-1900`) but not proven.

## Core dependencies (out of scope)

- Field-access blocking from lane condition is engine-owned (`infrastructure-service.ts:319-344`).
- The observation projection needs an asset list with field mapping for the watchlist (`observe-views.ts:2861-2874`).
- Work-order pause and resume on access must be engine state, not a UI trick (`scheduler/index.ts:1010-1038`, `:1746-1900`).
- Storm damage and NAV pricing come from the engine (`infrastructure-assets.ts:1330-1435`, `infrastructure-service.ts:346-359`).
- The 150-day inspection clock and its risk are engine rules (`infrastructure-service.ts:47-76`, `infrastructure-assets.ts:913-970`).
