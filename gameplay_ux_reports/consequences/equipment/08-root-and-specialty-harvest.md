# Root and specialty harvest - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/08-root-and-specialty-harvest.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk dossier shows power match, header and calibration, the Field desk shows agronomy hints, and storage guidance separates root, flower and grain advice, but there is no specialist tile, no lifting planner with bruise risk, no holding-window card with frost, no cooler card and no pre-sale florist demand.

## What the prompt asks for

- Specialist tiles for `potato_harvester_2row`, `beet_defoliator_lifter` and `flower_cutter` with condition, hours, service, depth setting, scope chip and lead-time note.
- Named limits: 150 hp at 2 ac/h for potatoes, 200 hp at 2.5 ac/h for beets, 55 hp at 2.5 ac/h for flowers, the `potato`, `sugar_beet`, `cut_flowers` and `sunflower_flowers` scopes, and the 35/42/7-day acquisition leads.
- A lifting planner with field stones, soil moisture, frost forecast, depth and speed, expected bruise risk and the holding window.
- A holding-window card with cellar temperature and condition, days in window, clamp status and frost exposure forecast.
- A flower cut planner with grade window, bunch size, expected harvest grade, cooler space and the florist demand cap.
- A cooler card with temperature, humidity, capacity, lots inside and a decay risk band.
- Actions: configure implement, harvest roots, defoliate and lift beets, cut flowers, cure roots, cool flowers, sort and cull, repair, sell to florist.
- Warnings for wrong scope, high stones, saturated soil, frost, closing holding window, full or warm cooler, demand cap, broken implement and long parts lead.
- Disclosures that bruising lowers grade through cure, that a flower cut outside the window cannot be regraded up, and that a 42-day lead can outlast the window.
- Accessibility: keyboard path, icon-plus-text states, cwt/bunches/%/°C/days/$, reduced motion and tooltips for bruise, tare, cure, holding window, cold chain and clamped roots.
- An AI cockpit job view with the harvest call, lot grade deltas and any refused scope or cooler with its code.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialist tile | partial | partial | partial | Generic `MachineRow` (`equipment-desk.tsx:233-274`); dossier with power match (`:809-848`), calibration (`:979-1039`), delivery window (`:901-931`) |
| Scope chip and lead-time note | partial | partial | partial | `configure_machine` validates `crop_scope` (`machinery-configure.ts:202-216`); lead days appear only as delivery dates (`equipment-desk.tsx:901-931`) |
| Lifting planner (stones, moisture, frost, depth, bruise) | partial | partial | no | Field agronomy hints (`field-desk.tsx:159-229`); machine field conditions (`equipment-desk.tsx:866-899`); no bruise or depth model |
| Holding-window card | partial | partial | partial | Lot passport `Held x/y d` (`lot-quality.ts:424-434`); root cure guidance (`:708-755`); no clamp status or frost forecast |
| Flower cut planner | no | no | no | Nothing; flower budget appears only on the Finance desk (`finance-desk.tsx:726-770`) |
| Cooler card | partial | partial | partial | Structure capacity and condition (`storage-desk.tsx:319-362`); lot holding temp and RH (`lot-quality.ts:411-420`); no cooler-specific panel |
| Harvest / defoliate / cut actions | partial | partial | partial | Generic harvest action (`action-catalog.ts:135-143`); tools exist for root store and flowers (`storage.ts:2793`, `:3099`, `:3201`) |
| Cure / sort / cull flow | no | partial | no | `store_root_crop`, `hold_produce` and `protect_clamp` are tools only (`storage.ts:2793-3100`) |
| Demand cap before sale | partial | partial | partial | Cap and settled bunches on Finance (`finance-desk.tsx:757-759`); tool refuses with `CAPACITY_EXCEEDED` (`diversification.ts:600-605`) |
| Warnings with ids and action | partial | partial | partial | Frost and wind in the dossier (`equipment-desk.tsx:881-897`); storage flags (`storage-desk.tsx:191-204`); no scope, demand or lead warnings |
| Bruise risk before lifting | no | no | no | No frontend field or model; the engine handles damage at harvest (`crop-completion-harvest.ts:1133-1215`) |
| Manual harvester/field/cooler pickers | n/a | partial | n/a | Generic prefill in `field-desk.tsx:34-43`; no specialty-specific choices |

## Gaps

- No specialist tile: the three machines are rows in one fleet list (`equipment-desk.tsx:233-274`); scope, depth setting and lead time are never summarised together.
- The scope check happens only when `configure_machine` is invoked (`machinery-configure.ts:202-216`); the planner never warns "this cutter is bound to a corn field" before dispatch.
- No lifting planner: the Field desk shows moisture, pests and trafficability (`field-desk.tsx:159-229`) but not stones, depth, speed, bruise risk or holding days.
- No bruise-risk readout anywhere: the engine applies root damage at harvest (`crop-completion-harvest.ts:1133-1215`) but the UI cannot show it before or after.
- The holding window appears only once a lot is in storage (`lot-quality.ts:424-434`); a just-lifted lot in a clamp has no card, no frost forecast and no clamp status.
- No flower cut planner: the grade window, bunch size, expected grade and cooler space have no screen; the demand cap is visible only later on the Finance desk (`finance-desk.tsx:757-759`).
- No cooler card: temperature and RH are generic lot rows (`lot-quality.ts:411-420`), capacity is a structure gauge (`storage-desk.tsx:340-344`), and the flower band is static guidance (`lot-quality.ts:802-811`), not a live verdict.
- Cure, cull and clamp protection are All-tools only (`storage.ts:2793-3100`); there is no guided "cure -> sort -> sell" flow.
- Long parts leads are not shown against the remaining window: the parts table and repair quote exist (`equipment-desk.tsx:1041-1143`), but no window countdown is joined to them.
- No year-boundary card for cull history or cooler state.
- The harvest action is one generic form with no preview of expected cwt or bunches, bruise risk, holding days or fuel.

## Proposed UX

- **Specialist tile** for each machine: name, scope chip ("Potato only"), condition, hours, service chip, depth setting, and a lead-time note ("35 days to acquire"). A damaged machine adds the repair lead against today's date.
- **Lifting planner**, four steps: Crop and field -> Conditions -> Machine -> Review.
  1. Crop and field with readiness, acres and stones.
  2. Conditions: soil moisture, frost forecast, holding window days, and a bruise-risk chip with the reason ("High: stones and wet soil").
  3. Machine: harvester, depth, speed, scope check and power match.
  4. Review: expected cwt or bunches, bruise risk, holding days, cellar or cooler space and fuel - estimates labelled.
- **Holding-window card** on the Storage desk for root lots: cellar temperature and condition, days in window, clamp status, frost forecast date and a one-line verdict with the loss if missed.
- **Flower cut planner:** grade window ribbon, bunch size, expected harvest grade, cooler space, and the florist demand cap with headroom before the cut.
- **Cooler card:** temperature, humidity, capacity used, lots inside, decay band and a "sell soon" list.
- **Cure and cull sheet:** lot picker, cure days, expected grade change, cull share and the posted cost, with a preview.
- **Refusal recovery:** a wrong scope keeps the field and implement selected and offers the compatible machine or field.

## Data and server needs

- Project machine `crop_scope`, required power and working width into the equipment view; `MachineView` (`protocol.ts:1018-1053`) carries attachment and header ids but no scope.
- Expose harvest preview details: expected quantity and unit (cwt, bunches), bruise risk, holding days, fuel and the scope verdict.
- Add clamp and cooler fields to the storage projection: clamp status, cooler capacity, lots inside and a decay band; `StorageStructureView` (`protocol.ts:819-836`) has capacity and condition only.
- Surface the flower demand cap and headroom in the saleable-lot or market projection, not only in `FlowerEnterpriseView` (`protocol.ts:1106-1130`).
- Join parts lead days to the crop window in the repair projection so the dialog can say "42 days for parts; window closes in 10".
- Add root-cure, flower-cool, sort/cull and florist actions to `action-catalog.ts`.

## Accessibility

- Keyboard path: specialist card -> planner -> field -> confirm -> lot card.
- Scope, frost, cooler and demand are icon plus text with numbers; the bruise-risk chip carries its reason in words.
- cwt, bunches, %, °C, days and $ with tabular figures and explicit units.
- Reduced motion: grade gauges settle instantly; a frost warning does not flash.
- Bruise, tare, cure, holding window, cold chain and clamped roots have plain-language tooltips.

## Player mental model and learnability

- **Prerequisites:** some crops are harvested by specialists; roots and flowers continue to change after harvest; buyers grade and cap what they take.
- **Likely misconception:** "harvest is the end of the risk." The lot card must show that cure, cellar and cooler are still active stages with their own losses.
- **First success:** a clean potato lot that survives the cellar, or a flower bunch that sells at full grade.
- **Teaching order:** scope and depth -> stones and bruise -> holding window and frost -> cure or cool -> demand cap -> long-lead repair.
- **Safe practice:** practice mode; lots can be sorted or sold before they rot; the holding-window card previews the loss.

## Usability risks

- **A student harvests with a generic machine** - prevention: the scope chip and refusal name the crop; recovery: configure the right implement.
- **The holding window is discovered after frost** - prevention: the holding card counts down from the first lift, with the frost forecast; recovery: sell or cure in time, or accept the loss.
- **Flower grade is believed fixed at cut** - prevention: the planner shows harvest grade and the cooler decay after; recovery: sell quickly or improve cooling.
- **A long parts lead is underestimated** - prevention: the repair dialog shows lead days against the remaining window; recovery: hire a contractor.

## Emotional experience and pacing

- **Before:** focus and a little tension - the window is narrow and the crop is fragile.
- **During:** careful work; the satisfaction of a clean lift and a well-timed cut.
- **After:** relief at a good grade, or the honest calculation of a frosted lot.
- **Peak and ending:** the peak is a full, high-grade cellar or a flower bunch sold at full price; the ending is the specialty margin for the year. Remove frustration: long leads should be forecast, not sprung.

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

## Core dependencies (out of scope)

- Bruise, cure, blight, frost, holding-window, flower decay and demand caps are engine models (`crop-completion-harvest.ts:980-1215`, `flower-quality.ts:55-240`); the UI displays them.
- Scope compatibility, sugar-beet grade bands, cooler gates and florist settlement are engine/catalog truth (`machinery-configure.ts:202-216`, `diversification.ts:600-605`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No specialist tile: the three machines are rows in one fleet list (`equipment-desk.tsx:233-274`); scope, depth setting and lead time are never summarised together.
  - The scope check happens only when `configure_machine` is invoked (`machinery-configure.ts:202-216`); the planner never warns "this cutter is bound to a corn field" before dispatch.
  - No lifting planner: the Field desk shows moisture, pests and trafficability (`field-desk.tsx:159-229`) but not stones, depth, speed, bruise risk or holding days.
  - No bruise-risk readout anywhere: the engine applies root damage at harvest (`crop-completion-harvest.ts:1133-1215`) but the UI cannot show it before or after.
  - The holding window appears only once a lot is in storage (`lot-quality.ts:424-434`); a just-lifted lot in a clamp has no card, no frost forecast and no clamp status.
  - No flower cut planner: the grade window, bunch size, expected grade and cooler space have no screen; the demand cap is visible only later on the Finance desk (`finance-desk.tsx:757-759`).
  - No cooler card: temperature and RH are generic lot rows (`lot-quality.ts:411-420`), capacity is a structure gauge (`storage-desk.tsx:340-344`), and the flower band is static guidance (`lot-quality.ts:802-811`), not a live verdict.
  - Cure, cull and clamp protection are All-tools only (`storage.ts:2793-3100`); there is no guided "cure -> sort -> sell" flow.
  - Long parts leads are not shown against the remaining window: the parts table and repair quote exist (`equipment-desk.tsx:1041-1143`), but no window countdown is joined to them.
  - No year-boundary card for cull history or cooler state.
  - The harvest action is one generic form with no preview of expected cwt or bunches, bruise risk, holding days or fuel.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
