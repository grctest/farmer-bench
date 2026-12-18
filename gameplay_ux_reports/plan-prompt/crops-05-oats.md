# Oats - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/crops-05-oats.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - oats exist in the catalog (2.5 bu/ac seed rate, 32 lb/bu bushel weight, 13% drying gate, 16% severe gate) and the generic crop loop reads those numbers into a CropCard, a harvest-readiness card and a test-weight gauge. But the one thing the prompt is about - the bushel is not a bushel - never becomes a visible conversion chain: the plant form asks for a bare `seed_units` number with no unit (`action-fields.ts:540-541`), the "Population (bu)" gauge multiplies the seed rate by acres instead of converting to plants (`crop-desk.tsx:748-776`, `:1063-1078`), and no screen ties 32 lb/bu to pounds, seeds, bags, grade and price. Nothing moved materially since the previous report; the empty state still teaches nothing and there is no oats nurse-crop card, bin card or feed/food comparison.

## What the prompt asks for

- Teach that oats are seeded in bushels per acre, not seeds per acre, and that 32 lb/bu touches the moisture model, lot accounting and price.
- Make the early planting window a real opportunity and a real frost risk.
- Give the nurse-crop option a visible purpose and a visible trade-off.
- Show the mould/high-airflow storage story so a damp lot is dangerous in an understandable way.
- Distinguish feed-grade from food-grade oats at sale.
- Guided Farm: early-spring plan board, a Today frost warning, the Field card and the Market feed/food split.
- Manual: crop guide, seed calculator, nurse-crop picker, Field drawer and plant/scout/harvest/store/sell forms.
- An AI cockpit Oats job card with the seed-rate conversion, stage timeline and grading/channel decisions.
- A planting receipt with acres, bu/ac entered, bags bought, cost, frost exposure and the round spent.
- Accessibility: every unit labeled, inline validation, mould risk as text plus icon plus color, keyboard-complete seed entry and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Oats guide with a "Why bushels?" card | partial | partial | no | `CropCard` shows name, category, seed rate, maturity and stand life (`crop-desk.tsx:387-452`); the guide grid repeats them (`:1690-1744`); the seed-rate row prints `2.5 bu/ac` (`:430-438`); the glossary defines test weight but no bushel or seed-rate term (`glossary.ts:116-121`) |
| Seed calculator: bu/ac → pounds → seeds → bags | partial | partial | no | The suggested seed quantity is acres x rate (`action-catalog.ts:2930-2969`), but `seed_units` gets no label or unit (`action-fields.ts:540-541`, `field-work.ts:296`); the "Population (bu)" gauge multiplies rate by acres (`crop-desk.tsx:748-776`, `:1063-1078`); the engine's 15,500 seeds/lb for oats is server-side only (`catalog/seed-populations.ts:78`) |
| Early window as opportunity and frost risk | partial | partial | no | The guided season prints the Mar 20 - Apr 25 window and optimum (`season-plan.ts:114-127`); the frost gate refuses at submit (`registry-work-order-planting.ts:174-197`, `:1543-1586`); the weather card shows 7-day min temperatures with a frost glyph (`weather-card.tsx:47-57`, `:117-135`) |
| Nurse-crop picker with a trade-off | partial | partial | no | An `oats_nurse` companion profile exists with a 0.9 competition factor (`intercropping.ts:62-68`) and `plant_intercrop` accepts it (`tools/registry/intercropping.ts:26-31`); the Companion ribbon names a standing companion (`field-desk.tsx:446-492`); there is no oats nurse-crop card or two-crop effect preview in the plant flow |
| Mould / airflow storage story | partial | partial | no | Storage hints give moisture, temperature, wet-holding and a heating sentence (`storage-desk.tsx:240-367`); grain guidance is a sentence plus recommendation (`lot-quality.ts:796-839`); the dry-grain action exists (`action-catalog.ts:834-840`); no airflow control is in the action catalog |
| Feed-grade versus food-grade at sale | partial | partial | no | The price board lists channels with units (`market-desk.tsx:632-664`, `:1174`); the buyer board lists counterparties (`:1288-1303`); the sale wizard lists the lot grade and net quote (`grain-sale-wizard.tsx:123-172`, `:188-213`); no feed/food comparison card with requirements |
| 32 lb/bu carried through moisture, lot and price | partial | partial | no | Bushel weights are canonical (`units.ts:29-37`, oats 32 at `:34`); handling bands are published (`grain-handling.json:72-91`); the inspection gauge uses the catalog typical weight (`lot-quality.ts:300-315`); the harvest readiness card reads the bands (`crop-plan.ts:780-936`) |
| Harvest moisture, severe gate, lodging | partial | partial | no | Moisture bands, the 16% severe gate and drydown estimate (`crop-plan.ts:834-904`); no lodging or shatter warning before harvest anywhere in the frontend |
| Empty-state "first crop" lesson | no | no | no | The empty message is "No crops in the catalog" (`crop-desk.tsx:1671-1674`) |
| AI job card with conversion and grading | no | no | partial | The cockpit is a generic season-job launcher plus log/timeline (`AIScreen.tsx:331-388`, `live-output.tsx:71-170`) |
| Accessible seed entry and stacked chain | partial | partial | no | Number control has min/max/step, a slider for narrow ranges and no silent clamp of typed values (`action-inputs.tsx:676-682`, `:685-693`, `:731-780`, `:785-798`); no live-region chain exists to make accessible |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The seed field is unitless and crop-dependent: `plant_field` takes `seed_units` in each crop's first catalog rate unit (`field-work.ts:296`), which is seeds/ac for most crops and bu/ac for oats (`oats.json:33-38`), but the form labels neither the number nor the unit and sets no upper bound (`action-fields.ts:540-541`).
- The 32 lb/bu chain is never shown: the only conversion is the server-side seed count (`catalog/seed-populations.ts:78`) and bushel table (`units.ts:29-37`); the client shows a single "Population (bu)" gauge (`crop-desk.tsx:1068-1077`), which is not a population at all.
- Frost exposure is absent from the planting decision: the engine gate runs at submit (`registry-work-order-planting.ts:174-197`, `:1543-1586`), and the weather card is a separate panel (`weather-card.tsx:117-135`); the plant form has no forecast line, no protected buffer and no override consequence.
- The nurse-crop choice has no oats-specific surface: the engine profile and tool exist (`intercropping.ts:62-68`, `tools/registry/intercropping.ts:26-31`), but the ribbon only reports a standing companion (`field-desk.tsx:446-492`) and nothing states what oats as a nurse crop does to either crop before commitment.
- The damp-bin story is scattered: a hint sentence in Storage (`storage-desk.tsx:240-367`), a guidance sentence in lot quality (`lot-quality.ts:796-839`), and a dry action (`action-catalog.ts:834-840`) with no airflow control; there is no single bin card that shows moisture, temperature, days held, mould risk and the three choices with their discounts.
- Safe moisture for each crop is duplicated in the client (`lot-quality.ts:784-794`, oats at 13%) instead of read from the handling profile (`grain-handling.json:86`, 12-13%), so it can drift from the engine.
- Feed and food grade are not compared: the player sees buyer rows and a grade string (`market-desk.tsx:1288-1303`, `grain-sale-wizard.tsx:188-213`) without the requirements or the reason a lot grades one way.
- The empty state teaches nothing (`crop-desk.tsx:1671-1674`).
- (fixed) The number control no longer clamps typed values behind the player's back; an unrepresentable value keeps its text and its inline error (`action-inputs.tsx:759-768`). The remaining gap is that the seed field declares no band to validate against (`action-fields.ts:540-541`).
- (new) The stand gauge's "target" means different things by crop: oats' target is the raw planted seed count (1,240,000) while canola's is the expected emerged count (393,250), so a normal oats stand reads about 85% of target while a normal canola stand reads 100%, with no crop-specific explanation (`timing-curves.ts:495-524`, `field-stand-card.tsx:504-540`).
- (new) The weather panel that could carry frost exposure shows temperature and a glyph but no oats frost threshold, and the plant form never reads it (`weather-card.tsx:117-135`, `action-fields.ts:540-563`).

## Proposed UX

- **Oats guide, "Why bushels?" card.** One worked example with every unit: `2.5 bu/ac x 32 lb/bu = 80 lb/ac`, then pounds to seeds (`15,500 seeds/lb` from the engine), then seeds to bags. A note that the same bu/ac seed rate is a different weight for wheat (60 lb/bu) and sorghum (56 lb/bu), so "a bushel is a bushel" is the misconception to kill (`units.ts:29-37`).
- **Seed calculator in the plant form.** Acres and bu/ac rate at the top, then a live chain: pounds, seeds, bags, cost and cash after, as one `aria-live` sentence. The 32 lb/bu weight is always named, every value carries its unit, and an out-of-band rate shows the allowed band and a reason at the field instead of clamping silently.
- **Planting frost line.** The forecast minimum, the frost threshold, this field's protected buffer and the consequence of overriding, written as a sentence with a date rather than a code.
- **Nurse-crop card.** A companion picker with "what this does", a competition warning and the effect on both crops, reachable from the plant flow and repeating on the field card while the companion stands.
- **Bin card.** Moisture %, temperature, days held, airflow status, a mould-risk meter with a plain recommendation, and three actions side by side: run airflow, dry, or sell now with the discounts shown.
- **Feed vs food grade card.** The same lot shown against both channels, with each grade's requirements and the reason it does or does not qualify, then the net settlement.
- **Harvest panel.** The 16% severe gate, a lodging/shatter warning after wind or a wet spell, and a drydown forecast.
- **Empty state.** "No oats yet" with a short "first crop in the ground" lesson and a plant button.
- **AI cockpit card.** Read-only: the seed conversion chain, stage timeline, lot grade and each channel decision with a one-sentence reason.

## Data and server needs

- Publish the crop seed rate unit and seed count per pound to the client so the conversion chain can be computed once, with the 32 lb/bu weight named (`catalog/seed-populations.ts:78`, `units.ts:29-37`).
- Label `seed_units` in the plant form from the crop's rate unit instead of leaving it bare (`action-fields.ts:540-541`).
- Surface the field weather outlook in the plant sheet (`weather-card.tsx:117-135` shows how the forecast reaches the client today) along with the frost gate threshold and buffer (`registry-work-order-planting.ts:187-198`).
- Expose an airflow/aeration action or bin status if the engine models fan hours; otherwise say airflow controls are not modeled (`storage-desk.tsx:240-367`).
- Publish feed and food channel requirements and a per-lot eligibility verdict.
- Publish nurse-crop interaction effects for the companion picker (`intercropping.ts:62-68`).
- Move the per-crop safe moisture defaults in `lot-quality.ts:784-794` to the handling profile projection (`grain-handling.json:86`).

## Accessibility

- The seed chain updates as a single live-region sentence: "2.5 bushels per acre on 40 acres: 100 bushels, 3,200 pounds, about 49.6 million seeds, 62 bags."
- Acres and rate accept typed values, errors appear inline with `role="alert"`, and steppers meet 44 px (`action-inputs.tsx:731-780`).
- Mould risk uses text, icon and color; the airflow recommendation is a sentence, not just a gauge.
- The nurse-crop comparison reads as a list in screen readers.
- The bu/ac to bags chain stacks vertically at 360 px with no horizontal overflow, and charts have table alternatives.

## Player mental model and learnability

- **Prerequisites:** the student can plant a crop, knows what a test weight is from corn or wheat, and has opened a bin card.
- **Likely misconception:** a bushel is a bushel. The seed calculator shows the 32 lb/bu chain with every unit named.
- **First success:** plant early, watch the bu/ac rate convert to bags, and harvest a lot whose 32 lb/bu carries into grade and price.
- **Teaching order:** the early window and frost risk, the seed-rate unit, test weight, nurse cropping, harvest moisture, bin airflow, feed versus food grade.
- **Safe practice:** the calculator previews the conversion before purchase, and the nurse-crop card states its trade-off before commitment.

## Usability risks

- **Entering a seed rate in the wrong unit** - prevention: the calculator labels bu/ac and seeds/ac side by side with inline validation; recovery: the field keeps the entered acres and asks for a corrected rate.
- **Ignoring a damp bin** - prevention: the mould meter pairs a sentence with the airflow recommendation; recovery: the bin card offers airflow, drying or immediate sale with discounts shown.
- **Expecting food grade without the grades** - prevention: the food card lists test-weight, moisture and dockage requirements; recovery: a rejection names the reason and the feed fallback.
- **Planting into frost** - prevention: the frost line appears in the plant dialog; recovery: a frost event shows stage, loss and the replant option.
- **A damp-lot reading disappearing because the meter has no number** - prevention: the meter always shows moisture, temperature and days held as text; recovery: a missing sensor value reads "not published" and asks the player to check, never a comfortable zero.
- **An out-of-band rate silently clamped** - prevention: the rate field validates with the band and a reason at the field; recovery: the acres are kept and the player is asked for a corrected rate. The number control already refuses to clamp typed values (`action-inputs.tsx:759-768`), so the missing piece is the band itself on the seed field.

## Emotional experience and pacing

- **Before:** the eager start-of-spring feeling - first crop in the ground.
- **During:** quick, low-friction work with one eye on the bin moisture.
- **After:** either a clean sale, or a salvaged feed lot that still taught something.
- **Peak and ending:** the first test-weight reading on the lot card is the peak; the feed-versus-food split at the market desk is the ending. Remove the sense that oats are a throwaway crop.

## Juice and feedback moments

- **Seed calculator converts** (level 1): bu/ac rolls into pounds, seeds and bags with each unit labeled, ending on exact values; reduced motion: all values appear at once; sound: none.
- **Bin mould risk rises** (level 2): the meter warms from green to amber and the airflow sentence appears; reduced motion: static meter with the sentence; sound: none.
- **Food-grade lot accepted** (level 3, milestone): the grade stamp lands on the lot card and the premium line fills; reduced motion: stamp and premium appear highlighted; sound: opt-in stamp thunk.

## Open questions

- Does the 32 lb/bu story land in one season, or does it need a side-by-side with wheat's test weight?
- Is the nurse-crop trade-off visible enough to be a real choice rather than a tutorial nudge?
- At what moisture does a student actually react to the bin warning instead of selling later anyway?

## Acceptance criteria

Status: none met in full; the 32 lb/bu gauge, the severe gate and the unit-carrying price rows are partial.

- [ ] A student can explain why oats are seeded in bushels and how the 32 lb/bu weight affects the lot.
- [ ] The planting dialog shows bu/ac, seeds/ac, frost exposure and cost before commitment.
- [ ] A damp bin shows mould risk and a concrete airflow or sale recommendation.
- [ ] Feed and food grade are clearly distinguished with the reason for the grade.
- [ ] The nurse-crop option changes something visible in the field plan.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or bin id appears on a player surface; bins are chosen by name and the seed chain reads in words.
- [ ] Acres and the bu/ac rate are bounded, unit-labeled and defaulted, and an invalid entry is explained at the field instead of clamped.
- [ ] The calculator shows the full 32 lb/bu chain with cost and cash after before commitment, and the planting ends in a receipt.
- [ ] The bin card's mould risk is text plus number, is announced, and a missing sensor value reads "not published", not zero.
- [ ] The calculator is keyboard complete and overflow-free at 360 px.
- [ ] A test names the behavior: entering acres and a bu/ac rate renders pounds, seeds and bags with the 32 lb/bu weight named.

## Core dependencies (out of scope)

- The actual seed-rate conversion, test-weight profile and mould/spoilage model.
- The nurse-crop interaction model.
- The small-grain disease and frost model.
- Feed and food market pricing.
