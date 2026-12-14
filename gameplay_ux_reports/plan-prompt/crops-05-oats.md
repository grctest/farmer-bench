# Oats - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-05-oats.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the seed rate is projected with its unit and the plant form pre-fills seed units from acres × rate, but there is no unit chain, no test-weight story, no nurse-crop option, and bin mould risk is only a boolean badge.

## What the prompt asks for

- Teach that oats are seeded in bushels per acre, not seeds per acre, and that 32 lb/bu touches moisture, lot accounting and price.
- Make the early planting window a real opportunity and a real frost risk.
- Give the nurse-crop option a visible purpose and trade-off.
- Show the mould/high-airflow storage story so a damp lot is dangerous in an understandable way.
- Distinguish feed-grade from food-grade oats at sale.
- Provide an oats guide, seed calculator, nurse-crop card, Field card, harvest panel, bin card, market desk and empty state.
- Never convert units silently: show bu/ac and seeds/ac together.
- Explain low test weight once, then reference it wherever shrink or grade is affected.
- Keep the frost event, wet harvest, mouldy bin and food-grade rejection recoverable with a named cause and next step.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the oats guide | partial | partial | no | The `Crop guide` card shows only name, category, maturity, seed rate and stand life (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); the catalog projection carries nothing else (`observation.ts:1150-1167`). |
| Calculate seed from acres and bu/ac | partial | partial | no | `suggestedInputValue` prefills `seed_units` as acres × seed rate (`action-catalog.ts:1317-1365`) and the Crop card prints the catalog seed rate and unit (`crop-desk.tsx:229-243`); there is no bu/ac → pounds → seeds → bags chain and no 32 lb/bu seed weight. |
| Plant early with frost exposure shown | partial | partial | no | The `Guided season` preview shows soil temp and warns below the 10 °C gate (`crop-season-wizard.tsx:34-82`, `season-plan.ts:85-93`); no frost-exposure line and `fieldStress` has no frost chip (`crop-plan.ts:71-174`). |
| Choose a nurse crop | no | no | no | `plant_field` accepts only field, crop and seed units (`registry.ts:450-453`); `intercropCompanion` exists in the observation (`observe-views.ts:2841-2843`) but no control sets it. |
| Scout stand, disease and mould risk | partial | partial | no | `scout` is a catalog action (`action-catalog.ts:116-123`); the stand card shows emergence, crust loss and the engine replant flag (`field-stand-card.tsx:161-265`); no mould risk in the field card. |
| Harvest moisture, test weight and heavy rain | partial | partial | no | Generic mature/GDD/15% readiness (`crop-plan.ts:292-351`); the settled quality split has moisture, test weight and damage (`observe.ts:850-854`) but is not shown; no 16% severe gate. |
| Store with airflow guidance and a mould clock | partial | partial | no | Structure risk summary (heating, wet holding, sample grade) and lot passport fields are typed (`protocol.ts:819-858`); `storage-desk.tsx:157-208` prints hints; no airflow control action exists in `action-catalog.ts`. |
| Sell feed vs food grade | partial | partial | no | The price board and contracts render (`market-desk.tsx:606-640`, `market-desk.tsx:707`); lot grade is typed (`protocol.ts:845`); there is no feed/food comparison card or grade requirement list. |
| Empty state with a first-crop lesson | no | no | no | The Crop desk says "No crops in the catalog" (`crop-desk.tsx:845-848`); no oats-specific lesson exists. |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- The unit chain stops at one multiplication: the form suggests `seed_units` but never shows pounds, seeds or bags, and the 32 lb/bu seed weight is never named (`action-catalog.ts:1317-1365`).
- Test weight is settled in the field explain block (`observe.ts:852-854`) yet appears in no lot, grade or price surface - the glossary defines it (`glossary.ts` `test-weight`) but the UI never uses it.
- Frost exposure is missing at planting and as a field chip; only the generic sub-10 °C soil-temperature warning exists (`season-plan.ts:85-93`).
- The nurse-crop card has no control behind it: the engine observation can carry a companion (`observe-views.ts:2841`), but the planting form cannot.
- Bin mould risk is reduced to boolean badges in the crop desk (`crop-plan.ts:391-425`) even though the storage desk has richer holding data; there is no airflow action to act on the advice.
- Harvest readiness is one generic 15% gate, so oats' 16% severe gate and test-weight shrink are invisible.
- No feed/food channel comparison with grade requirements, and no rejection-with-fallback card.
- No crop-specific empty state or teaching moment.

## Proposed UX

- **Oats guide** from the Crop desk: an early-spring ribbon, a "Why bushels?" card, a mould-risk note and a feed/food grade explainer.
- **Seed calculator** in the planting dialog: acres → bu/ac → pounds → seeds → bags, each unit labeled, with 32 lb/bu named and inline validation; the field keeps entered acres when a rate is corrected.
- **Nurse-crop card**: a companion picker with a "what this does" note, a competition warning and the effect on both crops, previewed before commitment.
- **Field card**: stage timeline, early-spring frost chip (with a low-temperature band from the 7-day weather rows, `protocol.ts:1152-1166`), water/nitrogen stress, disease pressure and a harvest countdown.
- **Harvest panel**: moisture, test weight, a 16% severe gate, shatter/lodging warnings and a drydown forecast; test weight explained once and then referenced.
- **Bin card**: moisture, temperature, airflow status, days held, and a mould-risk meter that pairs a sentence with the airflow or sale recommendation.
- **Market desk**: feed and food cards side by side with grade requirements, the reason for each grade, and net settlement.
- Primary flow: plan board frost note → plant with the seed calculator and frost exposure → scout → harvest panel → bin card with airflow advice → feed or food sale.

## Data and server needs

- The crop projection already carries `seedRateQuantity` and `seedRateUnit` (`observation.ts:1150-1167`); add seed weight (lb/bu) and the test-weight profile so the calculator can convert without hardcoding.
- Project `qualitySplit.testWeight` (`observe.ts:852-854`) into the lot and harvest views; the current `StorageLotView` has grade and moisture but no test weight (`protocol.ts:838-858`).
- Frost outlook: derive a low-temperature band from `WeatherDayView` (`protocol.ts:1152-1166`) or publish a typed `FrostOutlookView`.
- Nurse crop needs a companion argument on `plant_field` (`registry.ts:450-453`) and the `intercropCompanion` field surfaced in the field projection (`observe-views.ts:2841`).
- Airflow needs a storage action/tool; no aeration tool exists in the action catalog today.
- Food-grade channel terms need fields in the sales projection (`protocol.ts:800-804`).

## Accessibility

- The seed calculator labels every unit and supports keyboard entry with inline validation; errors keep the entered acres.
- Mould risk uses text, icon and color; the airflow recommendation is a sentence, not just a gauge.
- Charts have table alternatives and respect reduced motion.
- The nurse-crop comparison reads as a list in screen readers.

## Player mental model and learnability

- **Prerequisites:** the student can plant a crop, knows what a test weight is from corn or wheat, and has opened a bin card.
- **Likely misconception:** a bushel is a bushel. The seed calculator must show the 32 lb/bu chain with every unit named; the lot card repeats the test-weight basis at sale.
- **First success:** plant early, watch the bu/ac rate convert to bags, and harvest a lot whose 32 lb/bu test weight carries into grade and price.
- **Teaching order:** the early window and frost risk, the seed-rate unit, test weight, nurse cropping, harvest moisture, bin airflow, then feed versus food grade.
- **Safe practice:** the seed calculator previews the conversion before purchase, and the nurse-crop card states its competition trade-off before the player commits.

## Usability risks

- **Entering a seed rate in the wrong unit** - prevention: the calculator labels bu/ac and seeds/ac side by side with inline validation; recovery: the field keeps the entered acres and asks for a corrected rate.
- **Ignoring a damp bin** - prevention: the mould-risk meter pairs a sentence with the airflow recommendation; recovery: the bin card offers airflow, drying or immediate sale with discounts shown.
- **Expecting food grade without the grades** - prevention: the food-grade card lists test-weight, moisture and dockage requirements; recovery: a rejection names the reason and the feed fallback.
- **Planting into frost** - prevention: the frost chip and exposure line appear in the planting dialog; recovery: a frost event shows stage, loss and the replant option.

## Emotional experience and pacing

- **Before:** the eager start-of-spring feeling - first crop in the ground.
- **During:** quick, low-friction work, with one eye on the bin moisture.
- **After:** either a clean sale, or a salvaged feed lot that still taught something.
- **Peak and ending:** the first test-weight reading on the lot card is the peak; the feed-versus-food split at the market desk is the ending. Remove the sense that oats are a throwaway crop.

## Juice and feedback moments

- **Seed calculator converts** (level 1): bu/ac rolls into pounds, seeds and bags with each unit labeled and the final bag count exact; reduced motion: all values appear at once; sound: none.
- **Bin mould risk rises** (level 2): the meter warms from green to amber and the airflow sentence appears; reduced motion: static meter with the sentence; sound: none.
- **Food-grade lot accepted** (level 3, milestone): the grade stamp lands on the lot card and the premium line fills to the settled value; reduced motion: the stamp and premium appear highlighted; sound: opt-in stamp thunk.
- **Manual and AI cockpit:** level 1 or 0 - the conversion and grade appear as plain numbers in the form or log; no stamp ceremony.

## Open questions

- Does the 32 lb/bu story land in one season, or does it need a side-by-side with wheat's test weight?
- Is the nurse-crop trade-off visible enough to be a real choice rather than a tutorial nudge?
- At what moisture does a student actually react to the bin warning instead of selling later anyway?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why oats are seeded in bushels and how the 32 lb/bu weight affects the lot.
- [ ] The planting dialog shows bu/ac, seeds/ac, frost exposure and cost before commitment.
- [ ] A damp bin shows mould risk and a concrete airflow or sale recommendation.
- [ ] Feed and food grade are clearly distinguished with the reason for the grade.
- [ ] The nurse-crop option changes something visible in the field plan.

## Core dependencies (out of scope)

- The actual seed-rate conversion, test-weight profile and mould/spoilage model.
- The nurse-crop interaction model.
- The small-grain disease and frost model.
- Feed and food market pricing.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - The unit chain stops at one multiplication: the form suggests `seed_units` but never shows pounds, seeds or bags, and the 32 lb/bu seed weight is never named (`action-catalog.ts:1317-1365`). - still open
  - Test weight is settled in the field explain block (`observe.ts:852-854`) yet appears in no lot, grade or price surface - the glossary defines it (`glossary.ts` `test-weight`) but the UI never uses it. - still open
  - Frost exposure is missing at planting and as a field chip; only the generic sub-10 °C soil-temperature warning exists (`season-plan.ts:85-93`). - still open
  - The nurse-crop card has no control behind it: the engine observation can carry a companion (`observe-views.ts:2841`), but the planting form cannot. - still open
  - Bin mould risk is reduced to boolean badges in the crop desk (`crop-plan.ts:391-425`) even though the storage desk has richer holding data; there is no airflow action to act on the advice. - still open
  - Harvest readiness is one generic 15% gate, so oats' 16% severe gate and test-weight shrink are invisible. - still open
  - No feed/food channel comparison with grade requirements, and no rejection-with-fallback card. - still open
  - No crop-specific empty state or teaching moment. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
