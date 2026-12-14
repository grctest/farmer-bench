# Canola / rapeseed (spring) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-08-canola.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - canola plants, stresses, harvests and sells through the generic Crop, Storage and Market desks, but the small-seed calibration lesson, the normal-low stand explanation, the explicit "no legume credit" panel, the self-heating bin meter and the oil-contract gates are missing, and the rotation hint actively suggests a legume credit after soybean.

## What the prompt asks for

- Teach that a tiny seed changes everything: calibration, crusting risk, a low expected stand (5.5 lb/ac, 0.65 final stand) and careful harvest settings.
- Make pollination dependence visible at flowering, and show hive cost beside the expected boost.
- Teach the negative rotation lesson: canola is an oilseed and gets no legume nitrogen credit and no legume rotation bonus.
- Show small-seed self-heating in storage, with a concrete recommendation rather than a boolean badge.
- Cover the specialty oil channel and its quality gates, with a commodity fallback.
- Provide a canola guide, rotation-credit panel, planting dialog, Field card, Harvest panel, bin card, Market desk and an empty state.
- Show low stand as normal, crusting loss separately, and a replant option with the adjusted window.
- Keep 8-9% ideal, 8-10% safe and the 13% severe moisture gate honest through harvest, storage and sale.
- In Guided Farm teach and delight, in Manual stay precise and quiet, and in the AI cockpit stay trustworthy and observable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the canola guide | partial | partial | no | The Crop guide card prints name, category, maturity, seed rate and stand life only (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); Records is an id browser, not a crop book (`records-dialog.tsx:43-45`). |
| Plant in the Mar 15 - Apr 15 window | partial | partial | no | `plant` is a generic form (`action-catalog.ts:44-52`); the Guided season preview shows field, acres, stage, soil temp and water, never the crop window (`crop-season-wizard.tsx:34-82`, `season-plan.ts:30-109`). |
| Tiny-seed rate and expected stand | partial | no | no | The catalog holds 5.5 lb/ac and the 0.65 stand fraction (`crops/canola.json:33,39`), but the guide card prints the rate without the stand; the stand card only reports emerged plants after the fact (`field-stand-card.tsx:18-31`). |
| Rotation: no legume credit | partial | partial | no | `rotationHint` labels soybean, alfalfa, dry bean and cover mix as "legume N credit possible" regardless of the crop being planted (`crop-plan.ts:190,240-245`); the engine excludes canola from the +2% legume quality credit (`crop-quality.ts:623-636`) yet no surface says so. |
| Pollination at flowering | partial | no | no | A pollination observation exists (`observe.ts:1132-1139`) but is absent from the wire contract; the apiary desk is read-only in the neighbours desk (`neighbours-desk.tsx:285-290,630-665`); the bloom/hive caution lives only inside pest triage (`pest-triage-wizard.tsx:185-202`). |
| Harvest moisture band | partial | partial | no | `harvestReadiness` applies one generic 15% rule to every crop (`crop-plan.ts:292-351`, `crop-desk.tsx:1095-1142`); the 8-9% ideal, 8-10% safe and 13% severe bands are in `grain-handling.json:145-147` and unread. |
| Store small oily seed | partial | partial | no | The Bins & dryer strip shows moisture and boolean heating badges (`crop-plan.ts:391-425`, `crop-desk.tsx:1180-1222`); storage hints use a 10% canola band (`lot-quality.ts:648-657`) while the same panel flags "wet" above 15.5% (`storage-desk.tsx:23,193`). |
| Sell commodity or specialty oil | partial | partial | no | Saleable lots show grade, moisture and quote (`market-depth.tsx:52-250`); the wizard is titled "Sell grain" for every lot (`grain-sale-wizard.tsx:13,57`); canola reaches spot, coop, CSA and food hub (`markets.json:20-32,48-53,80-88,151-178`), the engine defines a specialty oil canola programme (`specialty-contracts.ts:916-937`), but no card exposes it and markets.json has no canola oil channel (`markets.json:134-137`). |
| Empty state and season review | no | no | no | The catalog empty text is generic (`crop-desk.tsx:845-848`); the recap is money, score and decision counts with no hive or rotation line (`season-recap.ts:295-304`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- No canola-specific guide: no "tiny seed" card, no oilseed badge, no pollination note, and the `pollination_dependent` and `storage_sensitive` flags (`crops/canola.json:72`) are never rendered.
- The rotation hint is actively misleading: after soybean it prints "legume N credit possible" for the next crop, which for canola contradicts `crop-quality.ts:623-636` and the predecessor rule in `field-history.ts:71-91`.
- The expected 0.65 stand is nowhere; a thin emergence reads as damage, and `crustLossPct` chips (`crop-plan.ts:90-97`) are not separated from normal thin establishment.
- Hive cost and seed-set boost never appear together: apiary contracts with `hivesRequired` are read-only in the neighbours desk (`neighbours-desk.tsx:630-665`) and there is no hive action in `action-catalog.ts`.
- Harvest readiness uses the 15% grain gate for an oilseed whose severe gate is 13% (`grain-handling.json:147`), and no shatter or small-seed loss warning is shown.
- The bin strip is boolean (`heating` badge, `crop-desk.tsx:1213-1215`): no self-heating trend, no temperature, no aeration advice, and two conflicting moisture thresholds in one panel.
- No canola oil card: the engine defines a specialty oil canola programme with isolation distance, an oil/FFA band, cleanout hours and a 2% off-type tolerance (`specialty-contracts.ts:916-937`), but no surface lists its gates or premium, and the settlement action (`action-catalog.ts:534-540`) has no canola channel to feed it.
- No hive payoff in the season review, and no empty state that teaches "small seed, big care".

## Proposed UX

- **Canola guide drawer:** a "tiny seed" strip (5.5 lb/ac ≈ a handful per acre, expected stand 0.65 is normal), a pollination note, and an "Oilseed is not a legume" explainer with a before/after rotation diagram; all three open from the Crop guide card.
- **Rotation-credit panel:** when the previous crop is soybean, alfalfa, dry bean or cover mix, state "No legume N credit and no legume rotation bonus for canola" and show what the next crop would get instead; never print a phantom credit line.
- **Planting dialog:** fine-seedbed check, crusting risk with the rain forecast, seed-rate conversion to pounds and bags, expected stand, and total cost before commit.
- **Field card:** stage timeline, stand count tagged "low stand is normal for canola" with the expected fraction, pollination status, water/nitrogen stress, disease pressure, and a crusting-vs-normal emergence split in the scout report.
- **Harvest panel:** moisture against the 8-9% ideal and 8-10% safe band, a 13% severe gate, shatter and small-seed loss warnings, and header/combine setting guidance.
- **Bin card:** self-heating warning first (small seed packs tightly), then moisture, temperature, days held and aeration, with a plain recommendation: dry, aerate or sell now.
- **Market desk:** commodity channels beside a canola oil contract card with its gates shown as met or unmet, plus the commodity fallback; repeat the lot unit on every price.
- **Empty state and season review:** "No canola yet - small seed, big care" with a plant link, and a recap line for hive cost versus seed-set boost.
- Primary flow: plan board → plant with a fine seedbed → thin, normal emergence → flowering pollination card → hive decision → careful harvest → bin self-heating check → oil or spot sale → rotation-credit review.

## Data and server needs

- Project `FieldExplainObservation.qualitySplit` and `pollinationPct` (`observe.ts:843-862`) into the field and harvest surfaces; the pollination block (`observe.ts:1132-1139`) is not in `protocol.ts` at all.
- Carry the legume-credit exclusion into `RotationAcceptanceView.reasons` (`protocol.ts:1074-1084`) from the existing engine predicate (`crop-quality.ts:623-636`), and stop the frontend from inferring credit from `LEGUMES` (`crop-plan.ts:190`).
- Extend `StorageLotView` (`protocol.ts:838-858`) with the oilseed temperature trend and a heating level rather than only `siloHeatingRisk`; the engine already computes it in `drying.ts:1798-1836`.
- Expose the handling profile's ideal/safe/severe moisture bands from `grain-handling.json:138-157` instead of hard-coded 15% in `crop-plan.ts:338-344`.
- Type the apiary desk (`DeskViews.apiary` is `unknown`, `protocol.ts:936`) with hive count, cost and expected seed-set delta, and expose a hive action.
- Expose the existing canola oil programme (`specialty-contracts.ts:916-937`) as a contract card in `SalesDeskView` (`protocol.ts:797-817`) with its gates; `ContractTermsView` (`protocol.ts:779-788`) currently carries only fees, receipts and blacklist.
- Reconcile the lot's sale unit: the catalog prices canola per bushel (`crops/canola.json:64-67`) while the prompt's mental model is pounds.

## Accessibility

- The rotation diagram needs a text equivalent, and the exclusion sentence must be readable without color.
- Pollination and self-heating warnings use icon + text + color; the heating meter has a numeric value and a text status.
- Tiny-seed numbers keep units and decimals (lb/ac, seeds/ac, bags), right-aligned and tabular.
- Emergence and hive feedback honor reduced motion, falling back to the tag, stand count and estimate only.
- The guide drawer keeps focus trapped and returns focus to its trigger; the rotation table is keyboard sortable.

## Player mental model and learnability

- **Prerequisites:** one managed pollinated crop or oilseed, and the ability to read a stand count and a seed-rate conversion.
- **Likely misconception:** any crop after a legume inherits the legume credit. The rotation panel must say no for canola, with the before/after diagram, and the planting dialog must never show a phantom credit line.
- **First success:** plant 5.5 lb/ac, see a thin stand marked normal, and harvest a small-seed lot that dries down cleanly.
- **Teaching order:** tiny seed and calibration, expected stand and crusting, pollination at flowering, no legume credit, harvest settings, storage self-heating, then the oil contract.
- **Safe practice:** the seed calculator and rotation explainer rehearse the numbers before planting, and the hive preview shows cost and boost together.

## Usability risks

- **Reading a normal thin stand as failure** - prevention: the Field card says "low stand is normal for canola" with the expected fraction; recovery: the scout report separates crusting loss from normal emergence.
- **Expecting a legume credit after soybean or alfalfa** - prevention: the rotation panel shows the exclusion and what the next crop would get; recovery: the planting dialog never shows a phantom credit.
- **Harvesting with grain settings** - prevention: the harvest panel names shatter and small-seed loss and gives setting guidance; recovery: the lot explains the loss in bushels and dollars.
- **Storing damp canola** - prevention: the bin card leads with the self-heating warning and one moisture ceiling; recovery: it offers drying, aeration or immediate sale with discounts.

## Emotional experience and pacing

- **Before:** careful, detail-oriented curiosity - a handful of seed per acre.
- **During:** watchful tension over emergence and bloom, then a careful harvest.
- **After:** pride in a delicate crop brought in, or an honest lesson about crusting.
- **Peak and ending:** the flowering pollination card is the peak and the oil settlement is the ending; remove the feeling that a thin stand means a mistake.

## Juice and feedback moments

- **Emergence** (level 2): a sparse seedling row appears with a "normal for canola" tag; reduced motion: tag and stand count only; sound: none.
- **Hives pollinate** (level 2): bee glyphs cross the bloom and the fruit-set estimate rises to the settled factor; reduced motion: static hive icon with the estimate; sound: opt-in buzz.
- **Oil contract settles** (level 3, milestone): the premium line fills and the grade stamp lands on the exact settled check; reduced motion: stamp and premium highlighted; sound: opt-in stamp thunk.

## Open questions

- Will a student who has only grown grains be alarmed by a 0.65 stand no matter how it is labeled?
- Is "no legume credit" best taught by contrast with soybean in the same rotation view?
- Does the tiny-seed story need a calibration mini-step, or is the calculator enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why canola gets no legume credit.
- [ ] The planting dialog shows the low expected stand as normal, not as failure.
- [ ] The hive decision shows cost and benefit before commitment.
- [ ] A damp canola bin visibly self-heats and loses value.
- [ ] The oil premium is only paid when its gates are met.
- [ ] Harvest guidance uses the canola 8-9 / 8-10 / 13% bands, not the 15% grain gate.

## Core dependencies (out of scope)

- The actual legume-credit predicate in rotation logic.
- The tiny-seed stand, crusting and shatter models.
- The small-seed storage self-heating model.
- Pollination and specialty oil terms.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - handling profile
- **Still open** (this report's own Gaps):
  - No canola-specific guide: no "tiny seed" card, no oilseed badge, no pollination note, and the `pollination_dependent` and `storage_sensitive` flags (`crops/canola.json:72`) are never rendered. - still open
  - The rotation hint is actively misleading: after soybean it prints "legume N credit possible" for the next crop, which for canola contradicts `crop-quality.ts:623-636` and the predecessor rule in `field-history.ts:71-91`. - still open
  - The expected 0.65 stand is nowhere; a thin emergence reads as damage, and `crustLossPct` chips (`crop-plan.ts:90-97`) are not separated from normal thin establishment. - still open
  - Hive cost and seed-set boost never appear together: apiary contracts with `hivesRequired` are read-only in the neighbours desk (`neighbours-desk.tsx:630-665`) and there is no hive action in `action-catalog.ts`. - still open
  - Harvest readiness uses the 15% grain gate for an oilseed whose severe gate is 13% (`grain-handling.json:147`), and no shatter or small-seed loss warning is shown. - still open
  - The bin strip is boolean (`heating` badge, `crop-desk.tsx:1213-1215`): no self-heating trend, no temperature, no aeration advice, and two conflicting moisture thresholds in one panel. - still open
  - No canola oil card: the engine defines a specialty oil canola programme with isolation distance, an oil/FFA band, cleanout hours and a 2% off-type tolerance (`specialty-contracts.ts:916-937`), but no surface lists its gates or premium, and the settlement action (`action-catalog.ts:534-540`) has no canola channel to feed it. - still open
  - No hive payoff in the season review, and no empty state that teaches "small seed, big care". - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
