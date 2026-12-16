# Root and specialty harvest - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/08-root-and-specialty-harvest.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the florist bench is an unusually complete flower card (grade mix, vase life, cooler readings, demand cap, sale gate, price ladder) and root lots carry clamp and prep facts, but there is no lifting planner with a scope verdict, bruise risk, holding-window or frost card, and no receipt, cull or sort flow on the root side.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/08-root-and-specialty-harvest.e2e.ts` · 8 expected · 5 unexpected · 0 flaky · 214 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| A wrong scope is refused before dispatch with the crop named | gap holds | gap: the harvest form has a plain machine picker with no scope chip, so a wrong machine is discovered only from the engine refusal, which does not name the crop in the UI (report; gate 1 proves the engine refuses with IMPLEMENT_INCOMPATIBLE and names the crop plus configure_machine) [assertion: Error: expect(locator).toBeVisible() failed] |
| Bruise risk, holding window and frost are visible before lifting | gap holds | gap: no lifting planner exists - the field card shows water and microclimate, but no bruise risk, holding-window countdown or frost forecast before a lift (report; gate 1 proves stone dockage and frost exposure are live engine-side, but F8: the holding alert fires only after the window is exceeded) [assertion: Error: expect(locator).toBeVisible() failed] |
| The cooler's temperature and capacity reach flower decay and buyer grade | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Florist bench' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--52c3c-ower-decay-and-buyer-grade-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--52c3c-ower-decay-and-buyer-grade-/error-context.md) |
| Florist demand caps are shown before the sale, not after | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Florist bench' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--891db--before-the-sale-not-after-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--891db--before-the-sale-not-after-/error-context.md) |
| Long parts leads are shown against the remaining window | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Florist bench' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--9e460-ainst-the-remaining-window-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--9e460-ainst-the-remaining-window-/error-context.md) |
| Lots, culls, repairs and sales reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--b9534-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--b9534-concile-once-in-the-ledger-/error-context.md) |
| No raw lot id, scope code or JSON appears on a player surface; the crop is named in… | gap holds | gap: inventory rows lead with a raw mono lot id and no disclosure separates the id from the crop name [assertion: Error: expect(locator).toBeVisible() failed] |
| Depth, bunch size and acres are bounded, unit-labelled and defaulted; an unpublished… | gap holds | gap: no depth, bunch-size or acres control exists for a specialty lift, so nothing is bounded, labelled or defaulted (report; gate 3 bounds the cure/storability curves 0.45-0.95 and the cumulative storage loss at 0.95) [assertion: Error: expect(locator).toBeVisible() failed] |
| The lift dialog shows the deal (expected cwt or bunches, bruise risk, holding days,… | gap holds | gap: there is no lift dialog with expected cwt or bunches, bruise risk, holding days, fuel or cash before -> after, and no in-dialog receipt (report; F1: store_root_crop accepts a caller-declared protected clamp for free) [assertion: Error: expect(locator).toBeVisible() failed] |
| The lift dialog is 360 px overflow-free and axe serious/critical clean, and scope,… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Florist bench' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--1468f-demand-read-without-colour-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-08--1468f-demand-read-without-colour-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The cooler's temperature and capacity reach flower decay and buyer grade` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Florist bench' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `Florist demand caps are shown before the sale, not after` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Florist bench' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `Long parts leads are shown against the remaining window` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Florist bench' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `Lots, culls, repairs and sales reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.
- **New truth** - `The lift dialog is 360 px overflow-free and axe serious/critical clean, and scope,…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Florist bench' }) · Expected: visible · Timeout: 20000ms.



### Notes

- The `Florist bench` region does not exist on the office dialog (four tests fail on it, including the lift dialog axe test).
- `getByText('Year boundary')` is a strict-mode violation: 2 elements match - the `Year boundary` heading and the `No carryover is reported yet; it appears after the first crop-year boundary.` paragraph.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Specialist tiles for `potato_harvester_2row`, `beet_defoliator_lifter` and `flower_cutter`: condition, hours, service, depth and attachment settings, lead times.
- The limits named: 150 hp at 2 ac/h, 200 hp at 2.5 ac/h, 55 hp at 2.5 ac/h, the `potato`, `sugar_beet`, `cut_flowers` and `sunflower_flowers` scopes, and the 35 / 42 / 7-day acquisition leads.
- First effects: a scope refusal, a bruise dockage, a defoliation-timing penalty, a flower grade drop from heat.
- Compounding: holding-window loss, frost exposure, cure and blight grade decline, flower decay, cellar rot, wear and downtime.
- The spread: a bruised lot in the cellar, a hot truck against the florist demand cap, a long-lead breakdown into a missed window and unsellable inventory.
- At the year boundary: lot grade, holding clocks, clamped roots, cooler state, cull history, repair debt.
- First warnings: holding-window alert, frost forecast, bruise risk, cooler temperature, demand cap, breakdown - cause, ids, deadline, action.
- Recovery at a real cost: re-cut, re-lift, cure, cool, sort and cull, repair with parts, hire - bounded and once-only.
- A buyer view: graded, capped and refused root lots and flower bunches; a damaged implement sells for less.
- A lifting planner (field, depth, speed), a holding-window card for the root cellar, a flower cut planner with the grade window, a cooler card and a florist demand card.
- Bounded depth, bunch size and acres with unit-labelled defaults; a deal block before Confirm and an in-dialog receipt with "Do another".
- Accessibility: keyboard path, icon-plus-text scope/frost/cooler/demand, cwt/bunches/%/°C/days, reduced motion, tooltips, 360 px fit and axe-clean lift dialog.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialist tiles with condition, hours, service and depth | partial | partial | no | Generic `MachineRow` condition and Down (`equipment-desk.tsx:239-282`); dossier hours, service and calibration (`equipment-desk.tsx:1423-1563`); no depth or attachment setting |
| Scope chip and refusal with the crop named | partial | partial | partial | Catalog scopes (`equipment.json:749-773`, `:864-889`, `:891-915`); configure validates header crop scope (`machinery-configure.ts:207`); the harvest form has no scope chip (`action-catalog.ts:260-269`) |
| Lifting planner: stones, soil moisture, frost, depth, bruise risk, holding window | no | no | no | No root planner; field conditions exist only in the machine dossier (`equipment-desk.tsx:1356-1389`) |
| Holding-window card for the cellar | partial | partial | no | `clampCondition` shown as a field (`storage-desk.tsx:263`, `:290`); `holdingWindowDays` and `holdingWindowExceeded` in `StorageLotView` (`protocol.ts:1489-1493`); no dedicated card, no frost forecast |
| Flower cut planner with the grade window | partial | partial | no | Florist bench grade and vase-life rows (`florist-bench.tsx:203-252`); flower cutter exists (`equipment.json:749-773`); no cut-window planner |
| Cooler card with temperature, capacity and decay band | yes | yes | partial | Cooler lines and wilting warning (`florist-bench.tsx:318-378`); decay rate named not published (`:380-384`); `coldStore` structure flag (`protocol.ts:2166-2180`) |
| Florist demand cap before the sale | yes | yes | partial | Settled of cap and headroom (`florist-bench.tsx:184-199`); `FlowerEnterpriseView.demandCapBunches` (`protocol.ts:3127-3157`); glossary `demand-cap` (`glossary.ts:878`) |
| Flower sale gate | yes | yes | partial | `flowerSaleGate` (`flower-plan.ts:27-...`) inside a disclosure per lot (`florist-bench.tsx:257-266`) |
| Root cure guidance | partial | partial | no | Potato cure and beet clamp text (`lot-quality.ts:858-861`); no cure action card or days input |
| Sort and cull | partial | partial | no | `cull` action (`action-catalog.ts:1213-1221`); no lot-share cull form on the lot card |
| Long parts lead against the window | partial | partial | no | Repair quote and downtime in the dossier (`equipment-desk.tsx:1565-1597`); window days are not shown beside it |
| Deal block and receipt for lift, cure, cool, sale | partial | partial | partial | Shared deal section (`action-dialog.tsx:694-730`) and receipt (`:883-981`); no specialty-specific lines |

## Gaps

- The root side is nearly absent. There is no lifting planner, no scope chip in the machine picker, no bruise risk, no holding-window card with a frost forecast and no cure action card; the only root-specific UI is the clamp field on the storage lot (`storage-desk.tsx:263`, `:290`) and generic guidance text (`lot-quality.ts:858-861`).
- The specialist harvesters carry `crop_scope` in the catalog (`equipment.json:864-915`) but the harvest form shows a plain machine picker (`action-catalog.ts:260-269`), so a wrong machine is discovered only from the engine refusal.
- Long acquisition leads (35 / 42 / 7 days) are catalog facts but no card compares a lead to the remaining window; the delivery window in the dossier covers ordered machines only (`equipment-desk.tsx:1391-1421`).
- The holding window is a raw lot field, not a card: no days in window, no clamp status, no frost exposure forecast.
- Flower demand is visible as a cap on the bench (`florist-bench.tsx:184-199`) but the cut planner cannot use it to decide bunch size before cutting.
- The cooler card is good but reads only held lots; cooler capacity in bunches is not shown, so "full" is learned from a refusal (`COOLER_FULL`, `language.ts:96`).
- Vase life is shown per lot (`florist-bench.tsx:230-249`) but the grade window at cutting is not; a flower cut outside the window cannot be regraded up, and nothing says that.
- The cull and sort flow is a generic action (`action-catalog.ts:1213-1221`) with no share input or cull history on the lot card.
- The repair quote and the remaining window live on different screens, so a 42-day parts lead cannot be weighed against a 10-day beet window in one place.

## Proposed UX

- **Specialist card** on the Equipment desk for each machine: condition, hours, service chip, scope chip ("potato - in scope"), depth setting, lead-time note, and the next window deadline.
- **Lifting planner** opened from the field or the card, three steps: Field -> Machine and depth -> Review.
  1. Field facts as chips: crop, stones, soil moisture, frost forecast, acres.
  2. Machine picker that disables an out-of-scope machine with the crop named ("this is a beet lifter; the field is potatoes"), depth bounded in cm with the crop default, and speed bounded.
  3. Review: acres, expected cwt or bunches, bruise risk as a word band, holding days available, fuel, round cost and cash before -> after, each estimate labelled.
- **Holding-window card** for root lots: cellar temperature and condition, days in window, clamp status, frost date against days left, and one action ("Protect the clamp" / "Sell now").
- **Flower cut planner**: grade window band, bunch size bounded with a default, expected harvest grade, cooler space in bunches, and the demand cap with headroom before Confirm.
- **Cooler card** on the bench already exists; add capacity in bunches and a disabled "Hold" action with the reason in text when full.
- **Lot receipt** after lift, cure, cool and sale: settled grade, quantity, cellar or cooler delta, demand update and price, with "Do another".
- **Primary flow**: notice the window card -> open the lifting planner -> pick the field and depth -> see the deal -> Confirm -> read the lot receipt -> sort or cure -> sell before frost.
- **Progressive delivery**: the specialist card shows one chip row; the planner shows one step at a time; cure and cull are one-field dialogs on the lot card.

## Data and server needs

- Project the harvester's crop scope and required power into the harvest machine choice (catalog rows exist at `equipment.json:749-773`, `:864-915`; the configure tool already validates scope at `machinery-configure.ts:207`).
- Add stones, soil moisture and the frost forecast to a lifting preview, or state "not published"; field conditions are currently assembled only in the dossier (`equipment-desk.tsx:1356-1389`).
- Publish a bruise-risk estimate from the engine (stones, soil, depth) or mark it "not published"; no frontend formula should invent it.
- Add `holdingWindowDays` already in `StorageLotView` (`protocol.ts:1489-1493`) to a typed holding card, with the frost date and clamp condition (`:1501`).
- Surface cooler capacity in bunches and the per-grade settled price; the bench names both as unpublished (`florist-bench.tsx:380-384`, `:441-450`).
- Tie the demand cap (`protocol.ts:3127-3157`) into the cut planner's default bunch size.
- Carry a lift/cure/cool/sale receipt identity so the settled lines post once; the shared receipt shows cents fields only (`action-dialog.tsx:905-933`).

## Accessibility

- Keyboard path: specialist card -> planner -> field -> depth -> confirm -> lot card; Escape returns to the card.
- Scope, frost, cooler and demand are icon plus text with numbers ("sugar beet - in scope", "frost in 8 days").
- cwt, bunches, %, °C, days and money with tabular figures; depth in cm with a unit label.
- Reduced motion: grade gauges settle instantly; a frost warning does not flash (`juice.ts:14-22`).
- Tooltips for bruise, tare, cure, holding window, cold chain, clamp and demand cap (`glossary.ts:855-886` for vase life, bunch, cool chain and demand cap).
- The lifting planner and holding-window card fit 360 px with no horizontal overflow; depth steppers and Confirm are 44 px targets.
- Scope, frost and demand are named in words in the accessible name, never by a coloured chip alone.

## Player mental model and learnability

- **Prerequisites:** some crops are harvested by specialists; roots and flowers keep changing after harvest; buyers grade and cap what they take.
- **Likely misconception:** "harvest is the end of the risk." The lot card must show that cure, cellar and cooler are still active stages with their own losses.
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

## Core dependencies (out of scope)

- Bruise, cure, blight, frost, holding-window, flower decay and demand caps are engine models; the UI displays them.
- Scope compatibility, sugar-beet grade bands, cooler gates and florist settlement are engine/catalog truth (`equipment.json:749-915`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
