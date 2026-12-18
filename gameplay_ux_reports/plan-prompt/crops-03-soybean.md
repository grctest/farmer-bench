# Soybeans - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/crops-03-soybean.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported, with no old gap closed: the engine really banks a 40 lb/ac legume credit at soybean harvest (`crop-completion-harvest.ts:837-863`), the Crop desk shows a rotation verdict with reasons and an advice line (`crop-desk.tsx:1925-2031`), and the nutrient check prints `legume 40` beside residue and organic matter (`crop-desk.tsx:892-895`) - but the credit is still a present-tense number, never next-season value, and the tool itself says the legume N ledger is not published (`crop-desk.tsx:2027-2031`). The flowering pollination note, shatter warning before harvest and 60 lb/bu lot identity that make soybean feel different from corn remain scattered record details: pollination is a chip only once a factor or hive hazard exists (`crop-plan.ts:286-299`), the shatter curve is calibrated (`calibrated-weather.ts:505-509`, `:562-571`) but the readiness card never shows it (`crop-plan.ts:780-934`), and the sale wizard's lot list shows only grade and net quote (`grain-sale-wizard.tsx:188-210`). The empty state is still the catalog message (`crop-desk.tsx:1673`), and the AI cockpit is still a generic job launcher plus log/timeline (`AIScreen.tsx:626-644`, `live-output.tsx:72-170`).

## What the prompt asks for

- Teach the legume idea concretely: soybeans leave nitrogen and a quality bonus for the next crop, shown where earned and where spent.
- Make the light pollination dependence legible at flowering without turning it into a hidden penalty.
- Show the soybean-specific harvest dangers: late shatter, wet-autumn sprouting and cracked seed.
- Make the 70 bu/ac ceiling and the high 1,150¢/bu price feel like a different economic shape from corn.
- Reward good rotation and make soybean-after-soybean visibly costly.
- Guided Farm: a spring rotation suggestion, the Field card at flowering and harvest, a Today shatter-risk day, and Market food-grade/high-oleic channels.
- Manual: crop guide, rotation-memory panel, Field drawer and plant/inoculate/scout/spray/harvest/store/sell forms.
- An AI cockpit Soybean job card with stand stage, pollination status, the N-credit ledger line and rotation reasoning.
- A planting receipt and deal block that separate next season's credit from this season's cash.
- Accessibility: a text-equivalent rotation diagram, icon-plus-text warnings, unit-bearing channel tables, and a keyboard-reachable N-credit line.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soybean guide with a legume explainer | partial | partial | no | The crop guide prints name, category, maturity, seed rate and stand life only (`crop-desk.tsx:1698-1733`, `crop-plan.ts:572-608`); the glossary defines rotation and legume N in one sentence (`glossary.ts:59-63`) |
| Rotation planner and memory panel | partial | partial | no | Rotation hint with "soybean banked legume N in the soil" (`crop-plan.ts:516-557`, note `:550-552`); rotation verdict, consecutive years and reasons (`crop-desk.tsx:1894-1911`, `:1925-2031`); the guided season repeats the verdict (`season-plan.ts:163-183`); no before/after credit card |
| Low starter N marked intentional at planting | no | no | no | The plant action is generic (`action-catalog.ts:159-171`); there is no plant case in the deal block (`action-summary.ts:445-484`) |
| N credit carried to next season's plan | partial | partial | no | The engine banks the credit at harvest (`crop-completion-harvest.ts:837-863`) and publishes it in details (`:1546-1549`); nutrient credits print legume lb/ac (`crop-desk.tsx:892-895`); the rotation timeline explicitly says the legume N credit ledger is not published (`crop-desk.tsx:2027-2031`); the season recap repeats nutrition evidence in its input rows (`season-recap.ts:456-500`) |
| Pollination note at flowering | partial | partial | no | The pollination risk chip appears only when a factor or hive hazard exists (`crop-plan.ts:286-299`); soybean sensitivity is in the effect map (`bees.ts:608-645`, soybean `:622`) and required hives come from `:642-645`; the stage bar has a flowering band (`growth-stage.ts:36-40`); no flowering copy or hive advisory |
| Bee-hazard spray warning | partial | partial | no | `bloomSprayHiveRisk` is modeled (`bees.ts:657-668`) and surfaces as a chip (`crop-plan.ts:288-298`); the spray form is generic, so no warning precedes confirmation |
| Shatter, moisture and cracked seed at harvest | partial | partial | no | The calibrated soybean shatter curve exists (`calibrated-weather.ts:505-509`, `:562-571`) and the factor is applied (`crop-completion-harvest.ts:355-378`), with details after harvest (`:1537-1540`); the readiness card shows moisture bands but no shatter risk (`crop-plan.ts:780-934`) |
| 60 lb/bu lot identity, grade and protein/oil | partial | partial | no | Bushel weights are canonical (`units.ts:22-37`, soybeans 60 at `:32`); the lot passport prints test weight, protein, cracked grain and dockage (`lot-quality.ts:121-147`, `storage-desk.tsx:167-220`); the sale wizard's lot list shows only grade and net quote (`grain-sale-wizard.tsx:188-210`) |
| Specialty channels beside commodity | partial | partial | no | Market outlets are projected per crop (`observation.ts:5897`) but only the produce card renders outlets (`crop-desk.tsx:286-355`, outlets `:307-355`); the buyer board and terms exist (`market-desk.tsx:1245-1303`) |
| Soybean-after-soybean pressure with a cause | partial | partial | no | Rotation reasons and advice are shown in the timeline (`crop-desk.tsx:2009-2023`); no break-crop suggestion in the plant flow |
| Season review of the rotation payoff | no | no | no | The recap reports nutrition credit but not where it landed (`season-recap.ts:456-500`); variety performance is not reported (`season-recap.ts:562-567`) |
| AI job card with rotation reasoning | no | no | partial | The cockpit is a generic launcher plus log/timeline (`AIScreen.tsx:626-644`, `live-output.tsx:72-170`) |
| Accessible rotation text | partial | partial | no | The verdict is a sentence with reasons (`crop-desk.tsx:1985-2031`); the history table has an `sr-only` caption (`crop-desk.tsx:1939-1942`); no diagram exists to describe |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

All gaps from the previous report remain open; none has been fixed this run.

- The credit is a present-tense number, not a next-season value: the nutrient check prints `legume 40 lb/ac` (`crop-desk.tsx:892-895`) while the rotation timeline refuses the ledger (`crop-desk.tsx:2027-2031`). Nothing says what next spring's corn will need less of.
- The harvest lot does not carry its credit: details include `nitrogenCreditKgHa` and `nitrogenCreditSource` (`crop-completion-harvest.ts:1546-1549`), but receipt rows print raw keys (and kg/ha, not lb/ac) (`outcome-banner.tsx:218-259`, `:597-608`), and no lot card shows it.
- Pollination is post-hoc: the chip appears only after a factor or hazard exists (`crop-plan.ts:286-299`), so flowering arrives with no note, no hive decision and no expected seed-set band.
- Shatter is invisible before harvest: the engine curve exists (`calibrated-weather.ts:505-509`, `:562-571`) and details appear only afterwards (`crop-completion-harvest.ts:1537-1540`); the readiness card never warns that late harvest costs 0.5 bu/ac per moisture point below 11%.
- Low starter N has no player-facing intent: the plant form cannot say "this is low on purpose"; it just looks under-filled compared with corn (`action-catalog.ts:159-171`, `action-summary.ts:445-484`).
- Continuous soybean pressure is a rotation reason in a desk panel (`crop-desk.tsx:2009-2023`), not a cause-and-suggestion in the flow where the player chooses the crop.
- The 60 lb/bu, protein and oil identity lives only in storage and market record details (`lot-quality.ts:121-147`, `storage-desk.tsx:167-220`), not in the soybean guide or the lot picker.
- The empty state is a catalog message (`crop-desk.tsx:1673`), not the "why rotate?" lesson.
- The season review cannot close the loop because it has no next-season field plan and no per-variety performance (`season-recap.ts:562-567`).

## Proposed UX

- **Soybean guide, legume card.** A "this year → next year" diagram: soybean field banks 40 lb/ac N and a +2% quality bonus for the next crop; soybean again raises pathogen pressure. A one-line translation ("about the N in 1 bag of urea per acre - estimate") is optional and labeled. The diagram is text-first with a static before/after fallback.
- **Rotation memory panel (Crop desk).** One reusable card used wherever rotation is mentioned: previous crop, next crop, credit, penalty factor and the engine's reason. Same wording on the Field card chip and the plant sheet.
- **Plant sheet.** After the crop and field are chosen: a "starter N is low on purpose" line with the legume-credit preview marked "next season", kept out of the cash-after line; an inoculant toggle defaulted on with a one-line why; seed rate in seeds/ac with the acres x rate arithmetic shown.
- **Flowering beat.** At the flowering band, the Field card adds a pollination chip with the expected seed-set band and a hive advisory, plus a pre-confirmation bee-hazard note on any bloom spray.
- **Harvest readiness.** Add the shatter line: moisture, the 11% threshold, the 0.5 bu/ac per point loss, and a "harvest now vs wait for price" comparison with both risks.
- **Lot card.** Add the carried N credit with its source and a "next season" tag that links to the field plan; keep test weight, moisture, grade, cracked seed, protein/oil and dockage together.
- **Market desk.** A commodity row beside specialty channel cards with their identity gates (protein, oil, cleanout), premium and required thresholds, and the reason a lot earns or fails each channel.
- **Season review.** A "rotation payoff" card: credit banked, credit landed in next spring's plan, quality bonus, and one line saying whether the rotation paid.
- **AI cockpit card.** Read-only: stand stage, pollination status, credit line, and the model's rotation reasoning with tool names and one-sentence reasons.

## Data and server needs

- Project the banked legume credit as a carried balance per field into the next season's `TurnContext` (the engine already applies it in `crop-completion-harvest.ts:837-863`; the dashboard needs a named ledger line rather than a soil residual).
- Publish the rotation quality bonus and pathogen pressure per field with a cause string (`crop-quality.ts:642-676` computes the rotation memory and pathogen-pressure legs; `rotationAcceptance` supplies the verdict).
- Publish a pre-harvest shatter projection per field from the calibrated curve (`calibrated-weather.ts:562-571`) with its basis labeled.
- Add a field pollination block (sensitivity, required hives/acre, expected seed-set band, bloom state) from `bees.ts:608-665`.
- Surface `marketOutlets` (`observation.ts:5897`) and specialty terms in the soybean guide, not only the produce card.
- Add plant-action metadata for starter-N intent and inoculant so the form can label them.

## Accessibility

- The rotation diagram has a text equivalent and reads as one sentence: "40 lb/ac nitrogen credit, next season, from soybeans."
- The N-credit line is keyboard reachable from the Field card and never relies on a green arrow alone to say the credit is positive.
- Pollination and shatter warnings pair color with icon and wording.
- Channel tables sort by net price and announce the unit for every number.
- Reduced motion turns the diagram into a static before/after card.
- The planting dialog and rotation panel stack vertically at 360 px with 44 px steppers and no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student has planted corn, can read a rotation view and knows a lot card carries moisture and grade.
- **Likely misconception:** the legume credit is free nitrogen now. The rotation memory panel draws it as "this year → next year" and the plant sheet labels it next-season value.
- **First success:** plant soybeans after corn, see low starter N explained as intentional, and find the credit in next season's field plan after the sale.
- **Teaching order:** what a legume does, low starter N, the carried credit, pollination at flowering, harvest moisture and shatter, specialty channels, rotation pressure.
- **Safe practice:** the "why rotate?" lesson and the two-year rotation preview let the student try a plan before committing seed.

## Usability risks

- **Reading low starter N as a missing fertilizer line** - prevention: the plant sheet labels it intentional and previews the credit separately; recovery: the legume explainer opens from the same line.
- **Spraying at flowering with hives nearby** - prevention: the bee-hazard note appears before confirmation; recovery: a pollination-impact journal line explains any loss.
- **Harvesting past the shatter threshold** - prevention: the shatter line sits on the readiness card; recovery: "harvest now" versus "wait for price" shows both risks.
- **Assuming a specialty premium is banked** - prevention: the channel card lists protein, oil and cleanout gates; recovery: a failed contract shows the reason and the spot fallback together.
- **Reading the N credit as cash this season** - prevention: the credit is labeled next season and kept out of cash-after; recovery: the season review shows where it landed.
- **A missing moisture or protein reading treated as zero** - prevention: an unpublished value reads "not published"; recovery: the market desk says which channels need it.

## Emotional experience and pacing

- **Before:** the satisfying puzzle of "what follows what?".
- **During:** quiet attention at flowering, then a tightening decision as pods mature and the weather turns wet.
- **After:** the click of seeing the credit land in next season's plan - the rotation promise kept.
- **Peak and ending:** the lot card carrying the N credit is the peak; next spring's rotation view is the ending. Remove the feeling that soybean is corn's cheap cousin.

## Juice and feedback moments

- **Rotation diagram** (level 2): the "this year → next year" arrow draws the credit from the soybean field to the corn field; reduced motion: static before/after card; sound: none.
- **Pollination chip** (level 1): the chip appears at flowering with a short note; reduced motion: same; sound: none.
- **N credit carried** (level 3, milestone): after the sale the credit line slots into next season's plan with a small ledger roll ending on the settled number; reduced motion: the number appears highlighted; sound: opt-in soft chime.

## Open questions

- Is 40 lb/ac legible as a number, or does it need a "bags of fertilizer saved" translation?
- Does the shatter warning arrive early enough to be a decision rather than a post-mortem?
- How many soybean-after-soybean seasons before pathogen pressure visibly hurts a student who ignores the hint?

## Acceptance criteria

- [ ] A student can explain what the legume credit is and where it went after one soybean season.
- [ ] The planting dialog shows low starter N, the credit and the pollination flag before commitment.
- [ ] Shatter and moisture losses appear as bushels and dollars on the harvest and sale screens.
- [ ] A specialty soybean lot earns its premium only after its identity gates are shown as met.
- [ ] Consecutive soybean plantings visibly raise pathogen pressure.
- [ ] Next season's field plan displays the carried N credit.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or field/lot id appears on a player surface; the rotation panel and lot card use named fields and lots.
- [ ] Population is bounded and unit-labeled (seeds/ac), and the inoculant choice is defaulted with a visible reason.
- [ ] The credit is labeled "next season" and is never read as this season's cash.
- [ ] The action ends in a receipt with the credit line, announced as text, not only a green arrow.
- [ ] A test names the behavior: after a soybean sale, next season's field plan shows the carried N credit, and a missing value shows "not published", not zero.

## Core dependencies (out of scope)

- The actual nitrogen-credit accounting, rotation quality bonus and pathogen pressure in the engine.
- Pollination modeling for a light-dependent crop.
- The calibrated drydown/equilibrium-moisture model and the 60 lb/bu oilseed profile.
- Specialty buyer terms and protein/oil thresholds in the catalog.
- The market price simulation.
