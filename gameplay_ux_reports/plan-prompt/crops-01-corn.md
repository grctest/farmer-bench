# Corn (field) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-01-corn.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Corn has a real end-to-end toolchain and the dashboard already reads field stress and risk chips, planting windows, soil-temperature gate, rotation effect, harvest moisture bands, nitrogen uptake and storage lot passports, but the corn guide is a generic crop card, the planting preview openly says the insurance deadline is not published, the spray form has no pollinator adjacency, and the bin and sale surfaces do not tie a yield loss to a named cause or a graded ticket to the price the student receives.

## What the prompt asks for

- Make corn the approachable "learn the season" crop: plant → tend → harvest → store → sell with no hidden step.
- Teach the four corn levers in plain language: planting timing, nitrogen, water at flowering and harvest moisture.
- Make the continuous-corn penalty and the soybean/alfalfa rotation credit visible before committing a field.
- Turn every yield loss into a named, explainable cause.
- Show storage as a real decision: dry, aerate, sell now, or gamble on price and risk spoilage.
- Reward stewardship: no sprays beside foraging hives, safe bin entry, no over-application of nitrogen on wet ground.
- Provide the corn guide, field card, planting dialog, nitrogen planner, harvest readiness panel, grain ticket and lot card, bin and dryer workspace, market desk and empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Corn guide with season ribbon and soil likes | no | partial | no | Generic `CropCard` name/category/seed rate/maturity/stand life `crop-desk.tsx:384-460`; `cropGuide` reads only catalog fields `crop-plan.ts:546-597` |
| Field card stage timeline and stress chips | partial | partial | partial | Stress chips `crop-plan.ts:71-187`, risk chips `201-450`, rendered `crop-desk.tsx:1810-1830`; field desk `field-desk.tsx:248`; no stage timeline on the field card |
| Planting dialog: window, soil-temp gate, insurance | partial | partial | partial | Window, optimum window, 10 °C gauge and rotation effect in the crop-season wizard preview `season-plan.ts:127-166`; insurance deadline printed as "not published to this view" `season-plan.ts:154-160` |
| Planting form inputs bounded and defaulted | partial | partial | no | `plant` form has only optional variety, seed lot, population factor and depth `action-fields.ts:316-318`; engine binds machine and operator `field-work.ts:290-300` |
| Rotation penalty/credit before commit | partial | partial | no | `rotationHint` `crop-plan.ts:491-546`; rotation line in the wizard `season-plan.ts:161-178`; no 5/10/15% continuous-corn comparison |
| Nitrogen planner with uptake and leaching | yes | yes | partial | `NitrogenPlanner` `crop-desk.tsx:1245-1377` with MRTN, credits, flux and leaching warning; projection engine-owned |
| Water at flowering visible | partial | partial | partial | Soil-water band and stress chips `crop-plan.ts:39-70,71-187`; field environment board `field-desk.tsx:1197+`; no flowering-specific note |
| Harvest readiness with moisture bands | yes | yes | partial | Panel `crop-desk.tsx:2057-2120`; logic `crop-plan.ts:758-917` labels estimate, market, storage and severe bands |
| Pollinator hazard before a flowering spray | partial | partial | no | Engine prices bee-hazard exposure `field-work.ts:374`; bloom/pollinator alerts surface in Sprayer care `sprayer-hygiene-card.tsx:60-75`, not in the spray form |
| Storage decision: dry, aerate, sell, risk | partial | partial | partial | Structure risk and lot passport `storage-desk.tsx:168-240,550-860`; bin strip `crop-plan.ts:963-1017`, `crop-desk.tsx:1594`; no spoilage clock with cost of each option |
| Graded ticket and "how this price was built" | partial | partial | no | Guided sale estimate and price ladder `grain-sale-wizard.tsx:100-270`; settlement preview `action-dialog.tsx:983-1074`; no graded ticket expander |
| Named cause for every yield loss | partial | partial | no | `lossExplanations` from alerts `crop-plan.ts:928-962`, `crop-desk.tsx:1593`; harvest attribution `crop-desk.tsx:1376+`; not every loss is attributed |
| Empty states with a next step | partial | partial | no | Generic "No field records match" `field-desk.tsx:1450-1455`; no "No corn on the farm yet" walkthrough |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- The corn guide is generic. `CropCard` (`crop-desk.tsx:384-460`) shows name, category, seed rate, maturity and stand life; there is no season ribbon, no "This crop likes / struggles with" chips, no rotation-memory explainer and no "What can go wrong" checklist.
- The planting deal is incomplete. The wizard preview shows the window, optimum window, soil-temperature gauge and rotation effect (`season-plan.ts:127-178`), but the insurance deadline is explicitly absent (`season-plan.ts:154-160`), the cost breakdown lives only in the generic engine preview, and the planting form itself has four optional inputs (`action-fields.ts:316-318`).
- Continuous-corn pressure is a single rotation line. `rotationHint` (`crop-plan.ts:491-546`) reports acceptance and a penalty factor, but there is no comparison of corn-after-corn versus corn-after-soybean at the moment of choice.
- Water at flowering is only a generic moisture chip (`crop-plan.ts:71-187`); there is no pollination note or "water short at flowering" framing tied to the stage.
- The spray form has no pollinator adjacency. The engine prices the exposure (`field-work.ts:374`) and the Sprayer care card lists bloom alerts (`sprayer-hygiene-card.tsx:60-75`), but the decision dialog does not name the hives or the fields.
- Storage is a status board, not a decision: the storage desk shows structure risk and lot passports (`storage-desk.tsx:168-240,550-860`), and the crop desk shows a bin strip (`crop-plan.ts:963-1017`), but there is no per-lot card that puts drying cost, aeration, sell-now discount and spoilage risk side by side.
- The market ticket is an estimate. The guided sale shows an estimate ladder and a gate banner (`grain-sale-wizard.tsx:100-270`), and the record detail has a settlement estimate (`market-desk.tsx:1080-1110`), but there is no graded ticket with test weight, dockage and shrink and a "how this price was built" expander that matches what the student receives.
- Yield-loss causes come only from alert text (`crop-plan.ts:928-962`); a loss with no alert has no named cause, and there is no "why this yield" expander on the harvest result.
- No corn-specific empty state or first-planting walkthrough.

## Proposed UX

- **Corn guide (hero card):** season ribbon with planting window, optimum band, final planting day and harvest window; `likes / struggles with` chips from catalog soil and weather fields; a rotation-memory strip showing last three crops with the penalty or credit; `What can go wrong` linking to scouting. One card, one scroll, no extra panel.
- **Field card:** stage timeline (planted → emergence → vegetative → flowering → grain fill → mature), stand count, and a chip row for water, nitrogen, heat and disease; each chip expands to a short "why" card with stage, cause and mitigation. A pollination note appears only at flowering.
- **Planting dialog:** variety comparison table with maturity and trait notes, population bounded to the hybrid's range with the recommended default, depth in cm with a step, the soil-temperature gauge against the 10 °C gate, trafficability, the cost breakdown with cash after, and the insurance final-planting marker on the ribbon. When the engine does not publish the insurance date, the marker is labelled `not published` rather than omitted.
- **Rotation compare:** corn after corn versus corn after soybean/alfalfa with the penalty or credit in bushels and dollars, shown before confirming.
- **Harvest readiness:** moisture gauge against the market and safe-storage bands, severe warning, drydown estimate, matched-header check, and expected shrink and drying cost before the combine is booked.
- **Bin workspace:** each bin a card with moisture, temperature, days held, aeration state and spoilage risk; a bad bin offers `dry`, `aerate`, `sell now at a discount` and `hold` with each option's cost and risk.
- **Grain ticket:** grade, test weight, moisture, dockage, and a `how this price was built` expander with every term unit-labelled, always equal to the settlement preview.
- Primary flow: idle field → guide → plant (window + gate + insurance) → stage and stress cards → harvest readiness → bin → ticket → sale.

## Data and server needs

- Publish the insurance final-planting day to the crop view so the ribbon marker is real (`season-plan.ts:154-160` currently says it is not published).
- Add the continuous-corn penalty and rotation credit as typed fields from the rotation seam already summarized by `RotationAcceptanceView` (`protocol.ts:3040-3060`).
- Project a flowering/pollination water status, not just generic moisture, if the engine tracks it; otherwise the card must say `not published`.
- Expose pollinator adjacency (hives, bloom, distance) to the spray form, or surface the engine's bee-hazard verdict in the preview before confirm (`field-work.ts:374`).
- Add per-lot storage decision fields: drying cost, aeration state, spoilage risk and the current sale discount (`storage-desk.tsx` reads lots; the dryer batch queue is not persisted, `equipment-desk.tsx:2530-2532`).
- Make the graded ticket a typed projection of the settlement, with grade, test weight, moisture, dockage and each price term; the market record fields are currently free-form.
- Carry the harvest attribution to the journal entry so a loss names its cause.

## Accessibility

- Full keyboard path for plant → tend → harvest → store → sell, focus visible on every card and dialog, each dialog opening focused on its first field, trapping focus, closing on Escape with a discard guard and returning focus to the field card.
- Units always labelled (bu/ac, lb/ac, °C, mm, %, $/bu, acres); a settings toggle changes the display unit without changing the value.
- Stress chips pair colour with an icon and text; grade and moisture never rely on colour alone.
- The stage timeline and season ribbon honour reduced motion; no essential information is carried only by animation.
- Numbers use grouped thousands and a consistent cents format; every price shows its unit.
- At 360 px the field card, planting dialog and bin workspace stack in one column with no horizontal overflow; steppers meet 44 px; the stage timeline scrolls as a labelled region.
- Axe-clean with the planting dialog and grain ticket open; `Plant`, `Harvest` and `Sell` match their visible labels.

## Player mental model and learnability

- **Prerequisites:** the student can read a field tile (crop, stage, acres) and knows a crop season has planting, growing and harvest windows.
- **Likely misconception:** rain equals enough water. The model tracks soil moisture, so a wet week can still leave the profile short at flowering; the field card shows rainfall and moisture separately.
- **First success:** plant one field with the window ribbon and the 10 °C gate visible, then watch the stage advance after a phase.
- **Teaching order:** field selection, planting window and soil temperature, nitrogen basics, harvest moisture, storage and sale.
- **Safe practice:** a starter field or practice mode makes the first planting low-stakes, and the corn guide stays one click from the field card.

## Usability risks

- **Reading the moisture band as a target** - prevention: label it as a range with text ("13-15% safe storage, 15-20% market"); recovery: the harvest panel explains the trade-off before the combine is booked.
- **Committing a field without seeing the rotation penalty** - prevention: the rotation-fit hint sits beside the picker; recovery: the preview shows the penalty in bushels and dollars and can be cancelled.
- **Losing the planting form after a rejection** - prevention: validate inline; recovery: keep every value and link the error to the field.
- **Trusting a yield band as settled** - prevention: every projection is marked "estimate" and the graded ticket is visually separate; recovery: the journal places estimate beside actual.
- **A moisture or price with no unit** - prevention: every gauge and ticket value carries its unit and the band it sits in; recovery: the price expander shows each term with its unit.
- **Spraying beside hives without noticing** - prevention: the bee-hazard line appears in the spray preview; recovery: the field and hive list links from the warning.

## Emotional experience and pacing

- **Before:** curiosity and ownership - "which field fits corn?".
- **During:** focus, with a little tension at the planting window and at tassel weather.
- **After:** relief and pride at harvest; honesty, not shame, when the yield falls short.
- **Peak and ending:** the combine bringing in a graded lot is the peak; the market ticket is the ending. Both should feel earned and legible.

## Juice and feedback moments

- **Planting confirm** (level 2): the stage chip crossfades and cash rolls to the new value; reduced motion: instant tile flash with the result strip; sound: opt-in dry papery click.
- **Stress chip expands** (level 1): a short why card with stage, cause and mitigation; reduced motion: same; sound: none.
- **Harvest** (level 3, earned): the yield counts to the exact value, the bin fills and the moisture gauge settles; reduced motion: final values with a highlight; sound: opt-in rustle.
- **Badly stored lot** (level 2): the spoilage clock advances in warm amber, not alarm red; reduced motion: static clock; sound: none.

## Open questions

- What is the smallest starter field that makes the first planting meaningful without overwhelming a new student?
- Should the corn guide open automatically on first visit, or wait until the player asks?
- Which yield-loss cause is most common in a student's first season, and is it the one the UI explains best?

## Acceptance criteria

- [ ] A student can go from empty field to sold corn without reading JSON or a tool name.
- [ ] The planting dialog shows the window position, soil-temperature gate and insurance deadline (or an honest `not published`) before the player commits.
- [ ] Every yield-loss event has a named cause, a magnitude and a suggested response in the journal.
- [ ] The harvest panel previews moisture, shrink, drying cost and storage risk before the combine is booked.
- [ ] A badly stored lot visibly loses value, and the bin card explains why.
- [ ] Every sale channel shows the same graded settlement the player actually receives.
- [ ] A rejected or unsellable lot has a defined next action and never turns into unexplained cash.
- [ ] A flowering spray beside hives shows the hazard before the player confirms.
- [ ] No raw tool name, lot id or JSON appears on the field card or the grain ticket; ids live only in hover titles.
- [ ] The planting inputs are bounded, unit-labelled and defaulted, and the soil-temperature gate is shown before Confirm.
- [ ] Every number on the harvest panel and market desk is unit-labelled, and every projection is marked as an estimate.
- [ ] Planting and selling each end in an in-dialog receipt, not a toast.
- [ ] A 360 px render of the planting dialog has no horizontal overflow, and axe reports no serious or critical violations.
- [ ] A test would fail if the harvest moisture estimate lost its `estimate` label.

## Core dependencies (out of scope)

- The physiological yield model, weather generation, disease pressure and nutrient uptake curves that decide the actual bushels.
- The market price simulation and the scoring formula that converts a season into a FarmBench score.
- Catalog data for varieties, machine capacities and grain-handling profiles.
- Cross-year save semantics needed by any crop whose harvest crosses the season boundary.
