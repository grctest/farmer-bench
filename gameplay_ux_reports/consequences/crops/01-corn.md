# Corn - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/01-corn.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the crop desk already shows field stress chips, stand and replant, rotation history, harvest readiness, bins, loss attribution and a labelled sale estimate, but the planting-window card, tassel-stress card, stage ribbon and harvest drydown card that carry the prompt's causal story are missing, and several published field readings are unread.

## What the prompt asks for

- Baseline: field id, stand GDD and stage, plant date against the Apr 25-May 20 optimum, soil moisture, compaction, weed seedbank, N sufficiency, seed and fertiliser stock, queued work and opening NAV in one place.
- Trigger: name the omission in the player's words - planted past the window, frost at V6-VT, no spray at high leaf wetness, no harvest by Nov 10, or a wet lot binned warm.
- Immediate damage: the first persisted change - a failed or thinned stand, infection pressure, compacted ground, or a harvested lot with moisture, grade and dockage.
- Delayed degradation: planting-date loss, frost, crusting, hail and green-snap, water and nitrogen stress at tassel, shatter and lodging, and wet-holding shrink accumulate under visible bounds, never one silent cliff.
- Spread: pressure moving to the next field, the shared combine and crew, the common bin, the buyer and next year's continuous-corn penalty.
- Persistence: a thin stand, compaction, weed seedbank, pathogen pressure, a wet lot and a receivable survive the year boundary.
- Observation: cause, severity, field and lot ids, deadline and enabling action while the loss is still reversible.
- Recovery: replant, spray, drying, aeration and disposal priced honestly, charged once, residual damage kept.
- Refusal and valuation: every outlet consumes the same grade, moisture and mycotoxin truth, including contract fallback.
- Settlement: seed, fuel, drying, inventory, cash and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD to 1,425, stand, moisture, N sufficiency, weeds, compaction | partial | partial | no | Stress chips `crop-plan.ts:71-174`; agronomy hints `field-desk.tsx:160-229`; `gddFraction` and soil water `observe-views.ts:2768-2775`; no stand fraction or N sufficiency |
| Planting-window card: Apr 15-Jun 5, optimum Apr 25-May 20, soil-temp gate, frost, date factor | no | no | no | Window lives in `CALIBRATED_PLANTING_WINDOWS` `timing-curves.ts:308-335` and `plantingWindowDeadlines` `work-order-planning.ts:304-350`; the UI shows only "Planting window · in Xd" `journal-panel.tsx:364-390` |
| Stage ribbon V6-VT-R1-R6 | no | no | no | Only a raw stage chip `crop-plan.ts:166-171`; phenology stages exist `phenology.ts:97-110` |
| Tassel card: water-stress band, Ky, N top-dress, 30 °C heat note | no | no | no | `waterStressKyStage`, `floweringHotDays`, `predictedFloweringDay`, `etDeficitMm` published `observe-views.ts:3256-3280` and never read |
| Harvest card: estimated moisture, shatter/lodging, Sep 20-Nov 10 window, horizon | partial | partial | no | Readiness from stage/GDD/moisture `crop-plan.ts:292-351`, rendered `crop-desk.tsx:1095-1142`; moisture sits under `explain.qualitySplit` `observe-views.ts:2722` and is not read |
| Grain bin page: moisture, safe-storage line, mycotoxin, heat, days held, spoilage | partial | partial | no | Bin strip shows moisture, holding window and heating `crop-plan.ts:400-425`; storage desk shows sample grade `storage-desk.tsx:355-435`; no spoilage-to-date in the crop desk |
| Sale gate: 460¢/bu, grade, moisture discount, refusal code, release path | partial | partial | no | Grain sale wizard estimates from lot quality `grain-sale-wizard.tsx:39-82`; settlement explanations `settlement-preview.ts:57-58,320-350`; refusal codes only inside the tool |
| History tab: every event with cause and magnitude | partial | partial | no | Field history and rotation `crop-plan.ts:447-503`; harvest attribution `crop-desk.tsx:569-733`; no event timeline |
| Warnings: frost at a late stand, N low, tassel water stress, disease, harvest closing, bin moisture, mycotoxin | partial | partial | no | Alerts and loss lines `crop-plan.ts:365-389`; generic alerts tab `journal-panel.tsx:120-128`; no frost/tassel/bin card |
| Recovery actions: replant, spray, irrigate, side-dress, harvest, dry, aerate, dispose | yes | yes | no | Guided catalog `action-catalog.ts:44-200,574-590`; dry/aerate via `manage_storage`; previews in `action-dialog.tsx:249-360` |
| Spread to next field, combine, bin, buyer, continuous corn | partial | partial | no | Rotation hint "continuous-crop penalty risk" `crop-plan.ts:216-247`; rotation acceptance `crop-desk.tsx:1039-1067` |
| Year-boundary persistence visible | partial | partial | no | Generic finance carryover panel `finance-desk.tsx:259-263,809-908`; no field weed/pathogen history |
| Empty state naming seed and a prepared field | no | no | no | Crop catalog has no per-crop empty state `crop-desk.tsx:842-862` |
| Reconcile the lot and ledger once | partial | partial | no | Settlement ticket and waterfall `action-dialog.tsx:264-360`; no field-level season ledger |

## Gaps

- The planting window is the prompt's centrepiece and the Guided UI never shows it. The optimum, the late tiers and the frost outlook exist in `CALIBRATED_PLANTING_WINDOWS` (`timing-curves.ts:308-335`) and the planting deadline (`work-order-planning.ts:304-350`), but the deadlines tab prints only the kind and days left (`journal-panel.tsx:364-390`).
- The field card shows GDD as a percent (`crop-plan.ts:111-119`) instead of "1,180 / 1,425 GDD", and the "Days to next phase" chip is a UI-derived estimate from `daysToMaturity` and fixed stage bounds (`crop-desk.tsx:100-118`) with no estimate label.
- Tassel stress is published and unread: `waterStressKyStage`, `floweringHotDays`, `predictedFloweringDay`, `etDeficitMm` and `etDeficitFactor` sit in the field block (`observe-views.ts:3256-3280`) and no frontend reads them.
- Harvest moisture is published under `explain.qualitySplit.moisturePct` (`observe-views.ts:2722`) while `harvestReadiness` searches only top-level and stand keys (`crop-plan.ts:305-317`), so the readiness card can say "No moisture" when a moisture estimate exists.
- The harvest work-window code is not shown for fields: only the spray window is projected (`observe-views.ts:3123-3137`), so "harvest is closing" has no chip.
- The crop desk's bin strip omits the mycotoxin index and days held that the storage desk has (`protocol.ts:838-858`), and it does not show spoilage to date.
- The N gauge shows a number against the field maximum, not sufficiency against corn's 148 lb/ac reference (`corn.json` `nitrogen_reference_lb_ac`), so a student cannot tell "enough" from "more than the neighbour".
- There is no corn empty state; the crop catalog is a generic grid (`crop-desk.tsx:842-862`) and the plant action is a generic form with no window or frost preview.
- Continuous-corn pressure is a one-line hint and a rotation badge (`crop-plan.ts:216-247`), not a priced next-season penalty the student can see.

## Proposed UX

- **Entry:** Crops desk -> Corn field card -> Field page. One page per selected field; the desk keeps the catalog and rotation cards but the field page owns the season story.
- **Field header:** crop and stage ribbon (V6, VT, R1, R6) with GDD "1,180 / 1,425", stand fraction against 0.955, soil moisture, N sufficiency chip, weed pressure and compaction. Every number has a unit; the ribbon is text + shape, not colour alone.
- **Planting card (before planting):** a horizontal window bar with the Apr 15-Jun 5 window and the Apr 25-May 20 optimum, the soil-temperature gate, the frost outlook band and the projected date factor labelled `Estimate`. The Plant button opens the form with the field and a warning when the date is late.
- **Tassel card (R1):** water-stress band with Ky, ET deficit in mm, hot days against the 30 °C ceiling, and `Irrigate` / `Side-dress N` verbs with cost and the late-application caveat. The estimate is labelled; the settled yield is not shown here.
- **Harvest card:** estimated moisture against the safe-storage line, shatter and lodging risk, the Sep 20-Nov 10 window and the required horizon, and `Harvest` / `Dry` / `Aerate` verbs. The estimate is replaced by the settled ticket when the lot settles.
- **Grain bin page:** per lot, moisture, the safe-storage line, mycotoxin risk index, heat risk, days held, spoilage to date, and `Aerate` / `Dry` / `Blend` / `Dispose`.
- **Sale gate:** the 460¢/bu quote, grade, moisture discount, any refusal code with the release action, and the estimate/settled distinction.
- **History tab:** a cause-tagged season timeline ("planted late - date factor 0.92", "frost at VT - stand -18%", "binned at 17.4% - 9 days warm") so the student can reconstruct the year.
- **Primary flow:** Corn card -> field -> planting card shows a late date in amber -> Plant with the factor estimate -> tassel card warns at R1 -> irrigate -> harvest card shows high moisture -> dry -> sell with the discount -> history names each cause.

## Data and server needs

- Project the planting window, optimum and late tiers into the field context, reusing `plantingWindowsForCrop` (`work-order-planning.ts:181-330`) instead of only the deadline kind.
- Surface the already-published stand readouts: `standGddAccrued`, `gddFraction`, `waterStressKyStage`, `floweringHotDays`, `predictedFloweringDay`, `etDeficitMm`, `frostDamagePct`, `hailDamagePct` and the `explain` block (`observe-views.ts:2768-2820,3150-3280`).
- Expose the harvest work-window code and the harvest horizon beside the spray window (`observe-views.ts:3123-3137`).
- Publish stand fraction and target plants per acre (`targetPlantsPerAcre` is already in the stand block, `observe-views.ts:3230-3240`).
- Make `harvestReadiness` read `explain.qualitySplit.moisturePct` and label the source (`crop-plan.ts:292-351`; `observe-views.ts:2722`).
- Add the bin's mycotoxin index, days held and spoilage to the crop-desk bin strip from the storage projection (`protocol.ts:838-858`).
- Keep grade, moisture discount and settlement engine-owned; the UI reconciles the ticket and never mints a price (`theories/juice-theory.md` §4 principle 9).

## Accessibility

- Keyboard path: Crops desk -> field card -> tab (Season, Stress, Harvest, Bins, Sale, History) -> action -> Review -> Do it.
- Stage, stress, frost, N and mycotoxin are icon + text, never colour alone.
- Numbers carry units (bu/ac, %, lb/ac, ¢/bu, bu, mm, °C) in `tabular-nums`; estimates carry a text badge and settled values a `Settled` stamp.
- Reduced motion: the stage ribbon and gauges freeze; sound is opt-in and never the only channel.
- Plain copy for tassel, silking, shatter, lodging and mycotoxin, each with a first-use glossary entry.

## Player mental model and learnability

- **Prerequisites:** corn needs heat, water, nitrogen and a harvest before frost; grain above safe moisture spoils.
- **Likely misconception:** "a green field is a healthy field." The header separates canopy stage from stand, water and N stress so the invisible limits are visible.
- **First success:** planting inside the optimum window and watching the stand come up clean.
- **Teaching order:** plant window -> scout and spray -> tassel water and N -> harvest moisture -> drying and storage -> sale and refusal -> continuous-corn legacy.
- **Safe practice:** Practice mode with a fixed seed; planting and spraying are previewed, and a bad lot can be fed or disposed of instead of sold.

## Usability risks

- **A late planting looks fine until frost** - prevention: the planting card shows the date factor and frost band before commit; recovery: replant or accept, with both costs shown.
- **Wet grain is binned as if dry** - prevention: the bin entry check reads safe-storage moisture and shows the gap; recovery: dry or aerate, keeping the spoiled share visible.
- **A mycotoxin refusal is read as a UI bug** - prevention: the sale gate names the test, the threshold and the release path; recovery: the history tab shows the lot's whole chain.
- **Trust risk: a projected yield is trusted as final** - prevention: estimates carry a label and a distinct style; recovery: the settled harvest value replaces it with a visible `Settled` stamp.

## Emotional experience and pacing

- **Before:** ownership and quiet optimism - the field is an investment.
- **During:** attention at tassel and harvest, with a knot when the forecast turns.
- **After:** relief for a clean lot, sober acceptance for a discounted one.
- **Peak and ending:** the peak is the first sight of the settled harvest ticket; the ending is the December bin review. Remove shame without removing weight - the UI teaches, it does not scold.

## Juice and feedback moments

- **Stand emerges** (level 2): rows fill in over a beat with the stand fraction counting to the settled value; reduced motion: final rows; sound: a soft rustle, opt-in.
- **Harvest ticket settles** (level 3): bushels, moisture discount and grade land on one ticket, ending exactly on the settled values; reduced motion: final ticket; sound: a short mechanical thrum, opt-in.
- **Bin heat warning** (level 2): a calm amber card with the moisture gap and the aeration action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the yield-factor math should a student see before it becomes a spreadsheet?
- Should a refused lot stay in the bin view or move to a dedicated problem-lot queue?
- Does the continuous-corn penalty teach rotation better as a next-season forecast or as a settled bill?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A late planting shows frost risk and the date factor before commit.
- [ ] Water and N stress at tassel are visible before yield is lost.
- [ ] A wet lot shows moisture, heat and spoilage before the sale, not only after.
- [ ] Every outlet consumes the same grade, moisture and mycotoxin truth.
- [ ] A recovery is charged once and leaves residual damage on the record.
- [ ] Weed seedbank, compaction and the continuous-corn penalty survive the year boundary and are visible.

## Core dependencies (out of scope)

- The GDD, stress, frost and disease models are engine calibration; the UI displays them and never recomputes them.
- Moisture discounts, grade bands and mycotoxin thresholds are catalog and engine truth.
- Settlement, bin spoilage and NAV are engine settlement; the UI reconciles the ticket but never mints a price.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The planting window is the prompt's centrepiece and the Guided UI never shows it. The optimum, the late tiers and the frost outlook exist in `CALIBRATED_PLANTING_WINDOWS` (`timing-curves.ts:308-335`) and the planting deadline (`work-order-planning.ts:304-350`), but the deadlines tab prints only the kind and days left (`journal-panel.tsx:364-390`).
  - The field card shows GDD as a percent (`crop-plan.ts:111-119`) instead of "1,180 / 1,425 GDD", and the "Days to next phase" chip is a UI-derived estimate from `daysToMaturity` and fixed stage bounds (`crop-desk.tsx:100-118`) with no estimate label.
  - Tassel stress is published and unread: `waterStressKyStage`, `floweringHotDays`, `predictedFloweringDay`, `etDeficitMm` and `etDeficitFactor` sit in the field block (`observe-views.ts:3256-3280`) and no frontend reads them.
  - Harvest moisture is published under `explain.qualitySplit.moisturePct` (`observe-views.ts:2722`) while `harvestReadiness` searches only top-level and stand keys (`crop-plan.ts:305-317`), so the readiness card can say "No moisture" when a moisture estimate exists.
  - The harvest work-window code is not shown for fields: only the spray window is projected (`observe-views.ts:3123-3137`), so "harvest is closing" has no chip.
  - The crop desk's bin strip omits the mycotoxin index and days held that the storage desk has (`protocol.ts:838-858`), and it does not show spoilage to date.
  - The N gauge shows a number against the field maximum, not sufficiency against corn's 148 lb/ac reference (`corn.json` `nitrogen_reference_lb_ac`), so a student cannot tell "enough" from "more than the neighbour".
  - There is no corn empty state; the crop catalog is a generic grid (`crop-desk.tsx:842-862`) and the plant action is a generic form with no window or frost preview.
  - Continuous-corn pressure is a one-line hint and a rotation badge (`crop-plan.ts:216-247`), not a priced next-season penalty the student can see.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
