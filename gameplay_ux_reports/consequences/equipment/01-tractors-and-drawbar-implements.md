# Tractors and drawbar implements - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/01-tractors-and-drawbar-implements.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. This pass is a static re-read of the current tree: no tests, builds or type-checks were run.

## Verdict

Partially supported - and better instrumented than the last pass found. The Equipment desk now shows catalog tier / hp / required hp / width badges on the selected machine (`equipment-desk.tsx:1357-1388`), a fuel board with a delivery ladder and stranded orders (`:854-1075`), calibration rows with due dates, consequences and a Calibrate button (`:1656-1748`), a cold-watch card with per-machine Refuel and Lay up (`:1121-1267`), a winter lay-up banner (`:1077-1119`) and an auction check that names other machines sharing the capability (`:1990-2031`). The consequence loop itself is still missing: the fleet is one flat list with no Tractor / Tillage grouping or bound / idle / grounded mode, the till order form has neither an implement picker nor a required-vs-available hp check (`action-catalog.ts:169-178`), there is no tillage depth / seedbed / residue / fuel preview and the subsoiler's 5 kph limit is invisible, repair never says what it leaves behind and Night service heals to 100% (`engine/machinery-system.ts:2756`), the auction check has no quote, deductions or lien, and compaction / deep compaction / rooting depth have no machine-side carry-over card. On the UX pyramid this is usable for inspection but not yet convenient for the decide - act - confirm loop; the gating funnel still breaks at learnability (what the limit is) before usability.

## Since the last report

> The previous pass carried a Playwright evidence table. It was not re-run this pass. Each prior finding is re-checked against the current source below; where the source cannot answer, the row says "not verified this pass". The one prior `yes` (fuel against reserve) stays yes, and the fuel board gained a delivery ladder and review (`equipment-desk.tsx:918-947`, `:949-976`). The three rows that passed last time (plain language, preview, journal result) are not re-verified; nothing in this pass contradicts them.

| Prior finding | Status | Current evidence |
|---|---|---|
| Lay-up action in the guided flow | **Fixed** | `layUpAction` resolved at `equipment-desk.tsx:404-406`; per-machine "Lay up" button `:1217-1236`; `laidUp` on the view `protocol.ts:3494`; winter banner lists laid-up machines `equipment-desk.tsx:1077-1119` |
| Grouped Tractor / Tillage fleet board with mode badges | **Partly fixed** | Still one flat `Machines (N)` list sorted by name (`equipment-desk.tsx:1284-1296`; `observation.ts:5501-5503`). `MachineRow` now reads `outOfService`, `laidUp`, `repairTimeDays` into Down / Laid up / Repair badges (`equipment-desk.tsx:247-290`), but there is no Tractor / Tillage group and no bound / idle / grounded mode |
| Odometer shown on the machine | **Partly fixed** | Published at `protocol.ts:3493` and `observation.ts:4663-4665`; it would render in the Selected asset field list, which prints every scalar (`equipment-desk.tsx:92-110`, `:1396`), but the fleet row and wear hints never show it (`HINT_KEY` `:58-59`) and `formatValue` gives it no unit (`:82-90`) |
| Power match in hp before dispatch | **Remains** | Power check still plots engine kW vs implement kW (`equipment-desk.tsx:1486-1525`); `powerCheck` converts hp to kW (`machine-dossier.ts:1144-1202`, `HP_TO_KW` `:1022`); the till form has no power field (`action-catalog.ts:169-178`). A "needs N hp" badge now appears on the selected card (`equipment-desk.tsx:1369-1373`) |
| Machine / implement picker disables an incompatible pairing with its reason | **Remains** | Machine options are a flat `name (id)` list with condition / fuel detail only (`entity-options.ts:141-157`, `:183`; `action-catalog.ts:1767-1782`); no Tractor / Tillage group, no hp or mount disable. The engine does refuse at activation (`registry-work-order-activation.ts:1462-1485`) |
| Tillage depth panel (depth, speed, residue, seedbed, compaction, fuel) | **Remains** | Depth and passes are plain inputs (`action-catalog.ts:177`), bounded only by the generic schema 0.1-20 cm and 1-3 passes (`scheduler.ts:353-366`); no speed input; `workingSpeedKph` is never read under `src/_astro/src`, so the subsoiler's 5 kph (`equipment.json:366`) is invisible; compaction appears only after the fact (`machine-dossier.ts:1295-1305`) |
| Repair states what it does not restore; wear history kept | **Remains** | `RepairQuote` still carries parts, labour, total, days only (`machine-dossier.ts:24-29`), rendered as those four (`equipment-desk.tsx:761-777`, `:1750-1783`). Night service heals to condition 100 (`engine/machinery-system.ts:2756`), erasing the wear it should keep |
| Auction preview with quote, deductions by reason, lien check | **Remains** | `auctionImpact` returns dependent orders / fields plus other machines with the same capability (`machine-dossier.ts:679-736`), shown verbatim (`equipment-desk.tsx:1990-2031`). The quote, commission / transport split and lien guard exist only inside `sell_machine` (`tools/registry/machinery.ts:1489-1524`, `:1586-1602`) |
| Year-boundary card for compaction / deep compaction / rooting depth | **Partly fixed** | The Year boundary panel now renders grouped carryover rows generically (`finance-desk.tsx:1467-1572`; `carryover-plan.ts:36-46`), but `deepCompaction` and `rootingDepthCm` appear nowhere in the dashboard source although the engine publishes both (`observe-views.ts:3178-3183`) and raises a carryover alert (`observe-alerts.ts:2790-2799`) |
| Machine-scoped alert rows / filter | **Remains** | Alerts stay one global tab (`journal-panel.tsx:739-796`) with severity, enabling tool and text-linked records (`:762-784`); no machine filter or per-machine inbox |
| Fleet truth per machine | **Partly fixed** | `MachineView` now carries tier, hp, required hp, width, odometer, laid-up and calibration (`protocol.ts:3449-3504`); the selected card shows tier / hp / needs hp / width (`equipment-desk.tsx:1357-1388`). The fleet tile still has no fuel, service, calibration or work-order binding |
| Service clock | **Remains** | The service section still needs an interval from records (`machine-dossier.ts:1365-1401`; `equipment-desk.tsx:1610-1654`). `MachineView.serviceDue` (`protocol.ts:3465`; `observation.ts:4596`) is never read by the desk and the engine's 100 h / 500 km cadence (`engine/machinery.ts:237`, `:657`) is not in the view |
| Calibration ordinal and consequence | **Partly fixed** | Rows show last stamp, due day, overdue, due-in and a plain consequence with a Calibrate button (`equipment-desk.tsx:1656-1748`); the view carries interval / due / overdue (`protocol.ts:3503-3515`; `observation.ts:4538-4564`). No ordinal is shown, and a never-calibrated kind has no row and therefore no Calibrate button (`machine-dossier.ts:791-812`) |
| Name the limit (hp, tank, width, speed) | **Partly fixed** | hp / required hp / width badges `equipment-desk.tsx:1357-1388`; tank and reserve in the fuel board `:985-1008`. `DealerMachineView` carries required hp and working speed (`protocol.ts:3375-3378`) but the dealer row renders only hp and width (`shop-dialog.tsx:149-156`) |
| Attachment stamp | **Remains** | `attachmentId` / `headerId` are read (`equipment-desk.tsx:594-604`) only to feed the power check; the stamp is never rendered. Waiting orders do appear in the resume list (`:1750-1783`) |
| Watch it compound / compaction history | **Remains** | Condition gauge (`equipment-desk.tsx:279-287`) and post-hoc field warnings (`machine-dossier.ts:1295-1305` via `equipment-desk.tsx:1543-1575`); no compaction history or trajectory |
| See the spread (order, crew slot, field window) | **Remains** | Resume plan, booking calendar and fuel-paused orders exist (`equipment-desk.tsx:1011-1065`, `:1750-1783`, `:1854-1900`), but the crew slot and field window behind a grounded tractor are not shown as a chain |
| Act on the first warning (machine id, deadline, fixing tool) | **Remains** | Alerts carry severity and enabling tool (`journal-panel.tsx:762-784`) but not machine id, deadline or a machine-scoped fix action |
| Recover at a real cost (residual-wear line) | **Remains** | Repair quote, shop compare and resume list exist (`equipment-desk.tsx:761-777`, `:1902-1970`, `:1750-1783`); no condition restored vs kept line and no residual-wear statement |
| Face the buyer (discount / refusal, no relabel bypass) | **Remains** | Auction check `equipment-desk.tsx:1990-2031`; resale in the dossier `:749-759` and security desk `security-desk.tsx:332`. Fuel contamination is not on `MachineView` (`protocol.ts:3449-3504`) or `FuelMachineView` (`:3411-3418`), so it cannot discount or refuse a sale in the UI |
| Reconcile machinery NAV once | **Remains** | Settlement receipts (`settlement-desk.tsx:412-413`, `:565-572`) and dedupe outcomes (`journal-panel.tsx:354-356`) exist; no machinery-specific NAV reconciliation ties quote, invoice and sale proceeds together |
| Breakdown names the blocked order, both machines and the recovery action | **Remains** | The resume list names order, operation, status and next step (`machine-dossier.ts:542-577`), but `WorkOrderView` carries only `machineId` (`protocol.ts:4635`), so the second affected machine cannot be named |
| Repair receipt reconciles the frozen quote and keeps residual wear | **Remains** | The tool returns `publishedQuoteCents`, `chargedQuoteCents` and `conditionGainApplied` (`registry/machinery-repair.ts:470-484`) and the shared receipt shows settled lines with a ticket-adds-up check (`action-dialog.tsx:1082-1102`, `:1136-1202`; `game-ui.tsx:432-479`), but there is no side-by-side frozen quote vs invoice and no wear retained |
| A missing engine value reads "not published", never zero | **Remains** | Honest unavailable states exist (`equipment-desk.tsx:921`, `:954`, `:963`, `:1250-1260`, `:1382-1385`, `:1613-1615`, `:1660-1663`), but fuel contamination and fire history are not in `MachineView` at all, and a never-calibrated kind reads "No calibration stamps" rather than "no routine exists" |
| Plain language, no tool-name leak | **Remains** | The Equipment desk renders no tool names (they are only matched: `equipment-desk.tsx:405-800`); the tracked `get_elevator_slots` leak lives in another desk and is still allow-listed (`ux_playwright/support/probes.ts:70`). Not verified this pass |
| Guided machine care wizard | **Newly found** | New wizard at `equipment-desk.tsx:839-852` / `machine-care-wizard.tsx:14-166`: machine picker is flat over every machine (`:30`, `:104-129`; `machine-plan.ts:14-35`) and the operation list hides unavailable actions instead of disabling them with a reason (`machine-care-wizard.tsx:35-38`, `:137-156`) |
| Till form can pair a tractor and implement | **Newly found** | The engine accepts `requiredAttachmentId` / `attachmentKind` (`scheduler.ts:349-352`) and refuses a till without a tractor implement (`registry-work-order-activation.ts:1258-1287`), but the guided till action exposes only `machine_id`, `operator`, `depthCm`, `passes` (`action-catalog.ts:177`) |
| Published MachineView fields are surfaced | **Newly found** | `partsStatus`, `workshopJobId` and `fullConditionValueCents` (`protocol.ts:3466-3484`) are never read under `src/_astro/src`; a machine in the shop shows neither its job nor its parts status |

## What the prompt asks for

- Six machines (three tractors, three tillage tools) each showing condition, engine hours, odometer, service clock, calibration ordinal, fuel against reserve and current work-order binding.
- The limit named where it decides a job: 75 / 150 / 300 hp, 70 / 250 / 500 L tanks, 3.7 / 4.6 / 3 m widths and the 5 kph subsoiler speed.
- The first effect same day: a dry tank, overdue service, uncalibrated depth gauge or mismatched implement changes the machine card and the queued order.
- Wear, breakdown hazard, fuel uplift, compaction, residue loss, shallower rooting and repair debt compound under visible bounds.
- One grounded tractor pauses its implement order, the shared crew slot, the field window and every later operation.
- Engine hours, wear, calibration stamps, service debt, compaction, deep compaction and rooting depth survive the year boundary.
- The first warning names cause, severity, machine id, deadline and the fixing tool.
- Service, calibration, repair with parts and downtime, or replacement - priced, bounded, charged once, with residual damage kept.
- A worn, contaminated or out-of-service machine is discounted or refused at auction or as collateral; no relabel bypasses it.
- Fuel, parts, labour, repair, sale proceeds and machinery NAV settle exactly once.
- A power-match panel with required versus available hp, a tillage depth panel with residue / seedbed / compaction / fuel and a wet / frozen warning, a repair shop with quote lines and downtime, a fuel board with reserve and stranded orders, an alert row per machine and an auction preview with quote, deductions, lien check and dependent orders.
- Manual machine and implement pickers, never free-text ids.
- Accessibility: keyboard path, icon-plus-text status, units, tabular figures, reduced motion, plain tooltips, 360 px, 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fleet truth per machine | partial | partial | partial | `MachineView` `protocol.ts:3449-3504`; `MachineRow` `equipment-desk.tsx:247-290`; card badges `:1357-1388`; odometer only via the generic field list `:1396` |
| Fuel against reserve | yes | partial | no | Fuel card `equipment-desk.tsx:854-1075`: reserve badges `:1001-1005`, stranded orders with Refuel `:1011-1065`; refuel action `action-catalog.ts:1542-1546` |
| Service clock | partial | partial | no | `serviceMarker` `machine-dossier.ts:1365-1401`; section `equipment-desk.tsx:1610-1654`; service queue `:2925-2984`; `serviceDue` unread `protocol.ts:3465` |
| Calibration ordinal and consequence | partial | partial | no | `calibrationBoard` `machine-dossier.ts:783-857`; rows + Calibrate `equipment-desk.tsx:1656-1748`; view `protocol.ts:3503-3515` |
| Name the limit (hp, tank, width, speed) | partial | partial | no | hp / needs hp / width `equipment-desk.tsx:1357-1388`; dealer row `shop-dialog.tsx:149-156`; catalog `equipment.json:5-84`, `:304-383`; `workingSpeedKph` never read |
| Attachment stamp and waiting orders | partial | partial | partial | `implementId` read `equipment-desk.tsx:594-604`; resume plan `:1750-1783`; `resumePlan` `machine-dossier.ts:584-618` |
| Power match before dispatch | partial | no | no | Power check after selection `equipment-desk.tsx:1486-1525`; till form `action-catalog.ts:169-178`; engine check `registry-work-order-activation.ts:1462-1485` |
| Tillage depth panel | no | partial | no | Depth / passes are plain fields `action-catalog.ts:177`, schema-bound `scheduler.ts:353-366`; no residue / seedbed / fuel preview; post-hoc compaction `machine-dossier.ts:1295-1305` |
| Watch it compound | partial | partial | no | Condition gauge `equipment-desk.tsx:279-287`; field warnings `machine-dossier.ts:1295-1305`; no compaction history |
| See the spread | partial | partial | partial | Resume plan `equipment-desk.tsx:1750-1783`; booking calendar `:1854-1900`; fuel-paused orders `:1011-1065` |
| Find it next season | partial | partial | partial | Year boundary `finance-desk.tsx:1467-1572`; engine field view `observe-views.ts:3178-3183`; no dashboard read of deep compaction or rooting depth |
| Act on the first warning | partial | partial | partial | Alerts tab `journal-panel.tsx:739-796`; no machine-scoped rows or filter |
| Recover at real cost | partial | partial | partial | Repair quote `equipment-desk.tsx:761-777`; shop compare `:1902-1970`; resume `:1750-1783`; Night heal `engine/machinery-system.ts:2756` |
| Face the buyer | partial | partial | no | Auction check `equipment-desk.tsx:1990-2031`; `auctionImpact` `machine-dossier.ts:679-736`; resale `security-desk.tsx:332`; lien / quote inside `tools/registry/machinery.ts:1489-1524` |
| Reconcile once | partial | partial | partial | Settlement receipt `settlement-desk.tsx:412-413`, `:565-572`; dedupe line `journal-panel.tsx:354-356` |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No grouped fleet board and no mode: one alphabetical machine list (`equipment-desk.tsx:1284-1296`; `observation.ts:5501-5503`), badges only Down / Laid up / Repair (`equipment-desk.tsx:257-277`).
- No power gate in the order form and no implement field in the till action (`action-catalog.ts:177`), even though the engine accepts an attachment and enforces hp (`scheduler.ts:349-352`; `registry-work-order-activation.ts:1258-1287`, `:1462-1485`).
- No tillage depth panel: no implement- or tractor-specific depth / speed bound, no residue, seedbed, compaction or fuel preview, and the subsoiler's 5 kph is surfaced nowhere (`workingSpeedKph` has no reader).
- No residual-wear story: `RepairQuote` has four fields (`machine-dossier.ts:24-29`) and routine service wipes condition back to 100 (`engine/machinery-system.ts:2756`).
- No auction quote on the desk: the check lists dependents and capability peers only (`machine-dossier.ts:679-736`); contamination has no view field (`protocol.ts:3449-3504`, `:3411-3418`).
- No compaction / deep-compaction / rooting-depth card: the Year boundary panel is generic (`finance-desk.tsx:1467-1572`) and the two values are never named in the dashboard.
- No machine-scoped alert inbox: one global alerts tab (`journal-panel.tsx:739-796`).
- The service clock cannot read the engine's own cadence: `MachineView` publishes a `serviceDue` boolean (`protocol.ts:3465`) but not the 100 h / 500 km interval (`engine/machinery.ts:237`, `:657`), so `serviceMarker` falls back to "No service interval reported" (`equipment-desk.tsx:1634-1638`).
- Calibration has no ordinal and no entry point for a kind that was never stamped (`machine-dossier.ts:791-812`; `equipment-desk.tsx:1707-1734`).
- The dealer row hides the buying decision: required hp and working speed are on `DealerMachineView` (`protocol.ts:3375-3378`) but not rendered (`shop-dialog.tsx:149-156`).

## Proposed UX

- **Fleet board** at the top of the Equipment desk: two groups, Tractor (three tiles) and Tillage (three tiles). Each tile shows name, mode badge (bound / idle / grounded / lay-up), a fuel bar with a reserve tick, a service ring and a condition band. A grounded tile lists its blocked orders as chips underneath.
- **Machine card:** condition, engine hours, odometer with unit, last service and the 100 h / 500 km clock, `serviceDue`, calibration chips per applicable kind (including never-calibrated ones, with a Calibrate entry point), attachment stamp, parts status, workshop job and a "waiting on this machine" list.
- **Power-match panel** in hp, with tank litres, working width and one plain verdict ("The 75 hp tractor cannot pull the 12 ft chisel plow: it needs 150 hp"), and the failing dimension named. Surface the same check inside the till order form before Review, with an implement picker filtered to compatible mounts.
- **Tillage depth panel** on the field side: depth bounded by implement and tractor, speed bounded by implement (5 kph for the subsoiler), expected residue, seedbed, compaction and fuel, plus a saturated / frozen banner. Every projected value is labelled estimate; the deep-compaction part says it outlasts the season.
- **Repair card:** parts, labour, downtime, condition restored, condition kept, and the paused orders that will resume. The receipt keeps the frozen quote beside the settled invoice and the residual wear.
- **Auction preview:** quote, deductions by reason (condition, fuel contamination, missing service), lien check, dependent orders and capability peers.
- **Alert inbox:** one row per machine with cause, severity, deadline and the fixing tool.
- **Progressive disclosure:** the tile carries three numbers; the machine card one level; wear history, quote lines and dependent orders one more. Six tiles stay six tiles, never six open dossiers.

## Data and server needs

- `MachineView` now carries `tier`, `powerHp`, `requiredPowerHp`, `workingWidthM`, `engineHours`, `lastServiceEngineHours`, `serviceDue`, `resaleValueCents`, `fullConditionValueCents`, `partsStatus`, `workshopJobId`, `leadTimeDays`, `fuelTankL`, `fuelCapacityL`, `fuelPct`, `odometerKm`, `laidUp` and `calibration` (`protocol.ts:3449-3504`); the desk should surface these instead of regex-scraping records (`machine-dossier.ts:92-118`).
- Add the machine's fuel contamination and fire history to `MachineView` (engine state has them: `engine/machinery.ts:99`, `:112`) so the auction can discount or refuse a contaminated machine.
- Add the service interval / distance (or next-service hours) to `MachineView`, or keep a published `nextServiceDay`, so `serviceMarker` (`machine-dossier.ts:1365-1401`) does not depend on unrelated records.
- A tillage preview needs the field's residue, seedbed, compaction and moisture plus the implement's depth / speed response; if the engine cannot publish one, the panel must say "preview not available" rather than estimate in the UI.
- Compaction, deep compaction and rooting depth need a field or carryover projection that survives the year boundary (`observe-views.ts:3178-3183`); otherwise the card says "not published".
- `WorkOrderView.pausedReason`, `machineId` and `machineServiceDue` (`protocol.ts:4633-4671`) already support a machine-scoped blocked list; a configured attachment id would let a breakdown name both machines.
- The power gate belongs in the engine preview of `start_work_order`; the UI only shows the verdict.

## Accessibility

- Keyboard path: fleet board -> machine tile -> care tab -> action -> confirm; focus returns to the tile on close.
- Condition, contamination, lay-up and calibration are icon plus text, never colour alone; the fuel bar carries a numeric percent and the reserve in litres.
- Numbers carry units (hp, L, L/ha, km, h, $) and use tabular figures; estimates are dashed or labelled, settled values solid.
- Reduced motion freezes condition bars at their final value; a breakdown holds a steady badge instead of flashing.
- Ballast, drawbar, PTO, compaction and deep compaction get first-use plain-language tooltips via `glossary.ts`.
- At 360 px the fleet list is already one column and the two-column desk grid collapses below `lg` (`equipment-desk.tsx:1269`); the wide tables scroll inside their own containers (`:1794`, `:1925`, `:2932`). Not verified this pass.
- Machine tiles and the service, calibrate and repair buttons are at least 44 px. Machine tile buttons are compact (`text-xs`, `py-1.5`, `equipment-desk.tsx:264-270`), so 44 px is doubtful without measurement. Axe with the care wizard and auction preview open: not verified this pass.

## Player mental model and learnability

- **Prerequisites:** a tractor supplies power and fuel; an implement needs enough hp and a compatible mount; soil can be damaged in ways a season does not undo.
- **Likely misconception:** "a tractor works until it stops." The machine card must show wear, service and calibration as a slow budget spent even while the engine runs - today the Night service resets it to 100, which teaches the opposite.
- **First success:** attaching the chisel plow to the right tractor and seeing seedbed quality improve on a dry pass.
- **Teaching order:** fuel -> attach and hp -> depth and speed -> service -> calibration -> breakdown and repair -> compaction -> lay-up and auction.
- **Safe practice:** practice mode; every order is previewed; repair quotes are free to inspect; only an auction sale is irreversible.

## Usability risks

- **A tractor is believed capable because the order accepted it** - prevention: the power-match panel shows required versus available hp before dispatch; recovery: the paused order names the limit and offers a bigger machine.
- **The repair quote and the settled invoice disagree** - prevention: quote lines are frozen at confirmation and reconciled to the ledger after; recovery: the receipt opens from the journal with both numbers.
- **A machine is sold or laid up while an order still needs it** - prevention: the auction preview and lay-up dialog list dependent orders; recovery: cancel before confirm.
- **A field looks healed because the condition bar refilled** - prevention: the field card keeps a residue / compaction history tab and the machine card keeps wear history; recovery: the journal links to the chain.
- **A missing engine value reads as zero** - prevention: fuel, hours or quote fields show "not published" rather than 0; recovery: the machine card names the value that is missing.
- **Depth is pushed past what the subsoiler can pull** - prevention: the depth and speed bounds tighten with the implement and tractor hp, with the limit on the slider; recovery: the field card shows the compaction already caused.

## Emotional experience and pacing

- **Before:** ownership and a light worry - six machines, one window, and a fuel gauge that matters.
- **During:** focused satisfaction in matching the right tractor to the right implement and watching a clean pass.
- **After:** relief when a repair posts and the paused order resumes; sober acceptance when a field needs a season to recover.
- **Peak and ending:** the peak is the first resumed order after a breakdown; the ending is the year-boundary record showing what carried over. Remove shame without removing weight - the UI teaches, it does not scold.

## Juice and feedback moments

- **Tillage pass completes** (level 2): the field strip settles from rough to worked, residue and compaction readouts tick to their settled values; reduced motion: final strip and numbers; sound: a low engine pull, opt-in.
- **Breakdown** (level 2): the tractor tile holds a down badge and the blocked order slides under it; reduced motion: static badge; sound: one dull clunk, opt-in.
- **Repair settles** (level 3): the condition ring fills to the settled value, the invoice lines land one by one and the order chip flips to queued; reduced motion: final ring and ticket; sound: a warm mechanical click, opt-in.

## Open questions

- How much per-machine detail is fun before the fleet board becomes a spreadsheet?
- Should wear be shown as a percentage, a band name, or both, for students who do not think in percentages?
- Is a parts lead time a good teaching tool or just a frustrating wait in a 365-day run?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The power-match panel shows required versus available hp before any tillage order is dispatched.
- [ ] A breakdown names the blocked order, both affected machines and the recovery action, and posts downtime and parts once.
- [ ] Depth, speed and soil condition consequences are visible on the field card before the player commits.
- [ ] Repair keeps wear history and the auction quote reflects the same condition truth.
- [ ] Fuel, parts, labour, repair and sale proceeds reconcile once in the ledger.
- [ ] Machine and implement fields are pickers over the fleet, and an incompatible mount or hp is disabled with its reason.
- [ ] Depth (cm) and speed (kph) are bounded by the implement and tractor, default to the field's recommendation, and show expected residue, compaction and fuel before dispatch.
- [ ] The repair receipt reconciles to the frozen quote or shows the delta, and keeps the residual wear and condition after.
- [ ] The fleet board and care wizard fit 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] A missing engine value reads "not published", never zero.

## Core dependencies (out of scope)

- Wear, breakdown, fuel burn, calibration uplifts and soil effects are engine models; the UI displays them and never recomputes them.
- Machine capacity, repair quotes, auction reserves and NAV are engine/catalog truth.
- Compaction, deep compaction and rooting-depth persistence are engine state; the UI can only show what is projected.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
