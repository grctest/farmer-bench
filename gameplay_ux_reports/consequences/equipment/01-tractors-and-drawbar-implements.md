# Tractors and drawbar implements - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/01-tractors-and-drawbar-implements.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already has a fleet list, a real fuel board with reserve and stranded orders, calibration rows with due dates, consequences and a Calibrate button, a power check, a service marker, a repair quote with order resume and an auction dependency check, but there is no Tractor/Tillage grouped board with mode badges, no hp power gate on the till order, no depth/seedbed planner and no compaction or rooting-depth carry-over card.

## What the prompt asks for

- Six machines (three tractors, three tillage tools) each showing condition, engine hours, odometer, service clock, calibration ordinal, fuel against reserve and current work-order binding.
- The limit named where it decides a job: 75/150/300 hp, 70/250/500 L tanks, 3.7/4.6/3 m widths and the 5 kph subsoiler speed.
- The first effect same day: dry tank, overdue service, uncalibrated depth gauge or mismatched implement changes the machine card and the queued order.
- Wear, breakdown hazard, fuel uplift, compaction, residue loss, shallower rooting and repair debt compound under visible bounds.
- One grounded tractor pauses its implement order, the shared crew slot, the field window and every later operation.
- Engine hours, wear, calibration stamps, service debt, compaction, deep compaction and rooting depth survive the year boundary.
- The first warning names cause, severity, machine id, deadline and the fixing tool.
- Service, calibration, repair with parts and downtime, or replacement - priced, bounded, charged once, with residual damage kept.
- A worn, contaminated or out-of-service machine is discounted or refused at auction or as collateral; no relabel bypasses it.
- Fuel, parts, labour, repair, sale proceeds and machinery NAV settle exactly once.
- A power-match panel with required versus available hp and a plain verdict before dispatch.
- A tillage depth panel with depth in cm, expected residue, seedbed, compaction and fuel, and a wet/frozen warning.
- A repair shop with quote lines, downtime, what is restored and what is not.
- A fuel board with tank level, reserve line, litres to full, price per litre and orders stranded at zero.
- An alert row per machine and an auction preview with quote, deductions by reason, lien check and dependent orders.
- Manual machine and implement pickers, never free-text ids.
- Accessibility: keyboard path, icon-plus-text status, units, tabular figures, reduced motion, plain tooltips, 360 px, 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fleet truth per machine | partial | partial | partial | `MachineView` `protocol.ts:2941-2996`; `MachineRow` `equipment-desk.tsx:239-282`; dossier `:1242-1297`; bookings `:1669-1715`; odometer not displayed |
| Fuel against reserve | yes | partial | no | Fuel card `equipment-desk.tsx:814-1035`: reserve badges `:961-965`, stranded orders `:971-1025`; refuel action `action-catalog.ts:1520-1526` |
| Service clock | partial | partial | no | `serviceMarker` `machine-dossier.ts:1380-1416`; section `equipment-desk.tsx:1423-1467`; service queue `:2756-2815` |
| Calibration ordinal and consequence | partial | partial | no | `calibrationBoard` `machine-dossier.ts:795-873`; table with overdue, due-in and consequence `equipment-desk.tsx:1469-1563` |
| Name the limit (hp, tank, width, speed) | partial | partial | no | hp/width badges `equipment-desk.tsx:1171-1199`; power check in kW `:1299-1338`; catalog `equipment.json:5-83`, `:304-388`; subsoiler 5 kph never shown |
| Attachment stamp and waiting orders | partial | partial | partial | `attachmentId`/`headerId` read `equipment-desk.tsx:554-559`; resume plan `:1565-1598`; `resumePlan` `machine-dossier.ts:599-630` |
| Power match before dispatch | partial | no | no | Power check only after selection `equipment-desk.tsx:1299-1338`; till form carries a machine `action-catalog.ts:164-174`; the engine enforces hp `machinery.ts:960-969` |
| Tillage depth panel | no | partial | no | Depth is a plain field `action-catalog.ts:173`, engine-bound 0.1-20 cm `scheduler.ts:351-366`; no residue/seedbed preview; post-hoc compaction warning `machine-dossier.ts:1310-1320` |
| Watch it compound | partial | partial | no | Condition gauge `equipment-desk.tsx:271-279`; field compaction warning `machine-dossier.ts:1310-1320`; no compaction history |
| See the spread | partial | partial | partial | Resume plan `:1565-1598`; booking calendar `:1677-1680`; fuel-paused orders `:971-1025` |
| Find it next season | partial | partial | partial | Year-boundary panel `finance-desk.tsx:1332-1437`; no compaction or rooting-depth card |
| Act on the first warning | partial | partial | partial | Alerts tab `journal-panel.tsx:487-542`; no machine-scoped alert rows |
| Recover at real cost | partial | partial | partial | Repair quote `equipment-desk.tsx:721-737`; shop compare `:1717-1785`; resume `:1565-1598`; no residual-wear line |
| Face the buyer | partial | partial | no | Auction check `equipment-desk.tsx:1805-1846`; `auctionImpact` `machine-dossier.ts:691-748`; resale only in `security-desk.tsx:331` |
| Reconcile once | partial | partial | partial | Settlement receipt `settlement-desk.tsx:542-601`; dedupe line `journal-panel.tsx:204-208` |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No grouped fleet board: `MachineRow` (`equipment-desk.tsx:239-282`) lists every machine flat with Down, Laid up and Repair badges; it does not group Tractor versus Tillage or show bound/idle/grounded/lay-up as a mode, although `MachineView.laidUp` exists (`protocol.ts:2986`).
- `MachineView.odometerKm` (`protocol.ts:2985`) is never displayed; the hint filter does not include odometer (`equipment-desk.tsx:57-58`).
- Power match is buried after selection and speaks kW, not hp: `powerCheck` converts hp to kW (`machine-dossier.ts:1041-1050`, `:1163-1221`) and the gauge plots engine kW against required kW (`equipment-desk.tsx:1327-1333`). The till order form has no power check at all.
- No tillage depth panel: depth and passes are form numbers (`action-catalog.ts:173`); nothing previews residue, seedbed, compaction or fuel, and the subsoiler's 5 kph limit is not surfaced anywhere in the UI.
- No clearance of "what a repair does not restore": `RepairQuote` carries parts, labour, total and days only (`machine-dossier.ts:22-27`); wear history is not a tab.
- Auction check lists dependent work but no quote, deduction reasons or lien line (`machine-dossier.ts:691-748`).
- No year-boundary card for compaction, deep compaction or rooting depth; the carryover panel is finance-shaped (`finance-desk.tsx:1332-1437`).
- No machine-scoped alert row or filter; alerts are a flat journal list (`journal-panel.tsx:487-542`).
- No mode badge or lay-up action in the guided catalog, although winter lay-up is summarized on the desk (`equipment-desk.tsx:1037-1079`).

## Proposed UX

- **Fleet board** at the top of the Equipment desk: two groups, Tractor (three tiles) and Tillage (three tiles). Each tile shows name, mode badge (bound / idle / grounded / lay-up), a fuel bar with a reserve tick, a service ring and a condition band. A grounded tile lists its blocked orders as chips underneath.
- **Machine card:** condition, engine hours, odometer, last service, calibration chips per kind, attachment stamp and a "waiting on this machine" list. Wear history collapses into one disclosure.
- **Power-match panel** in hp, with tank litres, working width and one plain verdict ("The 75 hp tractor cannot pull the 12 ft chisel plow at this depth"), and the failing dimension named. Surface the same check inside the till order form before Review, not only after selecting a machine.
- **Tillage depth panel** on the field side: depth bounded by implement and tractor, speed bounded by implement (5 kph for the subsoiler), expected residue, seedbed, compaction and fuel, plus a saturated/frozen banner. Every projected value is labelled estimate; the deep-compaction part says it outlasts the season.
- **Repair card:** parts, labour, downtime, condition restored, condition kept, and the paused orders that will resume.
- **Auction preview:** quote, deductions by reason (condition, fuel contamination, missing service), lien check and dependent orders.
- **Primary flow:** notice an amber fuel chip or an overdue service ring -> open the tile -> choose refuel, service, calibrate, repair or re-attach -> confirm the quote, downtime and affected order -> see the machine and field cards update -> review the residual wear.
- **Progressive disclosure:** the tile carries three numbers; the machine card one level; wear history, quote lines and dependent orders one more. Six tiles stay six tiles, never six open dossiers.
- **Manual:** the same data as a dense table with machine and implement pickers from `machineChoices` (`machine-plan.ts:13-34`). **AI cockpit:** one line per machine call with the state delta and any rejected code.

## Data and server needs

- `MachineView` already carries `powerHp`, `requiredPowerHp`, `workingWidthM`, `odometerKm`, `laidUp`, `calibration`, `fuelTankL`, `fuelCapacityL`, `fuelPct`, `resaleValueCents`, `fullConditionValueCents`, `partsStatus`, `workshopJobId` and `leadTimeDays` (`protocol.ts:2941-2996`); the desk should surface these instead of regex-scraping records (`machine-dossier.ts:90-125`).
- A tillage preview needs the field's residue, seedbed, compaction and moisture plus the implement's depth/speed response; if the engine cannot publish one, the panel must say "preview not available" rather than estimate in the UI.
- Compaction, deep compaction and rooting depth need a field or carryover projection to survive the year boundary; otherwise the card says "not published".
- `WorkOrderView.pausedReason` and `machineId` (`protocol.ts:4072-4121`) already support a machine-scoped blocked-order list.
- Fuel price, reserve policy and bulk tiers are catalog/engine values (`fuel-pricing.ts` via `equipment-desk.tsx:412-457`); the UI displays them.
- The power gate belongs in the engine preview of `start_work_order`; the UI only shows the verdict.

## Accessibility

- Keyboard path: fleet board -> machine tile -> care tab -> action -> confirm; focus returns to the tile on close.
- Condition, contamination, lay-up and calibration are icon plus text, never colour alone; the fuel bar carries a numeric percent and the reserve in litres.
- Numbers carry units (hp, L, L/ha, km, h, $) and use tabular figures; estimates are dashed or labelled, settled values solid.
- Reduced motion freezes condition bars at their final value; a breakdown holds a steady badge instead of flashing.
- Ballast, drawbar, PTO, compaction and deep compaction get first-use plain-language tooltips via `glossary.ts`.
- At 360 px the six-tile board becomes one column and the power panel stacks required above available hp; no horizontal scroll.
- Machine tiles and the service, calibrate and repair buttons are at least 44 px; axe should report no serious or critical violations with the care wizard and auction preview open.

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
- **A field looks healed because the condition bar refilled** - prevention: the field card keeps a residue/compaction history tab and the machine card keeps wear history; recovery: the journal links to the chain.
- **A missing engine value reads as zero** - prevention: fuel, hours or quote fields show "not published" rather than 0; recovery: the machine card names the value that is missing.
- **Depth is pushed past what the subsoiler can pull** - prevention: the depth and speed bounds tighten with the implement and tractor hp, with the limit on the slider; recovery: the field card shows the compaction already caused.

## Emotional experience and pacing

- **Before:** ownership and a light worry - six machines, one window, and a fuel gauge that matters.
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
- [ ] Machine and implement fields are pickers over the fleet, and an incompatible mount or hp is disabled with its reason.
- [ ] Depth (cm) and speed (kph) are bounded by the implement and tractor, default to the field's recommendation, and show expected residue, compaction and fuel before dispatch.
- [ ] The repair receipt reconciles to the frozen quote or shows the delta, and keeps the residual wear and condition after.
- [ ] The fleet board and care wizard fit 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] A missing engine value reads "not published", never zero.

## Core dependencies (out of scope)

- Wear, breakdown, fuel burn, calibration uplifts and soil effects are engine models (`machinery.ts:309-406`); the UI displays them and never recomputes them.
- Machine capacity, repair quotes, auction reserves and NAV are engine/catalog truth.
- Compaction, deep compaction and rooting-depth persistence are engine state; the UI can only show what is projected.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
