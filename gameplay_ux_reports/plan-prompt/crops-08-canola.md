# Canola/rapeseed (spring) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/crops-08-canola.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - canola plants, grows, stores and sells in bushels; the engine prices its 0.65 stand into the replant target, models crusting and canola pod shatter, applies a stricter oilseed heating gate and denies it the legume quality credit; and the Apiary desk can read pollination overlap. But the guide never tells the tiny-seed story, the pollination badge is hidden because it lives in the produce-only card, the rotation hint can still promise a legume credit canola is excluded from, and hive cost and expected gain are never shown together. Nothing moved materially since the previous report; the rotation hint's legume branch is unchanged and the dryer still defaults to 15%.

## What the prompt asks for

- Teach that tiny seed changes everything: 5.5 lb/ac calibration, crusting risk, a normal 0.65 stand, and careful small-seed harvest settings.
- Make pollination dependence visible at flowering, with hive cost and the expected boost shown as one decision.
- Teach the negative rotation lesson clearly: canola is an oilseed, so it earns no legume N credit and no legume rotation bonus even after soybean, alfalfa or a cover mix.
- Show small-seed self-heating in storage, with drying and aeration advice.
- Cover the specialty oil channel and its quality gates.
- Guided Farm: an early-spring plan entry, a planting calibration card, a flowering pollination card, a Harvest banner and the Market desk.
- Manual: the crop guide, seed calculator, rotation-credit explainer, Field drawer and plant/hive/scout/spray/harvest/store/sell actions.
- AI cockpit: a Canola job card with stand fraction, pollination status and the model's rotation reasoning.
- A planting dialog with a bounded rate around 5.5 lb/ac, shallow depth, bags, expected stand and cost updating live, ending in a receipt.
- A harvest settings preset for small seed with a small-seed loss estimate beside each setting.
- Accessibility: a text equivalent for the rotation diagram, unit-labelled decimals, icon + text + colour warnings, and a 360 px planting dialog with a 44 px hive stepper.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Canola guide with tiny-seed card, window and rotation-credit note | partial | partial | no | `CropCard` shows only name, category, seed rate, maturity and stand life (`crop-desk.tsx:387-452`); the guide grid repeats those (`:1690-1744`); windows exist in the crop projection (`observation.ts:5895-5896`) but only the Guided season renders them (`season-plan.ts:114-127`) |
| Pollination-dependent badge and hive decision | partial | partial | no | The badge is built inside `ProduceGuideCard`, which returns null unless handling is `produce` (`crop-desk.tsx:299`, badge at `:319-331`), so oilseed canola shows nothing; the field risk chip shows set % and shortfall at flowering (`crop-plan.ts:286-309`); the Apiary Pollination tab shows overlap and settlement risk but no hive cost (`apiary-desk.tsx:660-733`) |
| Hive need, cost and expected gain priced together | no | partial | no | Hive need and effective hives are published only at flowering (`observability.ts:765-830`); `manage_bees` curates only action and colony (`action-fields.ts:876-882`); the per-hive fee is computed in `registry-apiary-contracts.ts:172-175` and no screen shows it |
| No-legume-credit explainer with a before/after view | partial | partial | no | `rotationHint` appends "fixes no nitrogen of its own" only when the previous crop is soybean (`crop-plan.ts:549-553`); it says "legume N credit possible" after any other legume (`:554-555`); the engine excludes canola from the +2% legume quality credit (`crop-quality.ts:626-636`) |
| Thin stand explained as normal | partial | no | no | Stand & replant shows emerged vs target, crust loss and the engine replant call (`field-stand-card.tsx:426-541`); the target already embeds the 0.65 stand (`timing-curves.ts:517-524`) but no "normal for canola" context is shown |
| Crusting loss and replant path | partial | partial | no | Crust loss is a stand-card row (`field-stand-card.tsx:482-501`) and a field stress chip (`crop-plan.ts:90-97`); "Replant this field" opens plant (`field-stand-card.tsx:601-610`); the crusting model is in `agronomy.ts` |
| Harvest moisture band 8-9 ideal, 8-10 safe, 13 severe | partial | partial | no | The harvest readiness card renders bands from the catalog handling profile (`crop-plan.ts:780-936`, `crop-desk.tsx:2060-2152`); canola's numbers are at `grain-handling.json:138-157` |
| Oilseed self-heating risk | partial | partial | no | Storage hints name the stricter oilseed gate (`storage-desk.tsx:296-314`); the bin strip shows only heating and holding-window badges (`crop-desk.tsx:2220-2225`); the engine gate is owned by the storage model |
| Specialty oil contract with gates and premium | partial | partial | no | `canola_oil` terms exist with a provisional per-bushel premium and five documents (`specialty-contracts.ts:914-932`); the Contract book shows signed contracts and max moisture (`contract-book.tsx:131-229`, `:209-216`); no programme card appears in the crop guide |
| Market channels and price unit | partial | partial | no | The price board carries the unit and a provenance badge (`market-desk.tsx:632-664`, `:1174`); crop market outlets are projected (`observation.ts:5897`) but only the produce card renders them (`crop-desk.tsx:350-356`) |
| Season review: did hives and the oil premium pay? | no | no | no | Recap rows cover inputs and irrigation and explicitly not variety performance (`season-recap.ts:455-468`, `:562-567`); no hive or premium row exists |
| AI job card with stand, pollination and rotation reasoning | no | no | partial | The AI cockpit is a generic season-job launcher with a log/timeline (`AIScreen.tsx:331-388`, `live-output.tsx:71-170`) |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The pollination badge is unreachable for canola: it is only rendered by the produce holding card (`crop-desk.tsx:299`, `:319-331`), although the crop is flagged `pollination_dependent` with an `fs25_boosted` effect (`canola.json:71-72`).
- The rotation hint contradicts the engine for canola after alfalfa or a cover mix: it prints "legume N credit possible" (`crop-plan.ts:554-555`) while canola is the one successor explicitly excluded from the legume quality credit (`crop-quality.ts:626-636`).
- Hive cost, hive count and expected extra bushels never meet: booking terms and fees live in the apiary contract tools (`registry-apiary-contracts.ts:39`, `:172-175`), the factor chip lives on the field (`crop-plan.ts:286-309`), and the pollination tab shows neither cost nor boost (`apiary-desk.tsx:660-733`).
- The pollination chip labels its authority `settled` (`crop-plan.ts:303`) although the factor is a modelled estimate until the lot is harvested.
- The guide never shows 5.5 lb/ac as a calibration story, the 0.65 expected stand, or the 8-9% harvest target; the seed-rate row is a bare number (`crop-desk.tsx:430-438`, `canola.json:33-39`).
- The oilseed heating gate is a sentence in a storage hint (`storage-desk.tsx:312-314`), not a bin card that leads with it; the bin strip shows only the generic heating badge (`crop-desk.tsx:2220-2225`).
- The dryer form defaults target moisture to 15% (`action-fields.ts:755-763`), which is above canola's 13% severe gate and far above its 8-10% safe band (`grain-handling.json:145-152`); the server would default to the crop's safe storage minimum only when the key is absent (`storage.ts:1221-1223`), but the form always sends 15. Air temperature is engine-owned and caller values are echoed as ignored (`storage.ts:1225-1231`, `:1254-1256`).
- Canola has no dedicated guide page at all: the Crop guide is one flat grid of every crop (`crop-desk.tsx:1690-1744`), so nothing is specific to canola.
- (new) The planting seed field is unitless even though canola's rate is 5.5 lb/ac: `seed_units` has no label, unit or hint in the form (`action-fields.ts:540-541`) and is documented only server-side as the crop's first catalog rate unit (`field-work.ts:296`).
- (new) The canola shatter model exists in the engine (`crop-quality.ts:2112-2126`) but no harvest surface names shatter or small-seed loss, so the prompt's "careful small-seed harvest settings" is invisible.
- (new) The stand gauge compares emerged plants to a target that already encodes the 0.65 fraction (`timing-curves.ts:517-524`) without saying so, so a normal thin stand reads near 100% of target while the player has no idea the target is itself the "normal" 65% (`field-stand-card.tsx:504-540`).

## Proposed UX

- **Guide card, per crop.** Turn the flat grid into a selectable crop guide: header with name, category badge and the planting/harvest window; a "tiny seed" strip with `5.5 lb/ac`, `expected stand 65%`, and a line "a thin stand is normal - 65 of 100 seeds is the plan, not a failure".
- **Rotation card.** Draw the previous crop on the left and canola on the right, with the credit line as an explained gap: "Canola is an oilseed. It earns no legume N credit and no legume rotation bonus", plus "what the next crop would get instead". A text equivalent sits directly under the diagram.
- **Planting dialog.** Field and prefill first; then rate (bounded around 5.5 lb/ac with a step and `lb/ac`), depth (shallow, with a fine-seedbed hint), bags needed, expected stand, crusting risk from the 48 h rain forecast, and cost. A live deal block shows seed on hand, cash before/after, expected stand versus canola's normal fraction. Confirm ends in a receipt with "Plant another field" and "Done".
- **Flowering pollination card.** Hives needed (`0.5/ac`), provider picker with availability reasons, hive stepper, cost per hive x count, expected extra bushels as a range, and that range valued at the current ¢/bu - all in one block, with "estimated until harvest" beside it and "Book hives" / "Not this year".
- **Field card.** Stand line: emerged of expected with a "normal for canola" tag; crust loss as a separate named cause; pollination status; disease pressure. If replant is recommended, show why and the adjusted window.
- **Harvest panel.** Moisture against 8-9 ideal and 8-10 safe, a 13% severe gate, shatter/small-seed loss notes and a combine settings preset; each setting shows its loss estimate.
- **Bin card.** Lead with "Oilseed: heats sooner than grain", then moisture, temperature, days held, aeration and a "dry before storing" recommendation.
- **Market desk.** A canola oil programme card listing its five gates (approved seed SKU, isolation, cleanout, oil spec, off-type sample) with each gate's state, the commodity spot channel beside it, and the premium shown as potential, never banked (`specialty-contracts.ts:914-932`).
- **Season review.** A canola row: hive cost, extra bushels settled, value at the settled price, and one sentence on whether the hives paid.

## Data and server needs

- Add hive cost and a yield-gain range to the pollination readout; today `pollination` carries factor, shortfall, hivesRequired and hivesEffective only (`observability.ts:805-830`), and the fee is `feeCentsPerHive` on the contract (`registry-apiary-contracts.ts:39`, `:172-175`).
- Publish the legume-credit exclusion for canola as a field/rotation value rather than leaving the frontend to infer it from category; the authoritative rule is `rotationQualityCreditEligibleSuccessor` (`crop-quality.ts:636`).
- Project specialty programme terms and gate states to the crop guide; `canola_oil` is defined server-side (`specialty-contracts.ts:914-932`) but only reachable as tool text.
- Carry market outlets to every crop surface; the crop projection already has `marketOutlets` (`observation.ts:5897`).
- Keep the field array typed: `fields` is `readonly unknown[]` (`protocol.ts:4760`), so a canola-specific stand or pollination readout has no typed contract.
- Expose the persisted dryer air temperature and its crop ceiling beside the target-moisture input; the engine derives one from state and ignores caller values (`storage.ts:1254-1256`, `:1459-1473`).
- Bound the dryer target field to the selected crop's handling band and default it below the severe gate (`action-fields.ts:755-763`).
- Project canola's expected stand fraction and shatter risk to the stand and harvest surfaces (`timing-curves.ts:517-524`, `crop-quality.ts:2112-2126`).

## Accessibility

- The rotation diagram has a paragraph text equivalent; the exclusion is announced as a sentence, never by strikethrough or colour alone.
- Decimals in `lb/ac`, `seeds/ac` and bags stay aligned, unit-labelled and non-wrapping at 360 px; the planting card stacks to one column.
- The hive stepper is keyboard operable with arrow keys and a 44 px target, and its cost/boost preview is a polite live region.
- Pollination and heating warnings pair icon, text and colour; charts have table alternatives and respect reduced motion.
- The planting dialog keeps focus in the dialog, Escape returns to the field card without planting, and a failed submit preserves every entered value.

## Player mental model and learnability

- **Prerequisites:** the student has managed one pollinated crop or oilseed, can read a stand count, and can convert a seed rate to bags.
- **Likely misconception:** any crop in a legume rotation earns the legume credit; and a thin stand means a mistake. The rotation card and the stand tag must correct both in plain words.
- **First success:** plant at 5.5 lb/ac, see a thin stand tagged normal, and harvest a small-seed lot that dries down clean.
- **Teaching order:** tiny seed and calibration, expected stand and crusting, pollination at flowering, no legume credit, harvest settings, storage self-heating, the oil contract.
- **Safe practice:** the seed calculator and rotation explainer rehearse the numbers before planting, and the hives preview shows cost and boost together so the decision can be tried without booking.

## Usability risks

- **Reading a normal thin stand as a failure** - prevention: "65% is normal for canola" with the expected fraction beside emerged; recovery: the scout report separates crust loss from normal emergence.
- **Expecting a legume credit after soybean, alfalfa or a cover mix** - prevention: the rotation card states the exclusion and what the next crop would get; recovery: the planting dialog never draws a phantom credit line.
- **Harvesting a small-seed lot with grain settings** - prevention: the harvest panel names shatter and small-seed loss with a preset; recovery: the lot explains the loss in bushels and dollars.
- **Storing damp canola like corn** - prevention: the bin card leads with the oilseed gate; recovery: it offers drying, aeration or immediate sale with discounts.
- **Trusting a 15% dryer default** - prevention: the target field is bounded to canola's band with its severe gate named; recovery: an unsafe target warns before the batch runs.
- **A rate entered in the wrong unit** - prevention: the seed field names `lb/ac` from the crop; recovery: the entered value is kept and the error explains the allowed band (`action-fields.ts:540-541`).

## Emotional experience and pacing

- **Before:** careful curiosity - a handful of seed per acre, a fine seedbed, a big commitment.
- **During:** watchful tension over emergence and bloom, then a careful harvest.
- **After:** pride in a delicate crop brought in, or an honest lesson about crusting.
- **Peak and ending:** the flowering pollination card is the peak; the oil-contract settlement is the ending. Remove the feeling that a thin stand means a mistake.

## Juice and feedback moments

- **Emergence** (level 2): a sparse row of seedlings appears with a "normal for canola" tag; reduced motion: tag and stand count only; sound: none.
- **Hives pollinate** (level 2): bee glyphs cross the bloom and the fruit-set estimate rises; reduced motion: a static hive icon with the estimate; sound: opt-in soft buzz.
- **Oil contract settles** (level 3): the premium line fills and the grade stamp lands; reduced motion: stamp and premium highlighted; sound: opt-in stamp thunk.

## Open questions

- Will a student who has only grown grains be alarmed by a 0.65 stand no matter how it is labelled?
- Is "no legume credit" best taught by contrast with soybean in the same rotation view, or by a standalone explainer?
- Does canola's tiny-seed story need a calibration mini-step, or is the seed calculator enough?

## Acceptance criteria

Status: none met in full; the rotation exclusion in the engine, the oilseed heating gate and the Apiary pollination overlap are partial.

- [ ] A student can explain why canola gets no legume credit.
- [ ] The planting dialog shows the low expected stand as normal, not as a failure.
- [ ] The hive decision shows cost and benefit together before commitment.
- [ ] A damp canola bin visibly self-heats and loses value.
- [ ] The specialty oil premium is paid only when its gates are met.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or lot id appears on a player surface; the stand reads as a fraction with a plain-words explanation.
- [ ] The seed rate is bounded with a step, and every small-seed number carries its unit from preview to settlement (`action-fields.ts:540-541` currently fails the unit part).
- [ ] The absent legume credit is an explained gap with the reason, never a silent zero, and the planting dialog has no phantom credit line (`crop-plan.ts:554-555` currently contradicts this).
- [ ] Planting and hive booking both end in receipts with cost and cash after.
- [ ] The rotation and bin cards are axe-clean and keyboard readable, and the planting dialog has no overflow at 360 px.
- [ ] A test names the behaviour: planting canola after a legume renders the exclusion sentence and no credit line.

## Core dependencies (out of scope)

- The legume-credit predicate and the canola quality-credit exclusion in rotation logic.
- The tiny-seed stand, crusting and shatter models.
- The small-seed storage self-heating model.
- Pollination response and specialty oil contract terms and pricing.
