# Weeding and stone removal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/13-weeding-and-stone-removal.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the stone and weed pass planner is one of the strongest guided surfaces, with a load-versus-ceiling meter, a 3 ac/h time cost, go/wait refusals and crop-injury warnings, but it shows neither the weed bank behind the stage nor the compaction cost of a wet pass, and implement wear, calibration and harvest dockage are not connected to it.

## What the prompt asks for

- The baseline: stone picker, mechanical weeder and row hoe with condition, hours, service, depth calibration and tractor pairing; field stone load, weed seedbank and stage, soil compaction and moisture; crop stage.
- The named limits: all three need a 75 hp tractor; 2.4 m at 3 ac/h for the stone picker, 6.1 m for the weeder and row hoe; T1 mount and acquisition cost.
- First effects: a skipped pass raises the weed stage, a wet pass adds compaction, a stone load rises on the field card, a tine breaks.
- Compounding: weed seed return, stone bruise dockage, compaction, wear, breakdown hazard and missed-window debt, found again after the year boundary.
- The spread: stones into the harvester, weeds into adjacent fields, compaction into the next crop, a broken implement consuming the shared tractor and crew.
- First warnings with cause, ids, deadline and action: weed stage rising, stone load high, wet or frozen soil, calibration overdue, tine strike.
- Recovery at a real cost: calibrate, re-pass, treatment charge, repair with parts, hire or replace.
- Buyer consequences: downgraded crop discounted at every outlet, a damaged implement selling low; one reconciliation of treatments, repairs, crop sales and NAV.
- Guided surfaces: implement tiles, field-care planner, field ground card, crop-stage strip, repair shop and weed alert card.
- Manual field-work and machinery groups with implement and field pickers and a depth/timing form.
- AI cockpit: the pass call, seedbank and stone deltas, and any refused pass with its code.
- Accessibility and learnability: icon-plus-text stage/stone/compaction, seeds/m², kg stones/ha, % compaction, acres and $, reduced motion, plain-language tooltips, and safe practice.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stone survey with load versus ceiling and verdict | yes | partial | partial | `field-pass-planner.tsx:53-114`; `field-ops-plan.ts:35-79` |
| Stone-pass time cost at 3 ac/h | yes | no | no | `field-ops-plan.ts:52-55`; shown at `field-pass-planner.tsx:79-83` |
| After-pass stone and bruise risk | yes | no | no | `field-pass-planner.tsx:95-102` |
| Weed window with stage, pressure and band | yes | partial | partial | `field-pass-planner.tsx:116-171`; `field-ops-plan.ts:127-149` |
| Plain refusal for broadcast, late or zero-pressure hoe | yes | partial | partial | `field-ops-plan.ts:137-149` |
| Crop-injury warning before a pass | yes | partial | partial | `field-ops-plan.ts:151-156`; shown `field-pass-planner.tsx:145-149` |
| Weed bank and multi-season return | partial | no | no | stage band only (`observe-views.ts:2940-2959`); the raw seedbank is deliberately withheld (`:2956`) |
| Wet-ground compaction risk before a pass | no | no | no | `compaction` is published (`observe-views.ts:2820-2822`) but the planner never reads it |
| Implement condition, hours, service and calibration chip | partial | partial | no | calibration table only inside the machine dossier (`equipment-desk.tsx:979-1039`) |
| Tractor pairing and power gate | partial | partial | no | `machine-plan.ts:42-112`; `equipment-desk.tsx:809-848` |
| Tine strike, breakdown and repair downtime | partial | partial | no | repair quote (`equipment-desk.tsx:1041-1073`); no tine-strike card |
| Stone load traced to harvest bruise dockage | no | no | no | engine computes it (`crop-completion-harvest.ts:693-709`); no dashboard surface |
| Weeder pass hours, fuel and cost estimate | no | no | no | only the stone survey has hours (`field-ops-plan.ts:52-55`) |
| Treatment action from the weed row | partial | yes | partial | `spray` action (`action-catalog.ts:105-114`); the planner offers only Weeder and Row hoe (`field-pass-planner.tsx:150-168`) |
| Empty state that teaches the first purchase | partial | no | no | "No stone survey, weed window or cover-mix credit reported." (`field-pass-planner.tsx:224-230`) |

Legend: yes = the surface shows it with real values today; partial = only some values, a generic list or a raw record; no = absent. Evidence cites the current dashboard module and line.

## Gaps

- The weed row shows the stage band but not the bank behind it. The observation deliberately publishes a bounded stage band (`weedStage`, `weedPressure`) and never the raw seedbank (`observe-views.ts:2940-2959`), yet the prompt's core lesson is that one pass is a deposit, not a cure. The UI has no projected return, no multi-season trend and no copy explaining the withholding.
- No compaction risk before a pass. The field observation publishes `compaction` (`observe-views.ts:2820-2822`), and the engine raises it sharply on a wet pass (`crop-operations.ts:454-466`, `1823-1944`), but `WeedRow` shows no moisture chip, no wet-ground warning and no compaction cost (`field-pass-planner.tsx:116-171`).
- The row-hoe button is disabled only when the crop is not a row crop (`field-pass-planner.tsx:159-166`); a high injury risk or a late band still leaves it clickable, so the warning can be ignored.
- No implement tile: condition, hours, service, calibration and tractor pairing are never shown beside the pass they affect. Calibration lives three levels away in the Equipment machine dossier (`equipment-desk.tsx:979-1039`), while depth calibration feeds the pass (`crop-operations.ts:1855-1857`).
- No hours, fuel or cost estimate for a weed pass, and no cost at all in the planner; only the stone survey computes hours (`field-ops-plan.ts:52-55`).
- No tine-strike or breakdown card, and the repair quote does not say which field passes it blocks (`equipment-desk.tsx:1041-1073`).
- Stone load never reaches the harvester story in the UI. The engine applies stone damage and bruise dockage at harvest (`crop-completion-harvest.ts:269-311`, `693-709`), but harvest readiness in `crop-desk.tsx` does not name stones as a cause.
- No treatment action from the weed row even though `spray` exists in the catalog (`action-catalog.ts:105-114`); a farmer with a late band is told to "terminate chemically" but has no button (`field-ops-plan.ts:145-148`).
- No multi-season resistance or seed-return history; the cover-mix credit is shown (`field-pass-planner.tsx:173-199`) but not connected to the weed bank.
- The empty state does not teach the first purchase the prompt asks for ("Buy a mechanical weeder and a 75 hp tractor").

## Proposed UX

- Rename the card **Field care** and keep it in the Crops desk, one row per field, with a small implement strip above: `Weeder W-1 · condition 62% · 4.2 h · service in 3 d · depth calibrated 12 d ago · paired with T-2 (96 hp)`; each chip opens the machine dossier.
- **Weed row:** stage band chip, a two-layer bar `current weeds` versus `bank`, pressure, and - when the engine publishes a projection - `Next season if skipped: higher return`. Copy: "This band is the bank, not just today's weeds; a pass lowers the return, it does not empty the bank." Moisture chip (`dry`, `wet`, `frozen`) with `This pass would add compaction: 0.42 -> 0.57` as a labelled estimate.
- **Go/wait verdict:** one line with a reason and a colour-independent label - `Go`, `Wait for dry soil`, `Too late - terminate instead`, `No row crop - use the weeder`. High injury risk turns the row-hoe button into a confirm with the percentage.
- **Buttons:** `Weeder`, `Row hoe`, `Treat weeds`, `Calibrate`; each opens a preview with acres, hours, fuel, expected control or removal, compaction risk and cost, all labelled estimate, then the existing action form.
- **Stone row:** keep the meter, hours and after-pass risk; add `Harvest exposure: bruise risk 12% now, 4% after a pass` and a link to the harvest readiness card, so the stone load and dockage are one story.
- **Confirm and settle:** after the pass, the row updates to the settled stage/stone band and the journal line names the field, the implement and the change; the weed alert card only appears when the stage rose.
- **Progressive disclosure:** implement strip -> field rows -> `All field-care records`; the repair shop stays one button away, not another panel.

## Data and server needs

- Read the published field `compaction` (`observe-views.ts:2820-2822`) and the wet-pass uplift inputs from the same engine function (`crop-operations.ts:454-466`); do not recompute a private model.
- Expose the stone bruise dockage that harvest already computes (`crop-completion-harvest.ts:693-709`) on the field or harvest-readiness projection, with the stone load that caused it.
- Publish a bounded seed-return projection (or an explicit "withheld: bank is not shown") rather than the raw seedbank, consistent with the deliberate withholding at `observe-views.ts:2956`.
- Add implement rows to the field-care projection: condition, hours, service due, calibration stamps and tractor pairing, taken from the machine view already sent to the client (`protocol.ts` machine fields; `machine-dossier.ts:730-756`).
- Surface `nextEnablingTool` from the weed control block (`observe-views.ts:2965-2969`) as the button label.
- Add guided catalog entries for `calibrate` and the treatment path; `stone-pick`, `weed-weeder` and `weed-hoe` already exist (`action-catalog.ts:63-95`).
- Keep redaction; field and machine ids are not seed-bearing.

## Accessibility

- Keyboard path: Crops tab -> Field care -> field row -> pass button -> preview -> form; focus returns to the row.
- Stage, stone, compaction and moisture are icon plus text plus number; the injury warning is text, not amber colour alone (`field-pass-planner.tsx:146`).
- Units: seeds/m² (or the published band), kg stones/ha, % compaction, acres, hours and $ with tabular figures.
- Reduced motion: field strips settle instantly and a tine strike does not shake the row.
- Tooltips for seedbank, stone bruise, inter-row, resistance and compaction; none of these terms is in `glossary.ts` today.

## Player mental model and learnability

- **Prerequisites:** weeds multiply if they seed; stones damage machines and crops; wet soil compacts; a pass must be timed to the crop.
- **Likely misconception:** "one pass solves weeds." The two-layer bar must show the bank as a bank that pays out over years, so one pass reads as a deposit, not a cure.
- **First success:** a timely weed pass that visibly lowers the stage and the return.
- **Teaching order:** stage and timing -> depth and calibration -> stones -> compaction -> bank over seasons -> resistance.
- **Safe practice:** practice mode; passes are previewed; treatment and repair are quoted.

## Usability risks

- **A pass is run at the wrong stage** - prevention: the go/wait verdict and stage chip sit on the row; recovery: crop injury is shown on the field card after the pass.
- **The stage band is mistaken for the visible weeds** - prevention: the row separates current weeds from the bank and explains the withheld value; recovery: the projection shows when it pays down.
- **A wet pass is completed as if dry** - prevention: moisture and compaction risk are shown before commit; recovery: the compaction stays on the field and the next dry pass is offered.
- **Stone damage surprises at harvest** - prevention: the stone band and bruise risk are on the field from day one; recovery: the harvester dockage names the stone load.

## Emotional experience and pacing

- **Before:** a practical, grounded mood - a field, a tool, a decision.
- **During:** the steady rhythm of a good pass; a wince at a strike or a wrong stage.
- **After:** quiet satisfaction at a cleaner field, or a lesson learned from a seeded weed.
- **Peak and ending:** the peak is a clean, timely pass on dry ground; the ending is next season's bank. Remove tedium: the pass is one clear decision, not a spreadsheet.

## Juice and feedback moments

- **Weed pass completes** (level 2): the stage chip drops and the field strip clears to the settled return; reduced motion: final strip; sound: a soft tine rustle, opt-in.
- **Stone load cleared** (level 2): the stone band falls and the harvest-risk chip dims; reduced motion: final band; sound: a clatter into the hopper, opt-in.
- **Crop injury** (level 2): the row holds an amber injury note naming the stage that caused it; reduced motion: static note; sound: none.
- **Calibration overdue** (level 1): a quiet chip with the days since the stamp; no animation, no sound.

## Open questions

- Should the weed bank be a number, a band, or a species list?
- How many seasons should the player see before weed pressure feels real?
- Is row-hoe crop injury too punishing for a first pass, or the right lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field row shows the stone load and the weed bank band before the first pass.
- [ ] Wrong-stage and wet-ground passes show their consequences before commit.
- [ ] Seed return from a seeded weed persists into the next season.
- [ ] A stone load is traceable to harvest bruise dockage.
- [ ] Implement wear, repair and crop sales reconcile once in the ledger.

## Core dependencies (out of scope)

- Seedbank advance, weed stage, stone damage, bruise dockage, compaction and crop injury are engine models; the UI displays them.
- Calibration stamps, implement condition and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The weed row shows the stage band but not the bank behind it. The observation deliberately publishes a bounded stage band (`weedStage`, `weedPressure`) and never the raw seedbank (`observe-views.ts:2940-2959`), yet the prompt's core lesson is that one pass is a deposit, not a cure. The UI has no projected return, no multi-season trend and no copy explaining the withholding.
  - No compaction risk before a pass. The field observation publishes `compaction` (`observe-views.ts:2820-2822`), and the engine raises it sharply on a wet pass (`crop-operations.ts:454-466`, `1823-1944`), but `WeedRow` shows no moisture chip, no wet-ground warning and no compaction cost (`field-pass-planner.tsx:116-171`).
  - The row-hoe button is disabled only when the crop is not a row crop (`field-pass-planner.tsx:159-166`); a high injury risk or a late band still leaves it clickable, so the warning can be ignored.
  - No implement tile: condition, hours, service, calibration and tractor pairing are never shown beside the pass they affect. Calibration lives three levels away in the Equipment machine dossier (`equipment-desk.tsx:979-1039`), while depth calibration feeds the pass (`crop-operations.ts:1855-1857`).
  - No hours, fuel or cost estimate for a weed pass, and no cost at all in the planner; only the stone survey computes hours (`field-ops-plan.ts:52-55`).
  - No tine-strike or breakdown card, and the repair quote does not say which field passes it blocks (`equipment-desk.tsx:1041-1073`).
  - Stone load never reaches the harvester story in the UI. The engine applies stone damage and bruise dockage at harvest (`crop-completion-harvest.ts:269-311`, `693-709`), but harvest readiness in `crop-desk.tsx` does not name stones as a cause.
  - No treatment action from the weed row even though `spray` exists in the catalog (`action-catalog.ts:105-114`); a farmer with a late band is told to "terminate chemically" but has no button (`field-ops-plan.ts:145-148`).
  - No multi-season resistance or seed-return history; the cover-mix credit is shown (`field-pass-planner.tsx:173-199`) but not connected to the weed bank.
  - The empty state does not teach the first purchase the prompt asks for ("Buy a mechanical weeder and a 75 hp tractor").
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
