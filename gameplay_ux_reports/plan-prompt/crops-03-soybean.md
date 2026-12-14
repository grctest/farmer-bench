# Soybeans - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-03-soybean.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - rotation history and the engine's rotation verdict are the strongest crop teaching in the dashboard, but the legume credit is a one-line hint with no ledger, and the pollination note, shatter warning and specialty channels do not exist in the UI.

## What the prompt asks for

- Teach the legume idea concretely: soybeans leave nitrogen and a quality bonus for the next crop, shown where it is earned and where it is spent.
- Make light pollination dependence legible at flowering without hiding it as a penalty.
- Show the soybean-specific harvest dangers: late shatter, wet-autumn sprouting and cracked seed.
- Make the 70 bu/ac ceiling and the high 1,150¢/bu price feel like a different economic shape from corn.
- Reward good rotation and punish soybean-after-soybean with a visible cause and a suggested break crop.
- Provide a soybean guide, rotation-memory panel, Field card, harvest readiness panel, lot card, specialty-channel market desk and empty states.
- Keep low starter N explained as intentional rather than as a missing fertilizer line.
- Warn before a bloom-time spray beside hives, and explain any pollination loss afterwards.
- Carry the N credit into next season's field plan so the payoff is observable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the soybean guide | partial | partial | no | The `Crop guide` card shows only name, category, maturity, seed rate and stand life (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); the crop projection carries nothing else (`observation.ts:1150-1167`). |
| Plan a rotation with a bonus preview | partial | partial | no | `rotationHint` shows the previous crop plus "continuous-crop penalty risk" or "legume N credit possible" (`crop-plan.ts:216-247`); field history shows the engine rotation verdict, penalty factor and first reason (`crop-desk.tsx:1039-1067`, `observation.ts:981-1022`). |
| Plant with the May 10 - Jun 25 window | partial | partial | no | The `Guided season` wizard previews field, acres, stage, soil temp and water with gate warnings (`crop-season-wizard.tsx:34-82`, `season-plan.ts:44-93`); no crop window or inoculant control. |
| Flowering pollination chip and spray warning | partial | partial | no | `pollinationPct` exists in the field explain block (`observe.ts:856-858`); the pest triage wizard adds a bloom/hive note (`pest-triage-wizard.tsx:186-202`); `fieldStress` has no pollination chip (`crop-plan.ts:71-174`). |
| Harvest moisture and shatter preview | partial | partial | no | Generic readiness with a 15% gate (`crop-plan.ts:292-351`); the settled quality split exposes moisture, test weight and damage (`observe.ts:850-854`); no pre-harvest shatter estimate. |
| Store dry with a spoilage clock | partial | partial | no | Bin strip with moisture/heating badges (`crop-plan.ts:391-425`); the storage lot passport carries grade, storability, wet-holding hours and mycotoxin risk (`protocol.ts:838-858`, `storage-desk.tsx:364-440`). |
| Sell through specialty channels | partial | partial | no | The price board and contracts are rendered (`market-desk.tsx:606-640`, `market-desk.tsx:707`), and buyer terms are typed (`protocol.ts:800-804`); no food-grade/high-oleic card or identity gates. |
| See the N credit carried to next season | no | no | no | The only mention is the hint string in `crop-plan.ts:244`; `fieldHistoryView` publishes crop history but no credit (`observation.ts:981-1022`), and the season recap has no rotation line (`season-recap.ts:295-304`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- The legume credit is a phrase, not a number: no lb/ac N credit, no "next year" destination, no field-plan line that shows it being spent.
- The rotation verdict is buried in tiny 10px text under a field condition card (`crop-desk.tsx:1048-1067`); its advice, interval years and consecutive-year count are projected (`observation.ts:994-1013`) but never shown.
- No flowering surface: stage and GDD chips exist, but the pollination percentage and the hive context are not rendered on the Field card.
- Harvest readiness is one generic 15% gate for every crop; soybean's 13% market band, 11-13% storage band, 18% severe warning and late-shatter loss are not modeled in the UI.
- No starter-N explanation: the planting form cannot say "low N is intentional" or show the credit as a separate preview line.
- No specialty channel UI: protein/oil gates, cleanout, off-type and premium are absent from the market desk even though contracts are listed.
- No crop-specific empty state: the Crop desk says "No crops in the catalog" rather than offering a "why rotate?" lesson.
- The season recap counts decisions by category but never shows whether the rotation paid off (`season-recap.ts:234-292`).

## Proposed UX

- **Soybean guide** dialog from the Crop desk: season ribbon (window, stages), a "this year → next year" legume-credit diagram, a pollination note, a shatter warning, and the seed-rate/60 lb/bu profile card.
- **Rotation memory panel** replacing the tiny hint line: a before/after card ("Soybeans here last year → +2% quality and 40 lb/ac N credit for the next crop; soybeans again → pathogen pressure up"), using the same visual language on the Field card, the planting dialog and the season recap.
- **Field card** additions: a pollination chip at flowering (with the hive count when an apiary exists), a shatter-risk chip once pods mature, and a stress-chip ordering that keeps agronomy ahead of routine rain.
- **Harvest panel**: moisture against the market and storage bands, a severe warning at 18%, a 0.5 bu/ac shatter warning for late harvest, a drydown forecast, and "harvest now vs wait for price" with both risks.
- **Planting dialog**: starter-N line labeled "low by design - legume", the credit as a separate preview line, the inoculant toggle and the pollination flag.
- **Market desk**: a commodity column beside a food-grade/high-oleic card that lists protein, oil and cleanout thresholds and shows which gates the selected lot meets.
- **Lot card**: test weight (60 lb/bu), moisture, grade, cracked-seed dockage and the carried N credit.
- Primary flow: spring plan board rotation suggestion → plant soybean after corn → flowering chip → harvest panel with shatter risk → store dry → sell spot or specialty → next season's plan shows the credit.

## Data and server needs

- The field projection already publishes nitrate, ammonium and active organic N (`observe-views.ts:2829-2833`); add a typed `LegumeCreditView` (lb/ac, next-crop target, quality bonus) to `CropDeskView` (`protocol.ts:964-966`).
- Extend the crop projection (`observation.ts:1150-1167`) with planting window, harvest bands, test-weight profile and channel eligibility.
- Add `PollinationView` (percent, hive proximity) from the existing explain block (`observe.ts:856-858`) and a shatter estimate to the harvest preview.
- Specialty channel identity gates belong in the sales desk projection (`SalesDeskView`, `protocol.ts:800-804`); the contract terms type exists but has no per-crop gate fields.
- Field history already carries `yieldPerAcre` per season (`protocol.ts:1063-1067`) - use it for the rotation payoff line instead of adding a new engine call.

## Accessibility

- The rotation diagram has a text equivalent and reads as a list ("last year soybean → next year corn: 40 lb/ac N credit, +2% quality").
- Pollination and shatter warnings pair color with an icon and wording, never color alone.
- Channel tables sort by net price and announce the unit for every number.
- Reduced motion turns the rotation arrow into a static before/after card; the N-credit number is still announced.

## Player mental model and learnability

- **Prerequisites:** the student has planted corn, can read a rotation view, and knows a lot card carries moisture and grade.
- **Likely misconception:** the legume credit is free nitrogen now. The rotation memory panel must draw it as a next-crop credit, with "this year → next year" and units, not as a this-season fertilizer saving.
- **First success:** plant soybeans after corn, see the low starter N explained as intentional, and find the N-credit line in next season's field plan after the sale.
- **Teaching order:** what a legume does, low starter N, the carried credit, pollination at flowering, harvest moisture and shatter, specialty channels, then rotation pressure.
- **Safe practice:** the "why rotate?" empty-state lesson and the rotation preview let the student try a two-year plan before committing seed.

## Usability risks

- **Reading low starter N as a missing fertilizer line** - prevention: the dialog labels it intentional and previews the credit separately; recovery: the guide's legume explainer opens from the same line.
- **Spraying at flowering with hives nearby** - prevention: the bee-hazard note appears before confirmation; recovery: a pollination-impact journal line explains any loss.
- **Harvesting past the shatter threshold** - prevention: the 0.5 bu/ac warning sits on the harvest panel; recovery: "harvest now" versus "wait for price" shows both risks.
- **Assuming a specialty premium is banked** - prevention: the card lists protein, oil and cleanout gates; recovery: a failed contract shows the reason and the spot fallback together.

## Emotional experience and pacing

- **Before:** the satisfying puzzle of "what follows what?".
- **During:** quiet attention at flowering, then a tightening decision as pods mature and the weather turns wet.
- **After:** the click of seeing the credit land in next season's plan - the rotation promise kept.
- **Peak and ending:** the lot card carrying the N credit is the peak; next spring's rotation view is the ending. Remove the feeling that soybean is just "corn's cheap cousin".

## Juice and feedback moments

- **Rotation diagram** (level 2): the "this year → next year" arrow draws the credit from the soybean field to the corn field; reduced motion: static before/after card; sound: none.
- **Pollination chip** (level 1): the chip appears at flowering with a short note; reduced motion: same; sound: none.
- **N-credit carried** (level 3, milestone): after the sale the credit line slots into next season's plan with a small ledger roll that ends on the exact number; reduced motion: the number appears highlighted; sound: opt-in soft chime.
- **Manual and AI cockpit:** level 1 maximum - the credit appears as one number change in the log or form; no celebration.

## Open questions

- Is the 40 lb/ac N credit legible as a number, or does it need a "bags of fertilizer saved" translation?
- Does the shatter warning arrive early enough to be a decision rather than a post-mortem?
- How many soybean-after-soybean seasons before pathogen pressure visibly hurts a student who ignores the hint?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain what the legume credit is and where it went after one soybean season.
- [ ] The planting dialog shows low starter N, the credit and the pollination flag before commitment.
- [ ] Shatter and moisture losses appear as bushels and dollars on the harvest and sale screens.
- [ ] A specialty soybean lot only earns its premium after its identity gates are shown as met.
- [ ] Consecutive soybean plantings visibly raise pathogen pressure.
- [ ] The next season's field plan displays the carried N credit.

## Core dependencies (out of scope)

- The actual nitrogen-credit accounting, rotation quality bonus and pathogen pressure in the engine.
- Pollination modeling for a light-dependent crop.
- The calibrated drydown/equilibrium-moisture model and the 60 lb/bu oilseed profile.
- Specialty buyer terms and protein/oil thresholds in the catalog.
- The market price simulation.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - field risk chips
- **Still open** (this report's own Gaps):
  - The legume credit is a phrase, not a number: no lb/ac N credit, no "next year" destination, no field-plan line that shows it being spent. - still open
  - The rotation verdict is buried in tiny 10px text under a field condition card (`crop-desk.tsx:1048-1067`); its advice, interval years and consecutive-year count are projected (`observation.ts:994-1013`) but never shown. - still open
  - No flowering surface: stage and GDD chips exist, but the pollination percentage and the hive context are not rendered on the Field card. - still open
  - Harvest readiness is one generic 15% gate for every crop; soybean's 13% market band, 11-13% storage band, 18% severe warning and late-shatter loss are not modeled in the UI. - still open
  - No starter-N explanation: the planting form cannot say "low N is intentional" or show the credit as a separate preview line. - still open
  - No specialty channel UI: protein/oil gates, cleanout, off-type and premium are absent from the market desk even though contracts are listed. - still open
  - No crop-specific empty state: the Crop desk says "No crops in the catalog" rather than offering a "why rotate?" lesson. - still open
  - The season recap counts decisions by category but never shows whether the rotation paid off (`season-recap.ts:234-292`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
