# Maintenance shop - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/45-maintenance-shop-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk is unusually deep (fleet list with condition gauges, a machine dossier with hours, service, resale and fuel, repair quotes, parts and attachments, a booking board, shop-versus-dealer comparison, an auction dependency check, power, dryer and a service queue) and a guided machine-care wizard exists, but the shop frame is missing: no bay bench, no parts shelf with lead-time ordering, no evening service planner, no breakdown banner with paused orders, no fleet value panel with a NAV basis and no season maintenance summary.

## What the prompt asks for

- One machine card per machine: condition, engine hours, service countdown, open jobs, grounded state and the next due item.
- Parts bought ahead: on-hand stock, incoming quantity, lead days and cost before a breakdown forces the purchase.
- Service scheduled for the evening so the Night pass completes it without stealing a work window.
- Repairs decided deliberately: shop versus dealer versus yard on quote, parts, bay hours, downtime and skill.
- Breakdowns understood: the wear inputs (fuel, terrain, cold starts) and the work orders that pause while a machine is grounded.
- Fleet value stated honestly: repair versus replace versus sell, with resale and NAV from engine values.
- A season summary separating preventive, reactive and no-maintenance outcomes.
- Guided Farm gets an Equipment desk with the machine card, bay bench, parts shelf, service planner, repair job card, breakdown banner, fleet value panel and season summary; Manual is brief; the AI cockpit is a fleet view of calls and rejected codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machine card with condition, hours, service, grounded state | partial | partial | no | Fleet rows with condition gauge and Down badge (`equipment-desk.tsx:233-274`); dossier hours/service/resale (`:761-808`, `machine-dossier.ts:210-262`); `MachineView` carries condition, hours, serviceDue, partsStatus (`protocol.ts:1018-1053`) |
| Fleet list to inspect | yes | partial | no | Fleet card with search (`equipment-desk.tsx:643-696`); chips for machines, average condition and out of service (`:610-619`) |
| Buy parts ahead with lead time and ETA | partial | partial | no | Parts and attachments are a read-only table (`equipment-desk.tsx:1076-1144`, `machine-dossier.ts:298-326`); a generic `order_input` exists (`action-catalog.ts:418-424`) but nothing ties a part order to a machine or shows its ETA |
| Schedule service in an evening slot | partial | partial | no | Service marker with engine hours and service life (`equipment-desk.tsx:933-978`, `machine-dossier.ts:1274+`); `repair_machine` runs in the M/A/E phases, not the Night pass (`machinery-repair.ts:55-107`); no evening-slot planner |
| Repair job card with quote, downtime and paused orders | partial | partial | no | Repair and resume section (`equipment-desk.tsx:1041-1075`); quote aggregation (`machine-dossier.ts:264-297`); resume plan (`:547-638`); downtime badge (`equipment-desk.tsx:255-262`) |
| Shop versus dealer versus yard comparison | yes | partial | no | Shop compare table (`equipment-desk.tsx:1193-1267`); `quoteComparison` and `shopCompare` (`machine-dossier.ts:363-421`, `:821-849`); `repair_machine` vendor/express arguments (`machinery-repair.ts:73-87`) |
| Shop-bench bays with jobs and queues | no | no | no | No bay model in any component; workshop groups are action buttons only (`equipment-desk.tsx:1268-1335`) |
| Breakdown banner with blocking order and recovery | no | no | no | Only a Down badge and repair-days badge on the machine row (`equipment-desk.tsx:251-262`); no banner or blocking-order list |
| Fleet value panel with resale, quote and NAV basis | partial | partial | no | Dossier resale and book value (`equipment-desk.tsx:761-808`); resale column in the service queue (`:1569-1629`); no NAV line with its basis |
| Sale preview naming dependent orders | yes | partial | no | Auction check lists dependent orders, fields and spare capability (`equipment-desk.tsx:1281-1334`, `machine-dossier.ts:639-729`) |
| Season maintenance summary | no | no | no | No component; `season-recap.tsx:50-120` has only generic money rows |
| Guided machine-care wizard | yes | partial | no | `machine-care-wizard.tsx:13-163` with a machine picker, operation picker and an estimate preview (`machine-plan.ts:36-112`) |
| AI cockpit fleet view with rejected codes | no | no | partial | Log and timeline only (`AIScreen.tsx:98-101`, `:806-840`); no machine, bay or job entity view |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No shop-bench model: `equipment-desk.tsx:1268-1335` is a row of workshop action buttons, not bays with an occupying job, stage, downtime left and the orders paused behind it.
- No parts shelf with ordering: the parts table (`:1076-1144`) only lists linked attachments and their condition; there is no on-hand count, incoming quantity, ETA or "order this part" verb with a cost preview.
- No service planner: service info is a gauge on the dossier (`:933-978`); nothing shows the next evening slot, the machines due, a cost preview or a bay conflict.
- No breakdown banner: a grounded machine is a badge (`:251-262`); the failed component, the blocking work order and the recovery actions are never assembled.
- The repair path is quote inspection plus a generic form; there is no job card that reconciles the quote against the posted cash line by line (`machine-dossier.ts:264-297` reads quotes but no receipt).
- No fleet value panel: resale and book value appear as dossier facts (`equipment-desk.tsx:761-808`) without a NAV contribution, a last repair quote beside them or a repair-versus-replace verdict.
- No season maintenance summary separating preventive, reactive and no-maintenance columns (`season-recap.tsx:50-120` is generic money).
- The dryer section says plainly that the batch queue is not persisted (`equipment-desk.tsx:1441-1488`), so dryer work cannot be planned from the desk.
- No machine-specific suggestion or hint: `suggestions.ts` and `hints.ts` have no machinery entry, so a failing machine never rises to the player's attention outside the desk.
- `language.ts:3-46` has no equipment refusal codes beyond `MACHINE_AT_FULL_CONDITION` and `REPAIR_ALREADY_PENDING`, so an out-of-service or no-crew refusal reads mechanically.

## Proposed UX

- **Equipment desk -> Fleet header:** machines, average condition, down count, open jobs, parts in transit and the next service due, each as a labelled chip that filters the list.
- **Machine card (always visible):** name and id, condition bar with the settled percentage, engine hours, service countdown in days, parts readiness, bay state, grounded badge and the one enabling verb ("Repair", "Schedule service", "Sell"). The card is the entry point for every machine action.
- **Shop bench:** bay rows with the occupying job, its stage, downtime remaining and the work orders paused behind it; empty bays show "free tonight" and a queue below the bench.
- **Parts shelf:** one row per part with on-hand, incoming, ETA in days, the machines that need it and an Order button that previews lead time and cash before confirming.
- **Service planner:** the next evening slot, the machines due, the cost preview and a warning when two machines want the same bay; confirming schedules the Night service.
- **Repair job dialog:** quote lines (parts, labour, dealer premium), downtime days, the paused-order list with links, a resume preview, and after posting a receipt that reconciles each quote line against the cash line.
- **Breakdown banner:** on the machine card and at the top of the desk: the machine, the failed component in plain words, the blocking order and three actions (Repair in shop, Dealer repair, Reassign the order).
- **Fleet value panel:** per machine full-condition value, current resale, last repair quote and the NAV contribution with its basis ("resale quote, not a settled sale"); a Repair / Replace / Sell comparison for the selected machine.
- **Season summary:** preventive, reactive and no-maintenance columns with parts, service, repair, fuel, downtime and resale.
- **Empty state:** "No machines yet. Buy one in the Shop, then the Equipment desk tracks its condition, parts and service."
- Primary flow: open the desk -> read the machine card -> order the part with its ETA -> schedule evening service -> repair the breakdown -> read the receipt -> compare dealer and shop quotes -> check the fleet value panel.

## Data and server needs

- Project bay records (bay id, job id, stage, downtime left, paused order ids) and a parts-inventory projection (on hand, incoming, ETA, needed-by machine) into `EquipmentDeskView` (`protocol.ts:994-998`).
- Extend `MachineView` (`protocol.ts:1018-1053`) with service countdown days, parts ETA, current bay or job, and the blocking work-order ids.
- Publish a repair receipt with quote lines and posted cash lines so the UI can reconcile without recomputing engine arithmetic.
- Publish the fleet NAV contribution and its basis, plus the last repair quote per machine; if the engine cannot post a post-repair resale, return null for an honest unavailable state.
- Project the season maintenance breakdown (preventive, reactive, no-maintenance) from ledger and work-order records.
- Add a dryer batch queue projection or keep the current explicit "not persisted" note (`equipment-desk.tsx:1487`).
- Map equipment refusal codes in `language.ts` with the next valid action and the enabling tool.

## Accessibility

- Full keyboard path: map -> Equipment desk -> machine card -> parts or job dialog -> confirm; dialogs trap focus and restore it on close.
- Condition, urgency and grounded state carry an icon and a word, never colour alone ("Down", "Service due in 3 d").
- Units with tabular figures everywhere: engine hours, %, days, $ and $/hour; the fleet table has a text summary and sortable columns.
- The condition bar and any count-up are removed under reduced motion; the settled number is unchanged.
- Sound is opt-in; every sound moment also has a text result.
- 8th-grade copy; "bay hours", "downtime", "resale" and "NAV" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** machines have capacity, need fuel and maintenance, and can break down.
- **Likely misconception:** that a machine works until it breaks and that a repair quote is the final bill. The card must show condition and service countdown together, and the receipt must reconcile quote to posting.
- **First success:** ordering a part that arrives before the breakdown and completing an evening service without losing a work window.
- **Teaching order:** inspect -> order a part -> schedule service -> repair a breakdown -> compare dealer and shop -> read the fleet value.
- **Safe practice:** practice mode with one machine; repairs are previewed with quotes; nothing is irreversible except an auction sale, which lists its dependent orders first.

## Usability risks

- **A repair quote is trusted but the posting differs** - prevention: show the quote before and reconcile it line by line after; recovery: open the receipt from the journal.
- **A machine is sold while it is needed** - prevention: the sale preview lists every dependent order and field (`equipment-desk.tsx:1281-1334`); recovery: cancel before confirm.
- **A capacity is believed that the machine cannot do** - prevention: the machine card names the governing limit (implement, power, crop scope) and the power check shows engine versus implement kW (`:809-849`); recovery: the work-order refusal names the limit.
- **A part ETA is read as a promise** - prevention: label it an estimate with its order date; recovery: the shelf shows the actual arrival when it posts.

## Emotional experience and pacing

- **Before:** ownership and a touch of worry about the fleet.
- **During:** the satisfaction of matching machine, part and bay to the job.
- **After:** relief when a repair posts and the paused order moves again.
- **Peak and ending:** the peak is a machine resuming the order it was blocking; the ending is the fleet value panel at season close. Remove spreadsheet drudgery - the bench should read like a shop, not a ledger.

## Juice and feedback moments

- **Repair completes** (level 2): the condition bar fills to the settled value and the paused order chip flips to queued; reduced motion: final values only; sound: one warm mechanical click, opt-in.
- **Machine breaks down** (level 2): the machine tile shows a Down badge with the blocking order and a plain failed component; reduced motion: static badge; sound: one low note, opt-in.
- **Service runs overnight** (level 1): the planner row ticks to done in the morning journal; reduced motion: static row; sound: none.
- **Auction settlement** (level 3, a milestone): the sale ticket counts to the net and the depreciation line dims; reduced motion: final ticket; sound: a quiet gavel, opt-in.

## Open questions

- How much fleet detail is fun before it becomes spreadsheet management?
- Should the player be able to lease instead of buy at the start?
- Is a dealer repair a real choice, or always a trap for the impatient?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every machine card shows condition, engine hours, service countdown and grounded state.
- [ ] Parts show on-hand stock, incoming quantity and ETA before an order is placed.
- [ ] A repair preview lists the work orders that will pause and the downtime in days.
- [ ] The job receipt reconciles the quote against the posted cash line by line.
- [ ] The fleet value panel shows resale and NAV from engine values with their basis.
- [ ] A sale preview names every order that depends on the machine.
- [ ] Any value the engine does not publish - a future quote, a resale after damage - shows an honest unavailable state.

## Core dependencies (out of scope)

- Wear rates, breakdown rolls, cold-start risk, repair downtime and quote arithmetic are engine models; the UI displays their results.
- Parts catalog, lead times, bay capacity and dealer economics are engine and catalog truth.
- Service completion in the Night pass, cash settlement, resale and NAV are engine authority.
- If the engine cannot publish a post-repair resale or a future quote, the UI says so plainly instead of estimating one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - No shop-bench model: `equipment-desk.tsx:1268-1335` is a row of workshop action buttons, not bays with an occupying job, stage, downtime left and the orders paused behind it.
  - No parts shelf with ordering: the parts table (`:1076-1144`) only lists linked attachments and their condition; there is no on-hand count, incoming quantity, ETA or "order this part" verb with a cost preview.
  - No service planner: service info is a gauge on the dossier (`:933-978`); nothing shows the next evening slot, the machines due, a cost preview or a bay conflict.
  - No breakdown banner: a grounded machine is a badge (`:251-262`); the failed component, the blocking work order and the recovery actions are never assembled.
  - The repair path is quote inspection plus a generic form; there is no job card that reconciles the quote against the posted cash line by line (`machine-dossier.ts:264-297` reads quotes but no receipt). - likely addressed - verify
  - No fleet value panel: resale and book value appear as dossier facts (`equipment-desk.tsx:761-808`) without a NAV contribution, a last repair quote beside them or a repair-versus-replace verdict.
  - No season maintenance summary separating preventive, reactive and no-maintenance columns (`season-recap.tsx:50-120` is generic money).
  - The dryer section says plainly that the batch queue is not persisted (`equipment-desk.tsx:1441-1488`), so dryer work cannot be planned from the desk.
  - No machine-specific suggestion or hint: `suggestions.ts` and `hints.ts` have no machinery entry, so a failing machine never rises to the player's attention outside the desk.
  - `language.ts:3-46` has no equipment refusal codes beyond `MACHINE_AT_FULL_CONDITION` and `REPAIR_ALREADY_PENDING`, so an out-of-service or no-crew refusal reads mechanically.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
