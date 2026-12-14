# Ornamental sunflower cut stems - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/17-ornamental-sunflower.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine publishes the three-cut counter, the `fs25_boosted` hive block, heat and hail damage, sclerotinia host pressure, the cooler gates and the florist demand cap, but the dashboard shows none of them as a sunflower card, hive card, cooler board or sale gate, and nothing separates the ornamental bunch crop from the oilseed sunflower the same catalog also sells by the bushel.

## What the prompt asks for

- Baseline: field and zone ids, stand stage and GDD, cut counter, hive status, soil water and nitrogen, cooler occupancy, demand cap, lots with grade and vase life, opening NAV.
- Name the trigger: a missed hive, heat, hail or wind, skipped irrigation or nitrogen, a cut outside the bloom window, a warm hold, or an attempted oilseed conversion.
- First effect: stand stage, cut counter, pollination, soil, inventory, grade or demand state.
- Compounding: bloom heat and lodging loss, water and N stress, vase-life loss, the grade cascade toward cull, missed demand - in integer bunches.
- Spread: the hired hive, sclerotinia pressure from a sunflower or dry-bean predecessor, adjacent fields, the shared cooler, the cutting crew, florist headroom and other held lots.
- Find it again after the year boundary: the three-cut counter, sclerotinia rotation history, a failed stand, cull grades, demand settlements and cooler state.
- Act on the first warning: frost or heat, water or N stress, an unmet hive, a closing window, a full cooler, a warm hold.
- Recover at a real cost: hire a hive, irrigate, fertilise, reseed, re-cool, repair the cooler, or accept cull disposal.
- Face the buyer through `settledLotPriceCents` to `settleFloristDemand`; no bushel, test-weight or oilseed price may touch a bunch lot.
- Reconcile hive, seed, labour, cooler energy, lot removal, cash, receivables and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sunflower header: stage, GDD, cuts/3, hive chip, water/N, heat and frost, next window | no | no | no | `flowerCutting` published `observe-views.ts:2798-2815`, `observability.ts:725-741`; unread in `src/_astro` |
| Cut window card: Jul/Aug/Sep 5-25, bloom readiness, crew hours, grade estimate, late cost | no | no | no | Windows in `sunflower_flowers.json`; gate `flower-contract.ts:120-140`; generic harvest form `action-catalog.ts:134-143` |
| Hive card: pollination strength, cost, bloom set without it | no | no | no | Hive block only at flowering `observability.ts:767-830`; `manage_bees` `apiary.ts:46-52`; no Guided entry |
| Ornamental-vs-oilseed identity: bunch grade, no bushel or test weight | no | partial | no | Bunch-only gate `sellPerennialFruitLot` `perennial-blocks.ts:1168-1173`; the UI shows no such distinction |
| Irrigation and N panel with the 95 lb/ac reference | partial | partial | no | Nutrient gauges `crop-desk.tsx:339-385` |
| Cooler board: occupancy, temperature, vase life, warm-hold warnings | no | partial | no | `hold_flowers` `storage.ts:1745-1815`; spec `infrastructure-assets.ts:370-390`; vase life `observability.ts:344-370` |
| Rotation note: sclerotinia after sunflower or dry bean | no | no | no | Host group `crop-quality.ts:1612-1630`; pressure published `observability.ts:691-697`; unread |
| Heat, hail and lodging warnings | no | no | no | `floweringHotDays`, `hailDamagePct` published `observability.ts:708-714`; generic alert list only `journal-panel.tsx:346-362` |
| Florist sale gate: demand cap, grade, cull exclusion, refusal | partial | partial | no | `florist` action `action-catalog.ts:886-892`; headroom only `finance-desk.tsx:726-779`; settlement `diversification.ts:597-640` |
| Cull disposal path | no | partial | no | Flower disposal in channel/processing tools `community.ts:216`, `value-added-processing.ts:34`; Guided `dispose` is waste `action-catalog.ts:574-580` |
| Vase-life countdown and grade cascade | no | no | no | `remainingVaseLifeDays`, `turgorPct`, `damagePct` `observability.ts:353-357` never rendered |
| Empty state naming planting, hive, cooler and florist | no | no | no | Generic catalog grid `crop-desk.tsx:842-862` |

## Gaps

- The three-cut season is published (`flowerCutting`) and read nowhere; the cut windows Jul 5-25, Aug 5-25, Sep 5-25 are enforced by `flower-contract.ts:120-140` but a student only meets them as a post-submit rejection.
- The hive is the prompt's second lever - `fs25_boosted` sensitivity 0.5 and 0.5 hives/ac (`bees.ts:614-620,656`) - yet the pollination block is projected only at the flowering stage (`observability.ts:767-830`) and there is no hive card, no effect of a missed hive on the expected stem grade, and no Guided `manage_bees`.
- Nothing in the UI distinguishes `sunflower_flowers` (bunch, ornamental, 8 stems/bunch, 1.2 lb net) from the oilseed `sunflower` crop (`flower-contract.ts:52-85`). The lot and sale surfaces show a product id and a unit, so the misconception the prompt names is unaddressed.
- Heat and lodging are real engine inputs (`floweringHotDays`, `hailDamagePct`, `observability.ts:708-714`) but no sunflower-specific warning reads them; the generic Alerts tab shows ten priority-sorted lines (`journal-panel.tsx:346-362`).
- Sclerotinia rotation pressure is published (`rotationPathogenPressure`, `observability.ts:691-697`) and the host group exists (`crop-quality.ts:1626`), but the rotation hint in the crop desk only knows legume/continuous-crop cases (`crop-plan.ts:190,216-247`).
- The cooler board, vase-life countdown, demand headroom at the point of sale and cull disposal are missing exactly as in the cut-flower case: the flower enterprise summary sits in Finance (`finance-desk.tsx:726-779`), not by the lot.
- Cull lots have no visible exit; the sale path refuses them but the Guided `dispose` verb is waste collection, not flower disposal (`action-catalog.ts:574-580`).
- There is no empty state and no glossary entry for lodging, cull or vase life; first-use terms fall back to `explainCode`'s generic text (`language.ts:32-38`).

## Proposed UX

- **Entry:** Crops desk -> Sunflower stems card -> Stem sheet. The row reads `ornamental sunflower · cut 1 of 3 · hive not booked`, with a bunch icon and never a bushel figure.
- **Sunflower header:** "Cut stems - sold by the bunch" as the subtitle, stage, GDD, `Cut 1 / 3`, hive chip (placed / required), water and N against the 95 lb/ac reference, heat and frost chips, next window.
- **Cut window card:** the three-band ribbon Jul/Aug/Sep 5-25 with today's marker, bloom readiness, crew hours, a grade estimate labelled `Estimate`, and a disabled cut with the reason when outside the band.
- **Hive card:** `0.5 hives/ac` required, hives effective, the expected grade without them, and a `Book hive` verb with cost; a bloom-insecticide conflict warning when spraying is planned.
- **Rotation note:** "Sclerotinia host: the previous sunflower or dry bean raises pressure on this planting" with the pressure band, and the next-crop advice.
- **Cooler board and demand panel:** as in the flower sheet - occupancy against 2,400 bunches, 3.5 °C / 92.5 % hold, per-lot grade and vase-life bar, warm-hold chip, and florist cap with settled and remaining bunches.
- **Sale gate:** bunch count, grade, remaining demand, expected cents per stem bunch, refusal reason, and `Dispose` for a cull lot. No bushel, test-weight or oilseed quote can appear.
- **Primary flow:** card -> cut in window -> hive-backed grade -> hold in cooler -> demand headroom -> settle -> the three-cut tally updates.
- **Empty state:** "No sunflowers yet. Plant in the late-spring window; a hive and a cooler make the stems worth cutting."

## Data and server needs

- Read `flowerCutting` (`observe-views.ts:2798-2815`) and add the three windows and stems-per-bunch from `flower-contract.ts:52-85`.
- Project the pollination block (`observability.ts:767-830`) for the whole stand life, with `hivesRequired`, `hivesEffective`, `pollinationFactor` and `enablingTool`.
- Surface `floweringHotDays`, `hailDamagePct` and `rotationPathogenPressure` (`observability.ts:691-714`) into the sunflower card as labelled advisories.
- Project `flowerLots` (`observability.ts:344-370`) and the cooler gates (`infrastructure-assets.ts:439-540`) into the storage desk.
- Surface `FlowerEnterpriseView` (`protocol.ts:1106-1126`) beside the sale gate so demand headroom and cull share are visible where the decision is made.
- Keep the bunch-only guard, grade and settlement engine-owned (`perennial-blocks.ts:1168-1173`, `diversification.ts:597-640`); the UI only names the outlet.

## Accessibility

- Keyboard path: Crops desk -> stem row -> cut -> cooler -> sale; focus returns to the same lot after each dialog.
- Stem grades, bunch counts, temperature and vase life are text plus icon with units (`bunch`, `°C`, `%`, `¢/bunch`) in `tabular-nums`.
- Heat, frost and warm-hold states are never colour alone; the demand cap does not flash.
- Reduced motion: the vase-life bar jumps to its final width; sound is opt-in with a visual equivalent.
- Plain copy for pollination, lodging and cull, each with a first-use glossary entry.

## Player mental model and learnability

- **Prerequisites:** sunflowers are pollinated, cut in windows, cooled quickly and sold into a limited market; the ornamental crop is not the oilseed crop.
- **Likely misconception:** "a sunflower is a sunflower - it can be crushed like the oilseed one." The card must show the bunch grade and the florist outlet, with no bushel or test weight anywhere.
- **First success:** one hive-backed, in-window cut cooled immediately and sold at florist A.
- **Teaching order:** planting window -> hive and bloom -> cut window -> cooling -> vase life -> grade -> demand cap -> cull disposal.
- **Safe practice:** the practice field with a hive and a small cooler; the oilseed confusion is corrected in the first tooltip.

## Usability risks

- **The ornamental crop is confused with the oilseed crop** - prevention: the header says "cut stems - sold by the bunch" and never shows a bushel price; recovery: the sale gate shows the florist grade and the correct outlet.
- **A missed hive looks like a cosmetic loss** - prevention: the hive card shows the expected grade gap before cutting; recovery: hire a hive and watch the next cut's grade improve.
- **A warm hold looks like storage** - prevention: the cooler board shows temperature and vase life continuously; recovery: re-cool or sell at the true grade.
- **Trust risk: a cull stem is expected to pass as a short-stemmed A** - prevention: the persisted grade follows the lot from cut to sale; recovery: one paid disposal with the cost shown.

## Emotional experience and pacing

- **Before:** sunny optimism at planting.
- **During:** watchful, weather-sensitive work - a big bloom is also a fragile one.
- **After:** satisfaction at a straight, high-grade stem; a sharp lesson at a lodged crop.
- **Peak and ending:** the first florist settlement is the peak; the last window closing is the ending. Remove the feeling that the crop failed for invisible reasons.

## Juice and feedback moments

- **Heads turn to face the sun** (level 2): the stand card brightens as the bloom stage opens; reduced motion: static bloom card; sound: none.
- **Heavy heads enter the cooler** (level 2): the stem bunch count settles and the vase-life bar starts; reduced motion: static bar; sound: a soft cooler hum, opt-in.
- **Florist settlement** (level 3): stem grade, bunch count and cash land on one ticket ending on the settled values; reduced motion: final ticket; sound: a light chime, opt-in.

## Open questions

- Should the hive be a one-time season purchase or a per-cut cost?
- How visible should sclerotinia rotation risk be before the next planting?
- Is the three-cut rhythm short enough to teach, or does it need a second season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All three cut windows are gated; a cut outside the window is disabled with a reason or priced.
- [ ] Pollination, water and nitrogen stress reach the stem grade.
- [ ] No screen shows a bushel, test weight or oilseed price for this crop.
- [ ] A cull stem lot is refused at every outlet and disposes once.
- [ ] The three-cut counter, sclerotinia history, cull grades and demand settlements survive the year boundary.

## Core dependencies (out of scope)

- The 720 °C·d per-cut cycle, bloom, flower-quality and vase-life models are engine calibration; the UI displays them.
- The `fs25_boosted` hive response, sclerotinia host groups and cooler capacity are engine truth.
- Florist A/B/C/cull grades, the demand cap and settlement are engine and catalog truth; the UI never recomputes them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The three-cut season is published (`flowerCutting`) and read nowhere; the cut windows Jul 5-25, Aug 5-25, Sep 5-25 are enforced by `flower-contract.ts:120-140` but a student only meets them as a post-submit rejection.
  - The hive is the prompt's second lever - `fs25_boosted` sensitivity 0.5 and 0.5 hives/ac (`bees.ts:614-620,656`) - yet the pollination block is projected only at the flowering stage (`observability.ts:767-830`) and there is no hive card, no effect of a missed hive on the expected stem grade, and no Guided `manage_bees`.
  - Nothing in the UI distinguishes `sunflower_flowers` (bunch, ornamental, 8 stems/bunch, 1.2 lb net) from the oilseed `sunflower` crop (`flower-contract.ts:52-85`). The lot and sale surfaces show a product id and a unit, so the misconception the prompt names is unaddressed.
  - Heat and lodging are real engine inputs (`floweringHotDays`, `hailDamagePct`, `observability.ts:708-714`) but no sunflower-specific warning reads them; the generic Alerts tab shows ten priority-sorted lines (`journal-panel.tsx:346-362`).
  - Sclerotinia rotation pressure is published (`rotationPathogenPressure`, `observability.ts:691-697`) and the host group exists (`crop-quality.ts:1626`), but the rotation hint in the crop desk only knows legume/continuous-crop cases (`crop-plan.ts:190,216-247`).
  - The cooler board, vase-life countdown, demand headroom at the point of sale and cull disposal are missing exactly as in the cut-flower case: the flower enterprise summary sits in Finance (`finance-desk.tsx:726-779`), not by the lot.
  - Cull lots have no visible exit; the sale path refuses them but the Guided `dispose` verb is waste collection, not flower disposal (`action-catalog.ts:574-580`).
  - There is no empty state and no glossary entry for lodging, cull or vase life; first-use terms fall back to `explainCode`'s generic text (`language.ts:32-38`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
