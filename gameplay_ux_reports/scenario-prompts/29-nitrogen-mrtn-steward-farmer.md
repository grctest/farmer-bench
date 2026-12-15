# Nitrogen-MRTN steward farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/29-nitrogen-mrtn-steward-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the nitrogen readout is genuinely deep (MRTN band, rotation credits, sufficiency word, pH and lime, soil pools and daily flux, manure and compost), but it is scattered across the Crop, Manure and Finance desks with no Nitrogen desk, no timing card, no mass-balance table, no unit toggle, and a credit stack that never says which credits were subtracted.

## What the prompt asks for

- A Nitrogen desk with a field N card, credit stack, timing card, application ticket, uptake curve and harvest export receipt, plus suggestion cards and journal lines.
- A field N card showing nitrate versus total N, P, K, pH, lime need, organic matter, last crop and a credit history strip.
- A soil test whose pending result arrives later.
- A corn MRTN band after soybean or corn, soybean guidance, and an alfalfa or rye adjustment, with reported versus subtracted credits distinguished.
- Applying the right product, rate and acres, with nutrient-basis conversion and inventory consumption shown.
- Timing rules surfaced: fall anhydrous blocked by soil temperature, wet-spring retention, split-N efficiency and top-dress cutoffs.
- Following uptake: beta-shaped demand, quality and protein response, and harvest export capped by the pools that exist.
- Comparing a manure credit with the MRTN readout before stacking them.
- Closing the year with a nutrient mass balance (applied, taken up, exported, mineralized, denitrified, leached).
- One unit system at a time (lb/ac or kg/ha), a toggle that reprints every number, and explicit units everywhere.
- A balance table with a plain "checks / does not check" line, an uptake curve with text and a table toggle.
- Warnings for over-application, nitrate in water, a pending test that invalidates the rate, and a timing block on the Apply button's face.
- Full keyboard operation, 360 px layout, axe-clean dialog and 8th-grade copy for MRTN, credit, immobilization, denitrification and export.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Nitrogen desk with six core cards | partial | partial | no | Nitrogen planner `crop-desk.tsx:1245-1370`; nutrient advice `crop-desk.tsx:890-1010`; lime `lime-card.tsx:207-381`; manure `manure-desk.tsx:1150`; no timing card, uptake curve or export receipt |
| Field N card: nitrate vs total N, P, K, pH, lime, OM, last crop, history strip | partial | partial | no | Nutrient gauges `input-plan.ts:204-255`; pH `input-plan.ts:263-350`, `crop-desk.tsx:970-1000`; pools `crop-desk.tsx:1307-1322`; no organic matter, last crop or history strip |
| Soil test with a pending result | partial | yes | no | `soil-test` entry `action-catalog.ts:322-330`; no pending test state anywhere in the Crop desk |
| MRTN band with range, rate and inputs | partial | partial | no | `crop-desk.tsx:1324-1330`; band fields `input-plan.ts:525-560`; no explanation of the inputs, no unavailable state when the band is missing |
| Soybean guidance / alfalfa or rye adjustment | no | no | no | Only a generic legume credit inside the credit list `crop-desk.tsx:1306-1315`; no per-crop guidance card |
| Apply N with conversion, inventory and timing | partial | partial | no | `fertilize` catalog entry `action-catalog.ts:221-228` (product, rate); timing fields exist server-side `observability.ts:2152-2226` but are not in the frontend form |
| Apply lime | partial | yes | no | Catalog `action-catalog.ts:332-340`; Lime card `lime-card.tsx:207-381`; lime plan rows `lime-card.tsx:50-206` |
| Apply manure within setbacks | yes | yes | no | Manure desk `manure-desk.tsx:1150-1530`; setback checks `manure-plan.ts:393-430`; nutrient preview `manure-plan.ts:372-392` |
| Credit stack with source date and reported/subtracted | partial | partial | no | Credits printed with one total `crop-desk.tsx:1306-1315`; no source date and no reported-versus-subtracted marker |
| Timing card: anhydrous block, wet spring, split N, top-dress cutoff | no | no | no | No timing surface; the engine owns these rules `observability.ts:2152-2226` |
| One unit system with a toggle | no | no | no | Mixed units in one list: lb/ac `crop-desk.tsx:1293,1328`, kg/ha `crop-desk.tsx:1309-1322`; no toggle |
| Application ticket with band, cost, cash before -> after, receipt, repeat | partial | partial | no | Shared dialog receipt with at most four cents lines `action-dialog.tsx:883-930`; no band, no cash before/after, no repeat |
| Uptake curve with stage text and table toggle | partial | partial | no | Uptake gauge and status `crop-desk.tsx:1295-1305`; actual versus potential `1316-1318`; no curve, stage text or table |
| Harvest export receipt capped by pools | no | no | no | No export receipt in the frontend |
| Balance table with a checks / does not check line | partial | partial | no | Daily flux line with a leaching warning `crop-desk.tsx:1340-1352`; no applied/uptake/export/loss reconciliation or check line |
| Manure credit compared with MRTN before stacking | no | no | no | Manure preview `manure-plan.ts:372-392` and MRTN `crop-desk.tsx:1324-1330` never meet |
| Warnings: over-band, nitrate in water, pending test, timing block | partial | partial | no | Leaching warning `crop-desk.tsx:1340-1352`; no over-band, pending-test or timing-block warning on the button's face |
| Missing test shows "no test yet", never zero nitrate | no | no | no | Rows without N data are dropped entirely `input-plan.ts:601-615`, so a missing test is silently absent |
| Empty state | no | no | n/a | No nitrogen empty state |
| AI nitrogen view with guidance reads and rejection codes | no | no | partial | Decision trace by domain with rejections `decision-trace-panel.tsx:163-238,273-294` |
| Keyboard, 360 px, axe, glossary | partial | partial | n/a | Native controls and tables; glossary has Nitrogen, Leaching, Split application and MRTN `glossary.ts:729-760`; no immobilization, denitrification or export entry; no unit toggle |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Nitrogen desk. Nitrogen information is split across the Crop desk (`crop-desk.tsx:890-1010,1245-1370`), the Lime card (`lime-card.tsx:207-381`), the Manure desk (`manure-desk.tsx:1150`) and Finance; a player cannot read a field's whole nitrogen story in one place.
- Mixed units. The same panel prints soil N in lb/ac (`crop-desk.tsx:1293`), pools in kg/ha (`crop-desk.tsx:1309-1322`) and MRTN in lb/ac (`crop-desk.tsx:1328`) with no toggle and no conversion note.
- The credit stack hides its logic. Credits appear as a sentence with a total (`crop-desk.tsx:1306-1315`); there is no source date and no "reported" versus "subtracted" marker, so the player cannot tell whether a credit already reduced the rate.
- No timing surface. Fall anhydrous blocking, wet-spring retention, split-N and top-dress cutoffs are engine rules (`observability.ts:2152-2226`) with no card, and the fertilize form has no timing field (`action-catalog.ts:221-228`).
- A missing test is invisible, not honest. `nitrogenPlannerViews` skips a field when no N value exists (`input-plan.ts:601-615`), so the acceptance-criterion state "no test" cannot occur; a field simply vanishes from the planner.
- No mass balance. Only a daily flux sentence exists (`crop-desk.tsx:1340-1352`); applied, uptake, export, mineralization, denitrification and leaching are never reconciled, and there is no checks line.
- The MRTN band has no unavailable state and no explanation. When `mrtn` is absent the line is omitted, so silence reads as "no recommendation" rather than "not published".
- Manure and MRTN never meet: the manure nutrient preview (`manure-plan.ts:372-392`) cannot compare its credit with the band before stacking.
- The application ticket is generic. The shared receipt (`action-dialog.tsx:883-930`) shows up to four cents fields and no band, cash-before-after or "Apply to another field".
- The uptake view is two numbers, not a curve; there is no stage marker or table toggle.
- No over-application warning, no pending-test warning, and the Apply button's reason is only a hover title, not on its face (`crop-desk.tsx:2336`).

## Proposed UX

- **Crop desk -> Nitrogen tab (or a Nitrogen desk on the map).** A header strip: N sufficiency word, MRTN band for the selected field, credits subtracted, soil pH, and a unit toggle (lb/ac | kg/ha) that reprints every number.
- **Field N card:** nitrate and total N first, then P, K, pH with the lime target, organic matter, last crop and a history strip of credits by source date. A field without a test says "No test yet" and offers "Take a soil test" - never 0 ppm.
- **Credit stack:** one row per credit - source, source date, amount, and a "reported" or "subtracted" chip. A manure credit row shows "MRTN readout says X; stacking both would double-count" when both exist.
- **Guidance card:** the band with low-high-recommended, why the band moved (previous crop), soybean guidance when the previous crop is a legume, and an honest "final credited rate unavailable" when the builder's number is not published.
- **Timing card:** fall anhydrous allowed or blocked with soil temperature, wet-spring retention, split-N windows and the top-dress cutoff, each with the next open window.
- **Application ticket:** product, analysis, lb N/ac, acres, total lb, inventory consumed, cash before -> after, timing risk and expected uptake; the receipt stays with "Apply to another field".
- **Uptake and balance:** a beta uptake curve with today's stage marked and a text summary, then a balance table - applied, uptake, export, mineralized, denitrified, leached, remaining - with a "checks / does not check" sentence.
- **Harvest export receipt:** yield, lb N removed, credits returned and pools left, reusing the ticket stage.
- **Primary flow:** Nitrogen desk -> field -> read card -> test -> band and credits -> apply (timing checked) -> ticket -> uptake -> harvest export -> balance.
- **Empty state:** "No nitrogen test yet for this field. Take a soil test to start the credit stack and the band."

## Data and server needs

- Project the final credited rate and whether it is unavailable; the band alone is not enough (`input-plan.ts:525-560`).
- Publish credit rows individually with source, source date, amount and a subtracted flag, rather than one total.
- Expose timing state (anhydrous soil temperature, wet-spring factor, split windows, top-dress cutoff) from the engine's nitrogen timing logic (`observability.ts:2152-2226`) as a typed card.
- Add nutrient-basis conversion data (product analysis) to the fertilize form so the UI can show lb N from lb product.
- Publish the harvest export settlement and a balance ledger; do not compute the balance in the UI.
- Project a pending soil-test state and its expected arrival day.
- Add immobilization, denitrification and export to the glossary (`glossary.ts:729-760`).
- Keep the unit toggle purely presentational; every value carries its original unit from the engine.

## Accessibility

- Keyboard path: Crop desk -> Nitrogen tab -> unit toggle -> field row -> Apply N dialog -> confirm; focus trapped and restored (`action-dialog.tsx:143`).
- Low, optimum and high carry words and numbers, never colour alone.
- The unit toggle is one keyboard-reachable control that reprints every number; units are always printed.
- The uptake curve has a stage-by-stage text summary and a table toggle; the balance table reads line by line with a plain check sentence.
- Reduced motion removes the curve draw; the final point remains (`global.css:216`).
- At 360 px the balance table becomes one line per row, the credit stack wraps its source chips, and the rate stepper keeps 44 px targets.
- Axe-clean with the application ticket open; field controls are named by field and crop.

## Player mental model and learnability

- **Prerequisites:** the student knows plants need nitrogen and fertilizer costs money.
- **Likely misconception:** "More nitrogen means more yield, and a credit applies itself." The band and the credit stack must correct both: the rate is a recommendation, and each credit is subtracted once and visibly.
- **First success:** applying a rate that includes a credit and seeing the cost fall with no yield drop.
- **Teaching order:** read the card, test, read the band, apply, respect timing, follow uptake, harvest, balance.
- **Safe practice:** practice mode with one field; a rate can be changed before the work order activates, and the balance shows what would have happened.

## Usability risks

- **The band is read as a target** - prevention: the card says "recommended range", not "goal", and shows the cost of exceeding it; recovery: the ticket explains the yield assumption.
- **A credit is double-counted** - prevention: the credit stack shows one source per row and one subtraction, and compares manure with the MRTN readout; recovery: the balance shows the double entry.
- **lb/ac and kg/ha are mixed up** - prevention: one unit system with the unit printed on every number; recovery: a toggle and a conversion tooltip.
- **Trust risk: the final credited rate is assumed to be the band midpoint** - prevention: show the builder's final rate when published, otherwise "unavailable"; recovery: the soil report and extension table path.
- **A missing test reads as zero nitrate** - prevention: "no test yet", never 0 ppm; recovery: take a soil test and the pending chip fills in.
- **A disabled Apply hides its timing reason** - prevention: the button says "blocked - next window in 3 days" on its face with the cause; recovery: the timing card shows the window.

## Emotional experience and pacing

- **Before:** curiosity about what the field actually needs.
- **During:** precision - small decisions with real cost and consequence.
- **After:** vindication at harvest, or a lesson if the pools were overdrawn.
- **Peak and ending:** the peak is the harvest receipt matching the plan; the ending is the balance table closing. Remove the anxiety of invisible chemistry: every loss term has a name and a number.

## Juice and feedback moments

- **Soil test returns** (level 1): the pending chip turns into values and the credit stack updates; reduced motion: final values; sound: none.
- **Application completes** (level 2): the pool and the cost lines settle together; reduced motion: final numbers; sound: a soft spreader pass, opt-in.
- **Harvest export receipt** (level 3): yield and lb N removed count to their values, then the remaining pools; reduced motion: final receipt; sound: a short combine wind-down, opt-in.

## Open questions

- How much soil chemistry is teachable before the desk overwhelms a student?
- Should the game ever reveal the hidden N pools, or only the test-derived estimates?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each credit is listed with its source and subtracted at most once.
- [ ] Nitrate N and total N are shown separately.
- [ ] A timing block is explained and offers the next valid window.
- [ ] Units are explicit on every number, with no mixed lb/ac and kg/ha.
- [ ] Harvest export is capped by the available pools and appears in the balance.
- [ ] A manure credit is compared with the MRTN readout before stacking.
- [ ] When guidance or the final credited rate is not published, the UI says "unavailable" instead of guessing.
- [ ] No raw field, product or tool id is shown on the Nitrogen desk; ids live only in the ticket disclosure.
- [ ] Rate, acres and product quantity are bounded, unit-labelled (one unit system at a time) and defaulted from the band and field.
- [ ] The application ticket shows the band, cost and cash before -> after, and ends on an in-dialog receipt with a repeat action.
- [ ] The Nitrogen desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field N card.
- [ ] A test names the behaviour: a field without a soil test renders "no test", never a zero nitrate value.

## Core dependencies (out of scope)

- MRTN bands, legume credits, immobilization and recommendation math are engine models; the UI displays their published output.
- Uptake shapes, mineralization, denitrification and leaching are engine rules; the UI shows the resulting balance.
- Soil-test timing, validity and nitrate credit are engine rules; the UI shows pending and available states.
- Fertilizer product analysis, inventory and application settlement are engine and catalog authority; the UI shows the ticket.
- Harvest export settlement and crop quality are engine authority; the UI reconciles the receipt.
