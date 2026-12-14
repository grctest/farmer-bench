# Tractors and drawbar implements - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/01-tractors-and-drawbar-implements.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already inspects a machine, shows condition, hours, fuel, service and repair quotes, matches tractor power to an attached implement and prices workshop forms, but there is no fleet board with mode badges, no fuel board against reserve, no calibration consequence, no tillage depth planner and no per-order power gate before dispatch.

## What the prompt asks for

- Six machine tiles grouped Tractor / Tillage, each with a mode badge (bound, idle, grounded, lay-up), a fuel bar against reserve and a service ring.
- A machine card with condition, engine hours, odometer, last service, calibration ordinals, attachment stamp and the work orders waiting on it.
- A power-match panel: required hp against available hp, tank litres, working width and a plain verdict before a tillage order.
- A tillage depth panel: depth in cm with expected residue, seedbed quality, compaction and fuel, plus a wet/frozen warning.
- A repair shop with parts and labour lines, downtime, what is restored and what is not.
- A fuel board with tank level, reserve line, litres to full, price per litre and the orders stranded at zero.
- An alert inbox row per issue with machine id, cause, severity, deadline and enabling action.
- An auction preview with quote, deductions by reason, lien check and dependent orders.
- Wear history, deep compaction and rooting depth that survive the year boundary.
- A guided loop: notice -> choose refuel/service/calibrate/repair/attach/run -> confirm cost and downtime -> see the result -> review residue.
- Manual machine and implement pickers, not free-text ids; the AI cockpit shows calls, state deltas and rejected codes.
- Accessibility: keyboard path, icon-plus-text status, units and tabular figures, reduced motion, plain-language tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Inspect a machine | yes | yes | partial | `equipment-desk.tsx:302` `EquipmentDesk`; fleet list `:646-690`; selected asset `:694-756`; `machine-care-wizard.tsx:12` |
| Condition and hours | yes | yes | partial | `machine-dossier.ts:210-257` `machineDossier`; gauges `equipment-desk.tsx:728-734` and `:768-774`; hours entry `:510-517` |
| Fuel against reserve | partial | partial | no | `machineDossier.fuelPct` gauge `equipment-desk.tsx:775-787`; `MachineView` fuel fields `protocol.ts:1043-1046`; no reserve line or fuel board |
| Service clock | partial | partial | no | `serviceMarker` (`machine-dossier.ts:1274-1310`); section `equipment-desk.tsx:933-977`; service queue `:1568-1627` |
| Calibration ordinals | partial | partial | no | `calibrationBoard` (`machine-dossier.ts:730-767`); table `equipment-desk.tsx:979-1039`; no overdue state or consequence |
| Attachment stamp | partial | partial | no | `implementId` from `attachmentId`/`headerId` `equipment-desk.tsx:432-442`; shown inside power check only |
| Waiting work orders | yes | yes | partial | Booking board `equipment-desk.tsx:1145-1191`; `bookingBoard` (`machine-dossier.ts:327-360`); resume plan `:1041-1074` |
| Power match | partial | partial | no | `powerCheck` (`machine-dossier.ts:1057-1115`); section `equipment-desk.tsx:809-848`; only after selecting the machine |
| Tillage depth panel | no | partial | partial | `fieldConditions` warns moisture/frost/compaction (`machine-dossier.ts:1147-1245`), but there is no depth input or seedbed preview |
| Repair quote | partial | partial | no | `repairQuote` (`machine-dossier.ts:264-295`); entries `equipment-desk.tsx:554-570`; shop compare `:1193-1261` |
| Auction preview | partial | partial | no | `auctionImpact` (`machine-dossier.ts:639-696`); card `equipment-desk.tsx:1281-1322`; no deduction-by-reason or lien check |
| Alert row per machine | no | partial | partial | `journal-panel.tsx:346-362` prints message text only; `suggestions.ts:291-308` validates the enabling tool but adds no `actionId` |
| Year-boundary carry-over | partial | partial | partial | `machineDossier` lease/service/resale; `machinery.ts:769` `machineLaidUpForYear`; no compaction or rooting-depth card |
| Manual pickers | n/a | yes | n/a | `machine-care-wizard.tsx:28` `machineChoices` (`machine-plan.ts:13-34`); entity prefill `equipment-desk.tsx:120-133` |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No fleet board grouped Tractor / Tillage with mode badges: `MachineRow` (`equipment-desk.tsx:233-274`) shows only a Down badge, a repair-days badge and a condition gauge, although `MachineView` carries `laidUp` (`protocol.ts:1051`) and the booking board knows bound orders.
- No fuel board: the only fuel readout is a percent gauge inside the dossier (`equipment-desk.tsx:775-787`); there is no reserve line, litres-to-full, price per litre or stranded-order list, and no refuel entry in `action-catalog.ts`.
- Calibration is a stamp table (`equipment-desk.tsx:979-1039`) with days since calibration but no overdue verdict, no fuel or seedbed consequence and no calibrate action in the catalog.
- Power match is buried after selection and shows kW, not the 75/150/300 hp the prompt uses; `powerCheck` converts hp to kW (`machine-dossier.ts:997-999`, `:1057-1115`) and the gauge plots engine kW against required kW (`equipment-desk.tsx:837-843`).
- The tillage action has no machine input at all: `start_work_order` with `operation: 'till'` (`action-catalog.ts:54-62`) declares no `extraInputs`, so the power check cannot gate dispatch.
- No tillage depth panel: depth is not an input anywhere; compaction appears only as a post-hoc warning from field fields (`machine-dossier.ts:1204-1214`).
- Repair quote has no "what this does not restore": `RepairQuote` (`machine-dossier.ts:20-25`) carries parts, labour, total and days only; wear history is not a tab.
- Auction check names dependent orders and fields (`machine-dossier.ts:617-631`) but has no quote, deduction reasons or lien line.
- No machine-scoped alert rows or inbox filter; alerts are a flat journal list (`journal-panel.tsx:346-362`).
- No year-boundary card for compaction, deep compaction or rooting depth; only machine fields carry over.
- No mode badge or lay-up action in the catalog despite `machineLaidUpForYear` (`machinery.ts:769`).

## Proposed UX

- **Fleet board** at the top of the Equipment desk: two groups, Tractor (three tiles) and Tillage (three tiles). Each tile shows the machine name, mode badge (bound / idle / grounded / lay-up), a fuel bar with a reserve tick, a service ring and a condition band. A grounded tile puts its blocked orders underneath it as chips.
- **Machine card:** condition, engine hours, odometer, last service, calibration chips per kind, the attachment stamp and a "waiting on this machine" list. Weeks of history collapse into a "wear history" disclosure.
- **Power-match panel:** required hp, available hp, tank litres, working width and one plain verdict ("The 75 hp tractor can pull the 12 ft chisel plow at this depth"), with the failing dimension named when it cannot.
- **Tillage depth panel:** depth in cm with expected residue cover, seedbed quality, compaction delta and fuel, plus a wet/frozen banner fed by `fieldConditions`. Every projected value is labelled estimate.
- **Repair shop card:** parts, labour, downtime, condition restored, condition kept, and the dependent orders that will resume.
- **Fuel board:** tank level, reserve line, litres to full, price per litre and the orders that would be stranded at zero.
- **Auction preview:** quote, deductions by reason (condition, fuel contamination, missing service), lien check and dependent orders.
- **Primary flow:** notice an amber fuel chip or an overdue service ring -> open the tile -> choose refuel, service, calibrate, repair or re-attach -> confirm the quote, downtime and affected order -> see the machine and field cards update -> review the residual wear.
- **Manual:** the same data as a dense table with machine and implement pickers (`machine-care-wizard.tsx:28`); no wizard ceremony.
- **AI cockpit:** one line per machine call with the state delta (condition, fuel, soil) and any rejected call code.

## Data and server needs

- `MachineView` already carries condition, engine hours, last service hours, service due, resale, full-condition value, lease expiry, out-of-service, repair days, vendor, attachment, header, field binding, lead time, parts status, workshop job, fuel litres and capacity, fuel percent, winter diesel, grain tank, odometer, lay-up and calibration (`protocol.ts:1018-1052`); the desk should surface these fields rather than rediscovering them by regex (`machine-dossier.ts:79-125`).
- Calibration rows need an overdue predicate and the consequence it changes (fuel uplift, seed-rate error); `MachineCalibrationView` (`protocol.ts:1057-1060`) carries kind and day only.
- A tillage preview needs the field's residue, seedbed, compaction and moisture plus the implement's depth/speed response; if the engine cannot publish one, the panel must say "preview not available" rather than estimate in the UI.
- Power match needs the implement's required hp beside the tractor's engine hp on the action, not only inside the dossier.
- The fuel price and reserve policy are catalog/engine values; the UI displays them.
- Work-order bindings are already in `TurnContext.workOrders` (`protocol.ts:1207`); a machine-scoped alert list needs the alert's `data` ids (`observe.ts:1706-1707`).

## Accessibility

- Keyboard path: fleet board -> machine tile -> care tab -> action -> confirm; focus returns to the tile on close.
- Condition, contamination, lay-up and calibration are icon plus text, never colour alone; the fuel bar carries a numeric percent.
- Numbers carry units (hp, L, L/ha, km, h, $) and use tabular figures; estimates are dashed or labelled, settled values solid.
- Reduced motion freezes condition bars at their final value; a breakdown holds a steady badge instead of flashing.
- Ballast, drawbar, PTO, compaction and deep compaction get first-use plain-language tooltips.

## Player mental model and learnability

- **Prerequisites:** a tractor supplies power and fuel; an implement needs enough hp and a compatible mount; soil can be damaged in ways a season does not undo.
- **Likely misconception:** "a tractor works until it stops." The machine card must show wear, service and calibration as a slow budget spent even while the engine runs.
- **First success:** attaching the chisel plow to the right tractor and seeing seedbed quality improve on a dry pass.
- **Teaching order:** fuel -> attach and hp -> depth and speed -> service -> calibration -> breakdown and repair -> compaction -> lay-up and auction.
- **Safe practice:** practice mode; every order is previewed; repair quotes are free to inspect; only an auction sale is irreversible.

## Usability risks

- **A tractor is believed capable because the order accepted it** - prevention: the power-match panel shows required versus available hp before dispatch; recovery: the paused order names the limit and offers a bigger machine.
- **The repair quote and the settled invoice disagree** - prevention: quote lines are frozen at confirmation and reconciled to the ledger after; recovery: the receipt opens from the journal with both numbers.
- **A machine is sold or laid up while an order still needs it** - prevention: the auction preview and lay-up dialog list dependent orders; recovery: cancel before confirm.
- **A field looks healed because the condition bar refilled** - prevention: the field card keeps a residue/compaction history tab and the machine card keeps wear history; recovery: the journal links to the whole chain.

## Emotional experience and pacing

- **Before:** ownership and a light worry - six machines, one window and a fuel gauge that matters.
- **During:** focused satisfaction in matching the right tractor to the right implement and watching a clean pass.
- **After:** relief when a repair posts and the paused order resumes; sober acceptance when a field needs a season to recover.
- **Peak and ending:** the peak is the first resumed order after a breakdown; the ending is the year-boundary record of what carried over. Remove shame without removing weight - the UI teaches, it does not scold.

## Juice and feedback moments

- **Tillage pass completes** (level 2): the field strip settles from rough to worked and residue/compaction readouts tick to their settled values; reduced motion: final strip and numbers; sound: a low engine pull, opt-in.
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
- [ ] Depth, speed and soil-condition consequences are visible on the field card before the player commits.
- [ ] Repair keeps wear history and the auction quote reflects the same condition truth.
- [ ] Fuel, parts, labour, repair and sale proceeds reconcile once in the ledger.

## Core dependencies (out of scope)

- Wear, breakdown, fuel burn, calibration uplifts and soil effects are engine models (`machinery.ts:277-441`); the UI displays them and never recomputes them.
- Machine capacity, repair quotes, auction reserves and NAV are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No fleet board grouped Tractor / Tillage with mode badges: `MachineRow` (`equipment-desk.tsx:233-274`) shows only a Down badge, a repair-days badge and a condition gauge, although `MachineView` carries `laidUp` (`protocol.ts:1051`) and the booking board knows bound orders.
  - No fuel board: the only fuel readout is a percent gauge inside the dossier (`equipment-desk.tsx:775-787`); there is no reserve line, litres-to-full, price per litre or stranded-order list, and no refuel entry in `action-catalog.ts`.
  - Calibration is a stamp table (`equipment-desk.tsx:979-1039`) with days since calibration but no overdue verdict, no fuel or seedbed consequence and no calibrate action in the catalog.
  - Power match is buried after selection and shows kW, not the 75/150/300 hp the prompt uses; `powerCheck` converts hp to kW (`machine-dossier.ts:997-999`, `:1057-1115`) and the gauge plots engine kW against required kW (`equipment-desk.tsx:837-843`).
  - The tillage action has no machine input at all: `start_work_order` with `operation: 'till'` (`action-catalog.ts:54-62`) declares no `extraInputs`, so the power check cannot gate dispatch.
  - No tillage depth panel: depth is not an input anywhere; compaction appears only as a post-hoc warning from field fields (`machine-dossier.ts:1204-1214`).
  - Repair quote has no "what this does not restore": `RepairQuote` (`machine-dossier.ts:20-25`) carries parts, labour, total and days only; wear history is not a tab.
  - Auction check names dependent orders and fields (`machine-dossier.ts:617-631`) but has no quote, deduction reasons or lien line.
  - No machine-scoped alert rows or inbox filter; alerts are a flat journal list (`journal-panel.tsx:346-362`).
  - No year-boundary card for compaction, deep compaction or rooting depth; only machine fields carry over.
  - No mode badge or lay-up action in the catalog despite `machineLaidUpForYear` (`machinery.ts:769`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
