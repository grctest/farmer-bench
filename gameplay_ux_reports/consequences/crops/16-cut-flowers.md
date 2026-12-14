# Annual cut flowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/16-cut-flowers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already publishes the four-cut counter, the bunch lot grade with vase life, the cooler gates and the florist demand cap, and the Finance desk shows a flower-enterprise summary, but the dashboard never turns any of that into a flower card, cut-window card, cooler board or sale gate, so the season's rhythm is invisible in all three modes.

## What the prompt asks for

- Baseline: field and zone ids, stand stage and GDD, the cut counter, pollination, soil water and nitrogen, cooler occupancy, florist demand cap, lots with grade and vase life, opening NAV.
- Name the trigger: late planting, skipped irrigation or nitrogen, an unmet hive, a cut before or after the window, a warm or dry hold, an overloaded cooler, or a buyer bypass.
- First effect: stand stage, cut counter, pollination, soil, inventory, grade, vase life or demand state.
- Compounding: per-cut GDD lag, water and nitrogen stress, vase-life loss, turgor and damage, the grade cascade toward cull, missed demand - in integer bunches.
- Spread: the bee and hive, neighbouring fields sharing rotation pressure, cooler capacity, the cutting crew, florist headroom and other lots in the same hold.
- Find it again after the year boundary: cut counter, rotation history, failed stand, cull grade, demand settlements and cooler state.
- Act on the first warning: frost, water or N stress, failed pollination, a closing cut window, a full cooler, a warm hold, falling vase life.
- Recover at a real cost: irrigate, fertilise, add a hive, reseed, re-cool, build or repair the cooler, or accept cull disposal.
- Face the buyer through `settledLotPriceCents` to `settleFloristDemand`, with the demand cap and cull exclusion; no caller label lifts a cull bunch.
- Reconcile seed, water, labour, cooler energy, lot removal, cash, receivables and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flower header: stage, GDD, cuts/4, pollination chip, water/N, frost, next window | no | no | no | `flowerCutting` is published `observe-views.ts:2798-2815`, `observability.ts:725-741`; no frontend reads it |
| Cut window card: Jun-Sep 1-20, bloom readiness, crew hours, grade estimate, late cost | no | no | no | Windows in `cut_flowers.json`; the gate is `flower-contract.ts:120-140`; harvest is a generic form `action-catalog.ts:134-143` |
| Pollination / hive card | no | no | no | Published only at flowering `observability.ts:767-830`; `manage_bees` tool `apiary.ts:46-52`; no Guided entry |
| Irrigation and N panel with the 130 lb/ac reference | partial | partial | no | Nutrient gauges `crop-desk.tsx:339-385`; the reference is catalog data, not shown |
| Cooler board: occupancy, temperature, humidity, vase life per lot, warm-hold warning | no | partial | no | `hold_flowers` `storage.ts:1745-1815`; cooler spec `infrastructure-assets.ts:370-390`; vase life only in tool output `observability.ts:344-370` |
| Cutting crew dialog | no | partial | no | Generic `harvest_field` inputs `action-catalog.ts:134-143`; `flowerCutting.enablingTool` is `harvest_field` |
| Florist sale gate: demand headroom, grade, cull exclusion, refusal reason | partial | partial | no | `florist` action `action-catalog.ts:886-892`; headroom only in Finance `finance-desk.tsx:726-779`; settlement `diversification.ts:597-640` |
| Cull disposal path | no | partial | no | Flower disposal lives in processing/channel tools `value-added-processing.ts:34`, `community.ts:216`; the Guided `dispose` is waste collection `action-catalog.ts:574-580` |
| Vase-life countdown and grade cascade | no | no | no | `remainingVaseLifeDays`, `turgorPct`, `damagePct` `observability.ts:353-357` are never rendered |
| Warnings: window closing, bloom not ready, hive missing, cooler full, warm hold, demand used | partial | partial | no | Generic alert list `journal-panel.tsx:346-362`; cooler codes `COOLER_FULL`, `COOLING_REQUIRED` `infrastructure-assets.ts:386-389` |
| Four-cut counter surviving the year | no | no | no | Persisted on the stand `flowerCutting`; no year-boundary view reads it |
| Empty state naming planting, cooler and florist | no | no | no | No flower empty state; generic catalog grid `crop-desk.tsx:842-862` |

## Gaps

- The four-cut season is the prompt's spine and the UI never shows it: `cutsThisYear`, `expectedCutsPerYear` and `gddToNextCut` are published on the field (`observe-views.ts:2798-2815`) and read by nothing in `src/_astro`.
- Cut windows are engine-gated (`flowerCutWindowAllows`, `flower-contract.ts:120-140`) but the Guided harvest form is generic (`action-dialog.tsx:151-210`), so a cut outside Jun 1-20 / Jul 1-20 / Aug 1-20 / Sep 1-20 is only discovered as a rejection code explained by `explainCode` (`language.ts:3-38`).
- Pollination is a real yield lever - 0.5 hives/ac and a `light` sensitivity for cut flowers (`bees.ts:614-620,656`) - but the pollination block exists only at the flowering stage (`observability.ts:767-830`) and no card shows hive need, effective hives or the shortfall; `manage_bees` is not in the Guided catalog.
- The flower cooler is a first-class engine asset - 2,400 bunches, 3.5 °C / 92.5 % RH, 900 ¢/day energy plus 200 ¢/day handling (`infrastructure-assets.ts:370-390`) - but the Storage desk shows only generic structure capacity and a cut-flowers class hint (`storage-desk.tsx:143-150,152-249`); no warm-hold shelf, no vase-life bar, no running energy cost.
- Vase life, turgor and damage are published per lot (`observability.ts:344-370`) and never rendered; the flower guidance in `lot-quality.ts:798-829` can only warn from temperature and storability, not from the persisted vase-life snapshot.
- Demand headroom is confined to the Finance desk summary (`finance-desk.tsx:726-779`); the sale dialog opened from the `florist` action shows no remaining bunches, no cull exclusion and no expected grade, so the cap is met as a `CAPACITY_EXCEEDED` surprise.
- The grade ladder `florist_a/b/c/cull` (`flower-contract.ts:29-38`) is engine truth but the UI shows a bare grade string in a lot passport (`storage-desk.tsx:82-140`), with no explanation of the haircut or the cull exclusion.
- A cull bunch has no visible exit: the Guided `dispose` action is `collect_waste` (`action-catalog.ts:574-580`), not the flower disposal that the sale path names.
- `hold_flowers` is not in the Guided catalog (`action-catalog.ts:42-949`), so no Guided verb can cool a lot; it is reachable only through the tool index, and the Storage desk quick actions never list it.
- There is no empty state, and no glossary entry for vase life, cull or demand cap, so first-use terms fall back to the generic code text.

## Proposed UX

- **Entry:** Crops desk -> Flower field card -> Flower sheet. The desk row shows `cut flowers · cut 2 of 4 · next window in 6d` plus a cooler chip when held bunches exist.
- **Flower header:** crop, stage, GDD, `Cut 2 / 4`, pollination chip (factor, hives needed vs placed), soil water, N sufficiency against the 130 lb/ac reference, frost risk and the next window. Icon plus text everywhere.
- **Cut window card:** a four-band ribbon (Jun, Jul, Aug, Sep 1-20) with a today marker, bloom readiness, crew hours and a grade estimate labelled `Estimate`; a cut outside the band is disabled with the reason, not rejected after submit.
- **Hive card:** pollination strength, hives required `0.5/ac`, hives effective, the grade gap without them, and a `Book hive` verb; none at bloom is stated as the cause of the lower grade.
- **Cooler board:** one card per cooler: `held 620 / 2,400 bunches`, temperature and humidity against the 3.5 °C / 92.5 % band, an energy line `$9/day`, and one row per lot with grade, vase-life bar and a warm-hold chip. Each row carries `Sell`, `Hold` and `Dispose`.
- **Demand panel:** florist cap in bunches, settled and remaining headroom, the cull exclusion stated, and this season's settlements as a short list.
- **Sale gate:** lot, grade, remaining headroom, expected cents per bunch, a refusal reason with the release action, and `Dispose` for a cull lot. Demand is checked before the confirm button, not after.
- **Primary flow:** flower card -> cut in window -> the bunch lot appears with grade and vase life -> hold in the cooler -> the demand panel shows headroom -> settle -> the ticket posts cash and the four-cut tally updates.
- **Empty state:** "No flowers yet. Plant in the spring window; a cooler and a florist outlet make the bunches worth cutting."

## Data and server needs

- Read the already-published `flowerCutting` block (`observe-views.ts:2798-2815`) into the flower card, and add the cut windows and stems-per-bunch from the catalog (`flower-contract.ts:52-85`).
- Surface the pollination block (`observability.ts:767-830`) whenever a flower stand exists, not only at the flowering stage; keep `factor`, `hivesRequired`, `hivesEffective` and `enablingTool` engine-owned.
- Project `flowerLots` from `get_storage_status` (`observability.ts:344-370`) into the storage desk context: grade, vase-life remaining and initial, turgor, damage, holding temperature and humidity.
- Expose the cooler's capacity, held bunches, setpoints and daily energy from `flowerCoolingGate` / `flowerCoolerCapacityGate` (`infrastructure-assets.ts:439-540`) plus the structure record.
- Surface `FlowerEnterpriseView` (`protocol.ts:1106-1126`) beside the sale, not only in Finance, so headroom and settlements are visible where the decision happens.
- Keep grade, settlement and the cull exclusion engine-owned (`diversification.ts:597-640`); the UI reconciles the ticket and never recomputes a price.

## Accessibility

- Keyboard path: Crops desk -> flower row -> cut -> cooler -> sale, with focus returning to the same lot after each dialog.
- Grades, bunch counts, temperature and vase life are text plus icon with units (`bunch`, `°C`, `%`, `¢/bunch`) in `tabular-nums`; the vase-life bar has a text value.
- Warm-hold, cull and demand-cap states are never colour alone; the cap does not flash.
- Reduced motion: the vase-life bar jumps to its final width and the cut tally updates without a roll; sound is opt-in with a visual twin.
- Plain copy for turgor, cull and demand cap, with first-use glossary entries.

## Player mental model and learnability

- **Prerequisites:** flowers are cut in windows, cooled quickly and sold into a limited market, and pollination affects bloom quality.
- **Likely misconception:** "more cuts always means more money." The card must show that an out-of-window cut or a poorly pollinated stand lowers the grade and may not fit demand.
- **First success:** one in-window cut, cooled immediately, sold at florist A within demand.
- **Teaching order:** planting window -> bloom and cut window -> pollination and water -> cooling -> vase life -> grade -> demand cap -> cull disposal.
- **Safe practice:** the practice field with a small cooler; a cut can be held again, and the sale is previewed before it settles.

## Usability risks

- **A warm hold looks like storage** - prevention: the cooler board always shows temperature, humidity and the vase-life countdown; recovery: re-cool now or sell at the true grade.
- **Demand is assumed infinite** - prevention: the remaining bunches appear on the sale gate before confirm; recovery: hold the lot or use another outlet.
- **A cull bunch is expected to sell** - prevention: the grade chip reads `cull` and the gate excludes it from demand; recovery: one paid disposal clears the lot.
- **Trust risk: the grade is trusted from the caller's label** - prevention: the lot card shows the persisted grade from the engine snapshot; recovery: the settlement ticket repeats it.

## Emotional experience and pacing

- **Before:** anticipation as the first buds colour and the first window opens.
- **During:** brisk, timed work through each cut and the cool room; the four-band ribbon is the heartbeat.
- **After:** pride at a high-grade bunch; a sharp but fair lesson at a cull.
- **Peak and ending:** the first florist settlement is the peak; the last window closing is the ending. Remove the feeling that the flowers spoiled without warning.

## Juice and feedback moments

- **First bloom** (level 2): the flower card opens into colour and the first cut window lights; reduced motion: static bloom card; sound: none.
- **Bunches enter the cooler** (level 2): the bunch count settles, the vase-life bar starts and the cooler occupancy steps; reduced motion: static bar; sound: a soft cooler hum, opt-in.
- **Florist settlement** (level 3): the four-cut tally, the grade and the cash land on one ticket that ends on the settled values; reduced motion: final ticket; sound: a light chime, opt-in.

## Open questions

- Should vase life be a number, a band, or a colour with words?
- How much demand cap should a new player have before the florist becomes a real constraint?
- Is the four-cut season too long for a first experience, or exactly the right rhythm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All four cut windows are gated; a cut outside the window is disabled with a reason or priced.
- [ ] Pollination, water and nitrogen stress reach the grade, not just the display.
- [ ] The cooler temperature, capacity and vase life are visible before a sale.
- [ ] A cull bunch lot is refused at every outlet and disposes once.
- [ ] The four-cut counter, cull grades and florist demand settlements survive the year boundary.

## Core dependencies (out of scope)

- The 650 °C·d per-cut cycle, bloom, flower-quality and vase-life models are engine calibration; the UI displays them.
- Cooler capacity and the demand cap are engine truth.
- Florist A/B/C/cull grades, the demand cap and settlement are engine and catalog truth; the UI never recomputes them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The four-cut season is the prompt's spine and the UI never shows it: `cutsThisYear`, `expectedCutsPerYear` and `gddToNextCut` are published on the field (`observe-views.ts:2798-2815`) and read by nothing in `src/_astro`.
  - Cut windows are engine-gated (`flowerCutWindowAllows`, `flower-contract.ts:120-140`) but the Guided harvest form is generic (`action-dialog.tsx:151-210`), so a cut outside Jun 1-20 / Jul 1-20 / Aug 1-20 / Sep 1-20 is only discovered as a rejection code explained by `explainCode` (`language.ts:3-38`).
  - Pollination is a real yield lever - 0.5 hives/ac and a `light` sensitivity for cut flowers (`bees.ts:614-620,656`) - but the pollination block exists only at the flowering stage (`observability.ts:767-830`) and no card shows hive need, effective hives or the shortfall; `manage_bees` is not in the Guided catalog.
  - The flower cooler is a first-class engine asset - 2,400 bunches, 3.5 °C / 92.5 % RH, 900 ¢/day energy plus 200 ¢/day handling (`infrastructure-assets.ts:370-390`) - but the Storage desk shows only generic structure capacity and a cut-flowers class hint (`storage-desk.tsx:143-150,152-249`); no warm-hold shelf, no vase-life bar, no running energy cost.
  - Vase life, turgor and damage are published per lot (`observability.ts:344-370`) and never rendered; the flower guidance in `lot-quality.ts:798-829` can only warn from temperature and storability, not from the persisted vase-life snapshot.
  - Demand headroom is confined to the Finance desk summary (`finance-desk.tsx:726-779`); the sale dialog opened from the `florist` action shows no remaining bunches, no cull exclusion and no expected grade, so the cap is met as a `CAPACITY_EXCEEDED` surprise.
  - The grade ladder `florist_a/b/c/cull` (`flower-contract.ts:29-38`) is engine truth but the UI shows a bare grade string in a lot passport (`storage-desk.tsx:82-140`), with no explanation of the haircut or the cull exclusion.
  - A cull bunch has no visible exit: the Guided `dispose` action is `collect_waste` (`action-catalog.ts:574-580`), not the flower disposal that the sale path names.
  - `hold_flowers` is not in the Guided catalog (`action-catalog.ts:42-949`), so no Guided verb can cool a lot; it is reachable only through the tool index, and the Storage desk quick actions never list it.
  - There is no empty state, and no glossary entry for vase life, cull or demand cap, so first-use terms fall back to the generic code text.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
