# Nitrogen-MRTN steward farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/29-nitrogen-mrtn-steward-farmer.md`. Focus: the Guided Farm experience of running a farm on fertility math - MRTN rates, legume and manure credits, timing rules and harvest export accounting.

## Player fantasy

You are the chemist of the field. You read the soil, subtract the credits the last crop left behind, place the right rate at the right time, and the crop tells you whether you were right. You want to feel the elegance of a nitrogen budget that closes - applied, taken up, exported, lost - and the discipline to resist "just a little more" when the numbers say no.

## Goals

- **Read the soil honestly**: N, P and K pools, nitrate versus total N, pH, lime status, and the history that earns credits.
- **Choose a rate with reasons**: a corn MRTN band after soybean versus after corn, a soybean guidance card, an alfalfa or cereal-rye adjustment - and know which credits were reported versus actually subtracted.
- **Apply precisely**: the right product, rate and acres, with nutrient-basis conversion and inventory consumption shown.
- **Respect timing**: fall anhydrous blocked by soil temperature, wet-spring retention, split-N efficiency and top-dress cutoffs.
- **Follow the uptake**: beta-shaped demand, quality and protein response, and harvest export capped by the pools that exist.
- **Avoid double credit**: compare a manure credit with the MRTN readout before stacking them.
- **Close the year**: a nutrient mass balance that reconciles applied, taken up, exported, mineralized, denitrified and leached.

## Where it appears

- **Guided Farm:** a Nitrogen desk on the farmstead map with a field N card, a credit stack, a timing card, an application ticket, an uptake curve and a harvest export receipt; suggestion cards when a test is pending or a timing window closes; journal and inbox lines for every application.
- **Manual:** the observability, field-work, inputs and manure tool groups - soil test, read MRTN, order fertilizer, fertilise, apply lime, apply manure, harvest - with field and product pickers instead of free-text ids; brief here.
- **AI cockpit:** a nitrogen view listing guidance reads, applications, timing refusals and every rejected call with its code; brief here.

## Core loop

1. **Notice** a test result, a growth stage or a timing window opening or closing.
2. **Choose** a field and a rate, with the credit stack and the band in view.
3. **Confirm** the ticket: product, lb N/ac, acres, cost, timing risk and the expected uptake.
4. **See** the soil pool, the crop stage and the cash change - and the balance line move.
5. **At harvest**, read the export receipt and compare it with the plan; then decide next season's rate.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the field N card | Nitrogen desk | Field | Soil pools, pH, lime, credits, band and history |
| Take a soil test | Field card > Test | Field, sampling mode | Creates a pending test; the result arrives later |
| Read the MRTN band | Guidance card | Previous crop, field | Shows a range and the inputs that shaped it |
| Read soybean guidance | Guidance card | Field | Shows the legume-credit guidance |
| Order fertilizer | Inputs desk | Product, quantity | Reserves inventory and posts cash |
| Apply nitrogen | Field card > Apply N | Product, rate, acres, timing | Creates an application work order with conversion |
| Apply lime | Field card > Lime | Tons, acres | Raises pH after the work order completes |
| Apply manure | Field card > Manure | Source, amount | Adds nutrients within setbacks and incorporation rules |
| Harvest | Field card > Harvest | Machine, operator | Settles nutrient export with the crop |
| Read the balance | Nitrogen desk > Balance | Field or farm | Applied, uptake, export, losses and remaining pools |

- Field, product and manure source are pickers with their pool or stock shown inline; rate is a bounded number in the chosen unit (lb N/ac or kg/ha) defaulted to the band's recommended rate, and acres default to the field's planted acres.
- The apply form shows current state beside the choice: N pool now, product on hand, cash now -> after the ticket - so a rate is chosen against the field, not a blank.

## Screens and panels

- **Field N card:** nitrate N versus total N, P, K, pH, lime need, organic matter, last crop, and a history strip of credits earned.
- **Credit stack:** previous soybean, alfalfa, manure, soil-test nitrate, each with its source date and whether it is "reported" or "subtracted" from the recommended rate.
- **Guidance card:** the MRTN band with a recommended rate, the band explanation, and an honest "final credited rate unavailable" state when the builder's number cannot be read.
- **Timing card:** fall anhydrous (allowed or blocked, with soil temperature), wet-spring retention, split-N windows, top-dress cutoff.
- **Application ticket:** product, nutrient analysis, lb N/ac, acres, total lb, inventory consumed, cash, operator and machine.
- **Uptake curve:** the beta shape with today's stage marked and the cumulative uptake as text.
- **Harvest export receipt:** yield, lb N removed, credits returned, and the pools left.
- **Balance table:** inputs, outputs and losses with a mass-balance check line.

## Feedback and consequences

- **Before commitment:** rate, product, lb N/ac, cost, timing risk and expected uptake; credits listed with their source.
- **After commitment:** the soil pool or inventory change, cash posting and a journal line.
- **Warnings:** fall anhydrous blocked, wet spring loss risk, over-application above the band, nitrate in water, a pending test that invalidates the rate.
- **Never hide:** which credits were subtracted, that a band is a recommendation, or a loss term that moved the balance.
- **Always separate:** soil-test nitrate from total N, and reported credits from subtracted ones.
- **In-dialog receipt:** an application ends on a receipt inside the dialog - product, lb N/ac, acres, inventory consumed, cash, and the band it sits against - staying until dismissed, with "Apply to another field"; the harvest export receipt reuses the same stage.
- **Deal visible before commitment:** the ticket shows rate against the band, cost, cash before -> after, timing risk and expected uptake beside the confirm button, with the credits and which were subtracted listed above it.

## Progression and unlocks

- **New player:** one field, one test and one application.
- **First credit:** a soybean field shows a credit in the stack.
- **Mid game:** timing rules, split N and a manure source.
- **Late game:** a full-year mass balance and a rate decision that beats the previous year's plan.
- **Complexity grows by field and credit source:** the desk is the same at one field or six.

## Failure and recovery

- "Fall anhydrous is blocked: soil temperature at 4 inches is above 50F." -> the timing card shows the next window.
- "The MRTN tool is not available for this field. Use the soil report and the extension table." -> an honest unavailable state with a manual path.
- "This rate is 40 lb/ac above the band; cost rises without expected yield." -> the ticket warns but allows a deliberate choice.
- "The nitrate credit has decayed since the test date." -> the credit stack shows the decay.
- "Not enough fertilizer inventory. Short by 120 lb N." -> order or reduce acres.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Nitrogen application is a work order with a machine, an operator and a rate; the queue shows when it will run.
- Side-dress and top-dress have windows: a queued order revalidates the window on activation.
- A precision-grid controller is an automation asset with condition and a manual fallback; it never hides the flat-rate action.
- Soil sampling is a short work order; pending results appear on the plan queue.

## Accessibility and comfort

- Units are explicit everywhere: lb/ac versus kg/ha, with a one-time toggle and the unit always printed.
- No color-only sufficiency: low, optimum and high carry words and numbers.
- The uptake curve has a text summary at each stage and a table toggle.
- The balance table is readable line by line, with a plain "checks / does not check" statement.
- Reduced motion removes the curve draw; the final point appears.
- 8th-grade copy; "MRTN", "credit", "immobilization", "denitrification" and "export" are explained on first use.
- The unit toggle is one keyboard-reachable control that reprints every number, and the application dialog is fully keyboard-operable: Escape closes with a discard guard and focus returns to the field N card.
- At 360 px the balance table becomes one line per row with its label and value, the credit stack wraps its source chips, and the rate stepper keeps 44 px targets with no horizontal overflow.
- Axe is clean on the Nitrogen desk and with the application ticket open; low/optimum/high carry words, and field controls are named by field and crop, matching the visible card.

## Player mental model and learnability

- **Prerequisites:** the student knows plants need nitrogen and that fertilizer costs money.
- **Likely misconception:** that more nitrogen means more yield, or that a credit is applied automatically. The band and the credit stack correct both: the rate is a recommendation and each credit must be visibly subtracted once.
- **First success:** applying a rate that includes a credit and seeing the cost fall with no yield drop.
- **Teaching order:** read the card, test, read the band, apply, respect timing, follow uptake, harvest, balance.
- **Safe practice:** practice mode with one field; a rate can be changed before the work order activates, and the balance shows what would have happened.

## Usability risks

- **The band is read as a target** - prevention: the card says "recommended range", not "goal", and shows the cost of exceeding it; recovery: the ticket explains the yield assumption.
- **A credit is double-counted** - prevention: the credit stack shows one source and one subtraction, and a manure credit is compared with the MRTN readout; recovery: the balance shows the double entry.
- **lb/ac and kg/ha are mixed up** - prevention: one unit system with the unit printed on every number; recovery: a toggle and a conversion tooltip.
- **Trust risk - the final credited rate is assumed to be the band's midpoint** - prevention: show the builder's final rate when published, otherwise "unavailable"; recovery: the soil report and extension table path.
- **A missing test reads as zero nitrate** - prevention: a field without a current test shows "no test yet", never 0 ppm; recovery: take a soil test and the pending chip fills in.
- **A disabled apply hides its timing reason** - prevention: the Apply N button says "blocked - next window in 3 days" on its face with the cause; recovery: the timing card shows the window.

## Emotional experience and pacing

- **Before:** curiosity about what the field actually needs.
- **During:** precision - small decisions with real cost and real consequences.
- **After:** vindication at harvest, or a lesson if the pools were overdrawn.
- **Peak and ending:** the peak is the harvest receipt matching the plan; the ending is the balance table closing. Remove the anxiety of invisible chemistry: every loss term has a name and a number.

## Juice and feedback moments

- **Soil test returns** (level 1): the pending chip turns into values and the credit stack updates; reduced motion: final values; sound: none.
- **Application completes** (level 2): the pool and the cost lines settle together; reduced motion: final numbers; sound: a soft spreader pass, opt-in.
- **Harvest export receipt** (level 3): the yield and the lb N removed count to their values, then the remaining pools; reduced motion: final receipt; sound: a short combine wind-down, opt-in.
- **Timing block** (level 1): the apply button turns to "blocked - next window 3 days" with a reason; reduced motion: static; sound: none.

## Open questions

- How much soil chemistry is teachable before the desk overwhelms a student?
- Should the game ever reveal the hidden N pools, or only the test-derived estimates?
- Is a mass balance the best end-of-year proof, or is the harvest receipt enough?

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
- [ ] Rate, acres and product quantity are bounded, unit-labelled (with one unit system at a time) and defaulted from the band and field.
- [ ] The application ticket shows the band, cost and cash before -> after, and ends on an in-dialog receipt with a repeat action.
- [ ] The Nitrogen desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field N card.
- [ ] A test names the behaviour: a field without a soil test renders "no test", never a zero nitrate value.

## Core dependencies (out of scope)

- MRTN bands, legume credits, immobilization and recommendation math are engine models; the UI displays their published output.
- Uptake shapes, mineralization, denitrification and leaching are engine rules; the UI shows the resulting balance.
- Soil-test timing, validity and nitrate credit are engine rules; the UI shows pending and available states.
- Fertilizer product analysis, inventory and application settlement are engine and catalog authority; the UI shows the ticket.
- Harvest export settlement and crop quality are engine authority; the UI reconciles the receipt.
