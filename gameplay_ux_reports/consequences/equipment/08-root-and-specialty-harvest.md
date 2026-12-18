# Root and specialty harvest - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/08-root-and-specialty-harvest.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partly supported - the flower side has grown into a real bench (grade mix, cull tray with prefilled actions, cooler readings, demand cap, per-lot sale gate, grade ladder) and the Crop desk now carries a stone/bruise planner and a harvest-readiness card, but there is still no specialty lifting planner (depth, expected cwt, holding window, frost), no root cure or sort card, and the server's new root-lot and clamp projections are not read by any dashboard component.

## Since the last report

Static review only this pass: the 2026-12-16 Playwright evidence was not re-run (the user asked for no tests, builds or type-checks), so **Fixed** below means the current code shows the capability, not that its e2e test is green.

- **Remains** - specialist tiles with depth and attachment settings: the machine dossier shows condition, hours, service, lease and resale (`equipment-desk.tsx:1429-1478`, `:1610-1644`) but no depth or attachment setting for a harvester.
- **Partly fixed** - scope chip and refusal with the crop named: `cropScope` now reaches the dealer view (`protocol.ts:3388`) and the shop prints "Crops: ..." (`shop-dialog.tsx:180-182`), but the Harvest a field form still renders only a plain machine picker (`action-catalog.ts:264-272`, machine detail at `:1772-1781`) and the configure scope check only runs for a header preview with a crop argument (`machinery-configure.ts:325-339`).
- **Partly fixed** - lifting planner with stones, moisture, frost, depth, bruise risk and holding window: the Crop desk now has a "Stone and weed pass planner" with a stone-load meter and bruise risk after pick (`crop-desk.tsx:2037-2050`, `field-pass-planner.tsx:87-104`, `field-ops-plan.ts:36-80`) and a Harvest readiness card with moisture bands (`crop-desk.tsx:2060-2152`). Still missing: depth, speed, expected cwt, holding-window countdown and a field frost forecast.
- **Partly fixed** - holding-window card for the cellar: the storage desk now has a holding-risk table with held/window days and "window exceeded" (`storage-desk.tsx:811-881`), and root capacity is converted to weight (`:394-416`). The server also projects `rootLots`, `clampAlerts` and `rootHoldingAlerts` (`protocol.ts:1607-1615`, `observation.ts:1101-1146`) - but no frontend file reads them, and there is no frost forecast or clamp-protection card.
- **Remains** - flower cut planner with a grade window: the florist bench shows vase life per lot (`florist-bench.tsx:243-260`, `:443-451`) but nothing at cutting time; `flower_cutter` exists only as a catalog row (`equipment.json:749-774`).
- **Remains** - cooler card: holding °C/RH and a wilting warning render (`florist-bench.tsx:377-442`) and the decay rate is honestly named as unpublished (`:438-441`), but no capacity in bunches.
- **Remains** - florist demand cap before the sale: cap and headroom print on the bench budget line (`florist-bench.tsx:191-194`; `FlowerEnterpriseView` at `protocol.ts:3580-3620`) but there is no cut planner to default bunch size from it.
- **Remains** - flower sale gate: `flowerSaleGate` still sits inside a per-lot disclosure (`florist-bench.tsx:300-309`, `flower-plan.ts:28`).
- **Partly fixed** - root cure guidance: lot guidance text exists (`lot-quality.ts:849-872`) and `manage_storage` now accepts `protect_clamp` and `hold_flowers` (`action-fields.ts:185-198`, `storage.ts:2391-2394`), but there is no cure card or days input on a lot.
- **Partly fixed** - sort and cull: the florist bench now has a cull tray with lot-prefilled actions and a disposal-cost line (`florist-bench.tsx:315-376`, `flower-cull-tray.ts:121-156`). The curated `cull` action is livestock-only (`action-catalog.ts:1217-1221`), so root lots still have no cull/sort form.
- **Remains** - long parts lead against the remaining window: repair quote and downtime are in the dossier (`equipment-desk.tsx:761-777`) and the delivery window covers ordered machines only (`:1578-1608`); the crop window is on another screen.
- **Remains** - deal block and receipt for lift, cure, cool and sale: the shared deal section and receipt exist (`action-dialog.tsx:694-730`, `:883-981`) with no specialty-specific lines.

Newly found this pass:

- **Newly found** - `rootLots`, `clampAlerts` and `rootHoldingAlerts` are projected into `StorageDeskView` (`protocol.ts:1607-1615`) and populated (`observation.ts:1101-1146`), yet grep finds no reader under `src/_astro/src`: the data is paid for and thrown away.
- **Newly found** - the Florist bench is mounted on the Processing tab of the Farm office (`processing-desk.tsx:821`, tab at `office-dialog.tsx:151-153`), not on the equipment or storage desk where a grower would look for a harvest-holding decision; the previous test failures against "Farm office > Florist bench" were navigation mismatch, not a missing bench.
- **Newly found** - the previous report treated `cull` as a generic lot action; it is `cull_livestock`, so the root side's only cull affordance was never real.

## What the prompt asks for

- Specialist tiles for `potato_harvester_2row`, `beet_defoliator_lifter` and `flower_cutter`: condition, hours, service, depth and attachment settings, lead times.
- The limits named: 150 hp at 2 ac/h, 200 hp at 2.5 ac/h, 55 hp at 2.5 ac/h, the `potato`, `sugar_beet`, `cut_flowers` and `sunflower_flowers` scopes, and the 35 / 42 / 7-day acquisition leads.
- First effects: a scope refusal, a bruise dockage on the lot, a defoliation-timing penalty, a flower grade drop from heat.
- Compounding: holding-window loss, frost exposure, cure and blight grade decline, flower decay, rot in the cellar, wear and downtime.
- The spread: a bruised lot into the cellar, a hot truck into the florist demand cap, a long-lead breakdown into a missed window and unsellable inventory.
- At the year boundary: lot grade, holding clocks, clamped roots, cooler state, cull history, repair debt.
- First warnings (cause, ids, deadline, action) and recovery at a real cost: re-cut, re-lift, cure, cool, sort and cull, repair with parts, hire.
- A buyer view: graded, capped and refused root lots and flower bunches; a damaged implement sells for less.
- A lifting planner (field, depth, speed), a holding-window card, a flower cut planner with the grade window, a cooler card and a florist demand card.
- Bounded depth, bunch size and acres with unit-labelled defaults; a deal block before Confirm and an in-dialog receipt with "Do another".
- Accessibility: keyboard path, icon-plus-text scope/frost/cooler/demand, cwt/bunches/%/°C/days, reduced motion, tooltips, 360 px fit and axe-clean lift dialog.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialist tiles with condition, hours, service and depth | partial | partial | no | Generic `MachineRow` condition and Down (`equipment-desk.tsx:247-290`); dossier hours, service, lease and resale (`:713-760`, `:1610-1644`); no depth |
| Scope chip and refusal with the crop named | partial | partial | partial | Catalog scopes (`equipment.json:749-774`, `:864-916`); shop "Crops:" line (`shop-dialog.tsx:180-182`); harvest form has no scope chip (`action-catalog.ts:264-272`) |
| Lifting planner: stones, moisture, frost, depth, bruise risk, holding window | partial | partial | no | Stone/bruise planner (`field-pass-planner.tsx:87-104`); harvest readiness (`crop-desk.tsx:2060-2152`); no depth, cwt, holding or field frost |
| Holding-window card for the cellar | partial | partial | no | Holding-risk table (`storage-desk.tsx:811-881`); clamp fact (`:264`, `:291`); projections unread (`protocol.ts:1607-1615`) |
| Flower cut planner with the grade window | partial | partial | no | Vase life and shelf by grade (`florist-bench.tsx:243-260`, `:443-451`); no cut-window planner |
| Cooler card with temperature, capacity and decay band | partial | partial | partial | Holding °C/RH, wilting (`florist-bench.tsx:377-437`); decay `NotPublished` (`:438-441`); no bunch capacity |
| Florist demand cap before the sale | yes | yes | partial | Cap and headroom (`florist-bench.tsx:191-194`); `FlowerEnterpriseView` (`protocol.ts:3580-3620`); glossary `demand-cap` (`glossary.ts:879-883`) |
| Flower sale gate | yes | yes | partial | `flowerSaleGate` (`flower-plan.ts:28`) in a per-lot disclosure (`florist-bench.tsx:300-309`) |
| Root cure guidance | partial | partial | no | Root guidance text (`lot-quality.ts:849-872`); `protect_clamp`/`hold_flowers` only via the generic storage form (`action-fields.ts:185-198`) |
| Sort and cull | partial | partial | no | Flower cull tray (`florist-bench.tsx:315-376`); `cull` is livestock-only (`action-catalog.ts:1217-1221`) |
| Long parts lead against the window | partial | partial | no | Repair quote and downtime (`equipment-desk.tsx:761-777`); window days elsewhere |
| Deal block and receipt for lift, cure, cool, sale | partial | partial | partial | Shared deal (`action-dialog.tsx:694-730`) and receipt (`:883-981`); no specialty lines |

## Gaps

- The lift itself has no planner: no depth in cm, no speed, no expected cwt or bunches, no bruise-risk band before the pass, no fuel or round cost. The stone planner explains a pick, not a lift.
- The holding window is a table row and a clamp fact, not a card: no days-in-window countdown from the first lift, no clamp status, no frost exposure against the days left, even though the data now exists server-side (`observation.ts:1101-1146`).
- The harvest machine picker cannot refuse a wrong-scope machine with the crop named; scope is only visible in the Shop (`shop-dialog.tsx:180-182`).
- Long acquisition leads (35 / 42 / 7 days, `equipment.json:872`, `:914`, `:772`) are never compared with the remaining crop window.
- The flower cut decision has no grade-window band and no bunch-size input; the bench only grades what already exists.
- The cooler has no capacity in bunches, so "full" is learned from a refusal.
- Flower demand is visible on the bench but not at the cut; root demand caps are not shown at all.
- No frost forecast reaches the field or the cellar card, only the nursery frost gate (`nursery-card.tsx:193-214`).
- The root year-boundary story (lot grade, holding clocks, clamped roots, cull history, repair debt) has no panel.

## Proposed UX

- **Specialist card** on the Equipment desk per machine: condition, hours, service chip, scope chip ("potato - in scope"), depth setting, lead-time note and the next window deadline.
- **Lifting planner** from the field or the card, three steps: Field -> Machine and depth -> Review.
  1. Field chips: crop, stones (reusing the stone survey), soil moisture, frost forecast, acres.
  2. Machine picker that disables an out-of-scope machine with the crop named, depth bounded in cm with the crop default, speed bounded.
  3. Review: acres, expected cwt or bunches, bruise-risk word band, holding days available, fuel, round cost and cash before -> after, each estimate labelled.
- **Holding-window card** for root lots, fed by `rootLots` / `clampAlerts` / `rootHoldingAlerts`: cellar temperature and condition, days in window, clamp status, frost date against days left, one action ("Protect the clamp" or "Sell now").
- **Flower cut planner**: grade-window band, bunch size bounded with a default, expected harvest grade, cooler space in bunches, demand cap with headroom before Confirm.
- **Cooler card**: keep the bench readings, add capacity in bunches and a disabled "Hold" action with the reason in text when full.
- **Lot receipt** after lift, cure, cool and sale: settled grade, quantity, cellar/cooler delta, demand update and price, with "Do another".
- **Primary flow**: notice the window card -> open the lifting planner -> pick field and depth -> see the deal -> Confirm -> read the receipt -> sort or cure -> sell before frost.
- **Progressive delivery**: one chip row on the specialist card; one step at a time in the planner; cure and cull as one-field dialogs on the lot card.

## Data and server needs

- Project the harvester's `crop_scope` and required power into the Harvest machine choice (catalog rows exist at `equipment.json:749-774`, `:864-916`; `DealerMachineView.cropScope` already exists at `protocol.ts:3388`).
- Feed the new root projections into the storage desk UI (`protocol.ts:1607-1615`, `observation.ts:1101-1146`) instead of adding another endpoint.
- Publish a bruise-risk estimate for a lift (stones, soil, depth) or mark it "not published"; the stone risk fields already exist in the field observation (`field-ops-plan.ts:36-80`).
- Publish a frost forecast for fields, or reuse the nursery's `frostWarnings` / `frostBasis` shape (`protocol.ts:2398-2416`) and label it as a forecast.
- Surface cooler capacity in bunches and per-grade settled prices; the bench names both as unpublished (`florist-bench.tsx:438-441`, `:489-494`).
- Carry a lift/cure/cool/sale receipt identity so settled lines post once; the shared receipt shows cents fields only (`action-dialog.tsx:905-933`).

## Accessibility

- Keyboard path: specialist card -> planner -> field -> depth -> confirm -> lot card; Escape returns to the card.
- Scope, frost, cooler and demand are icon plus text with numbers ("sugar beet - in scope", "frost in 8 days").
- cwt, bunches, %, °C, days and money with tabular figures; depth in cm with a unit label.
- Reduced motion: grade gauges settle instantly; a frost warning does not flash (`juice.ts:14-22`).
- Tooltips for bruise, tare, cure, holding window, cold chain, clamp and demand cap (`glossary.ts:575`, `:860-883`).
- The lifting planner and holding-window card fit 360 px with no horizontal overflow; depth steppers and Confirm are 44 px targets.
- Scope, frost and demand are named in words in the accessible name, never by a coloured chip alone.

## Player mental model and learnability

- **Prerequisites:** some crops are harvested by specialists; roots and flowers keep changing after harvest; buyers grade and cap what they take.
- **Likely misconception:** "harvest is the end of the risk." The lot card must show cure, cellar and cooler as still-active stages with their own losses.
- **First success:** a clean potato lot that survives the cellar, or a flower bunch that sells at full grade.
- **Teaching order:** scope and depth -> stones and bruise -> holding window and frost -> cure or cool -> demand cap -> long-lead repair.
- **Safe practice:** practice mode; lots can be sorted or sold before they rot; the holding-window card previews the loss.

## Usability risks

- **A student harvests with a generic machine** - prevention: the scope chip and refusal name the crop; recovery: configure the right implement.
- **The holding window is discovered after frost** - prevention: the card counts down from the first lift with the frost forecast; recovery: sell or cure in time, or accept the loss.
- **Flower grade is believed fixed at cut** - prevention: the planner shows harvest grade and the cooler decay after; recovery: sell quickly or improve cooling.
- **A long parts lead is underestimated** - prevention: the repair dialog shows lead days against the remaining window; recovery: hire a contractor.
- **The cooler picker lists a full or warm cooler as selectable** - prevention: a full cooler is disabled with "full - 0 bunches free" in text and a warm one shows its temperature against decay risk; recovery: the refusal keeps the lot selected and offers sell-now or make-space.
- **Holding-window days are read as guaranteed** - prevention: the window is labelled with the frost forecast beside it and the days are an estimate, not a promise; recovery: the lot card shows the settled loss when frost hits.
- **A clamp row shows "protected" without saying who paid for it** - prevention: the clamp card shows the protection charge and its settlement day; recovery: the receipt names the protect_clamp posting.

## Emotional experience and pacing

- **Before:** focus and a little tension - the window is narrow and the crop is fragile.
- **During:** careful work; the satisfaction of a clean lift and a well-timed cut.
- **After:** relief at a good grade, or the honest calculation of a frosted lot.
- **Peak and ending:** the peak is a full, high-grade cellar or a sold flower bunch at full price; the ending is the specialty margin for the year. Remove frustration: long leads should be forecast, not sprung.

## Juice and feedback moments

- **Harvest completes** (level 2): the lot card lands with grade and quantity counting to settled values; reduced motion: final card; sound: a soft digger rattle, opt-in.
- **Flower bunch sold** (level 3): the bunch card moves to the florist with the grade and price; reduced motion: final sale chip; sound: a light bell, opt-in.
- **Frost warning** (level 3): the holding card turns amber with the forecast date and the affected lots; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should bruise risk be visible before lifting or learned from the lot?
- How much of the florist demand should be shown before the sale?
- Is the 42-day beet lead too punishing for a student, or exactly the point?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A wrong scope is refused before dispatch with the crop named.
- [ ] Bruise risk, holding window and frost are visible before lifting.
- [ ] The cooler's temperature and capacity reach flower decay and buyer grade.
- [ ] Florist demand caps are shown before the sale, not after.
- [ ] Long parts leads are shown against the remaining window.
- [ ] Lots, culls, repairs and sales reconcile once in the ledger.
- [ ] No raw lot id, scope code or JSON appears on a player surface; the crop is named in words and any id sits in a disclosure.
- [ ] Depth, bunch size and acres are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The lift dialog shows the deal (expected cwt or bunches, bruise risk, holding days, fuel, cash before -> after) before Confirm and ends in a receipt with "Do another".
- [ ] The lift dialog is 360 px overflow-free and axe serious/critical clean, and scope, frost and demand read without colour.
- [ ] The root-lot projections (`rootLots`, `clampAlerts`, `rootHoldingAlerts`) appear on a player surface, not only on the wire.

## Core dependencies (out of scope)

- Bruise, cure, blight, frost, holding-window, flower decay and demand caps are engine models; the UI displays them.
- Scope compatibility, sugar-beet grade bands, cooler gates and florist settlement are engine/catalog truth (`equipment.json:749-916`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
