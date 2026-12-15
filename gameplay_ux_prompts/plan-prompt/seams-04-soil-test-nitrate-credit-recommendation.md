# Soil test, nitrate credit and recommendation chain - gameplay UX prompt

> Adapted from `prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I paid for a soil test, and it changed what I need to buy." The player samples a field, waits the lab's few days, opens a result that says how much nitrogen is already there, watches a freshness-weighted credit reduce the recommendation, and then sees the harvest grade answer to the nitrogen that was actually available - not to a clever guess.

## Goals

- Make the chain visible end to end: sample → lab result → nitrate credit → authoritative N recommendation → fertilizer order → crop quality.
- Derive everything from the measured, persisted result. A typed-in nitrate number is never an input.
- Teach freshness: the nitrate credit decays with the test's age under active growth, and the UI shows the credit shrinking rather than pretending it is permanent.
- Apply the credit exactly once per season; a second settlement adds nothing and says so.
- Keep recommendation and credit on one source: the recommended N must visibly subtract the same credit the field shows.
- Debit fertilizer inventory and cash once, and show the net credited N feeding uptake.
- Close the loop at harvest: sufficiency and grade reflect the net credited N, so the test has a payoff the player can see.

## Where it appears

- **Guided Farm:** a Soil health card on the field detail and in the plan queue when a field is near planting; a "Test your soil" suggestion with cost and turnaround; a Nitrate credit chip with a freshness bar; a Nitrogen recommendation card; a link to the fertilizer work order.
- **Manual:** field → Soil test panel; More Tools entries for sampling, results and the N recommendation; the fertilizer work order form; the harvest quality summary.
- **AI cockpit:** the trace shows the model ordering a test, waiting for the result day, reading the credit, creating the fertilizer order from the recommendation, and handling a stale or invalid result.

## Core loop

1. **Notice** - the field card says "No soil test this season" or shows an aging credit with days of usefulness left.
2. **Sample** - order a test: composite count and cost are calculated from acres, and the result ETA is a real business-day date (weekends skipped).
3. **Read** - on the result day the panel shows analytes with error bands, the nitrate credit, and the conditions note (recent fertilizer, saturated soil, heavy rain).
4. **Recommend** - the N recommendation card shows crop need minus the credited N, with each term labelled.
5. **Apply** - "Create fertilizer order" carries the recommended rate into the normal work order; the preview shows product, quantity, cost and the credit consumed.
6. **Settle** - the credit is applied to field nitrogen once, stamped, and the field nutrient panel updates.
7. **Harvest** - the crop quality summary shows sufficiency and grade, with a line connecting them to the net N available.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Order soil test | Soil test panel | Field, composite count | Cost posted; sampling work scheduled; ETA date |
| Read result | Panel when available | None | Analytes, bands, nitrate credit, conditions note |
| View credit | Nitrate chip | None | Credit in N units, freshness, expiry estimate |
| View recommendation | N card | Crop | Credited N rate with the credit shown as a line item |
| Create fertilizer order | Recommendation card | Rate (pre-filled), product | Work order with preview; no double debit |
| Settle credit | Night / automatic | None | Credit applied once; field N updated; record stamped |
| Review quality | Harvest summary | None | Sufficiency, grade and the net-N explanation |
| Set composite count | Soil test panel | Whole-number cores, minimum 1, defaulted from acres, with cost per composite and total cost beside it | Order preview updates; nothing posts until confirm |

## Screens and panels

- **Soil test panel:** status (not sampled / in the lab / available / expired), sample date, composite count and cost, result day, depth and cores, and the conditions assessment.
- **Result card:** each analyte with value ± 80% error band, a "nitrate unavailable" state with the reason, and a plain-language conclusion.
- **Nitrate credit chip:** credit amount, age, half-life note ("22 days old - about half the credit remains"), and the day it stops mattering.
- **N recommendation card:** crop requirement, credit applied, recommended rate, and a "why" expander with the same numbers.
- **Fertilizer preview:** product, quantity, inventory on hand, cash cost, and "this order consumes the credit".
- **Quality summary:** sufficiency gauge, grade, and a sentence tying it to net credited N.

## Feedback and consequences

- **Before sampling:** composites, total cost, turnaround expectation, and the field's recent history that might void nitrate.
- **Before ordering fertilizer:** the recommendation, the credit it assumes, and the cost.
- **After settlement:** the credit chip flips to "applied", the field N rises, and a journal line records it.
- **Warnings:** test still in the lab, nitrate voided by recent fertilizer/manure/rain, stale credit, credit already settled this season, sampling conditions flagged, field not planted.
- **Honesty:** the UI never shows more credit than the persisted result supports, and never lets the recommendation display a higher rate by ignoring the credit.
- **Deal visible before commitment:** the test order shows composites, total cost and cash after before it posts; the fertilizer order shows product, quantity, cost and the credit it consumes before it is created.
- **In-dialog receipt:** the test order, the fertilizer order and the credit settlement each keep their receipt in the dialog that started them - cost, ETA or applied N, and the journal line - with a link to the result card instead of closing to a toast.

## Progression and unlocks

- Appears after the first field is planted or prepared.
- First task: sample one field and read the recommendation.
- Later layers: multiple fields, timing tests around fertilizer applications, comparing the cost of a test with the value of the credit, and precision-grid sampling if available.
- Teaching beat: "a test is a decision, not a receipt".

## Failure and recovery

- **Test pending:** "The lab result is due on day X" with a progress note - no credit is shown early.
- **Nitrate voided:** "Nitrate cannot be used from this sample: fertilizer or manure was applied within 28 days, or more than 50 mm of rain fell in the last 7 days." with resample guidance.
- **Stale credit:** the chip shows near-zero and the recommendation stops subtracting it.
- **Already settled:** "This test's credit was already applied on day X." with the field nutrient history.
- **No credit available:** the recommendation falls back to the uncredited rate and says so.
- **Insufficient cash or inventory:** the fertilizer preview explains what is missing and the order is not created.
- Every failure leaves the field state and the test record intact.

## Workers and automation

- Sampling is owner/crew work with hours; the crew panel shows the sampling duty and the field.
- The fertilizer order is a work order; the plan queue can chain "sample → read → order fertilizer → apply".
- In the AI cockpit, the model's test order and fertilizer call show whether it used the recommendation or overrode it, and the credit line makes that visible.

## Accessibility and comfort

- Nutrient numbers carry units (kg/ha or lb/ac) and use tabular figures.
- The freshness bar has a text equivalent with days.
- Analyte rows are a real table with headers; unavailable analytes are labelled, not blank.
- Recommendation terms are a labelled list ("Crop need 160 - credit 40 = 120").
- Errors attach to the field or action that caused them.
- Reduced motion removes the decay animation; the text and numbers remain.
- **Keyboard and width:** the result table and the recommendation list are reachable by Tab in reading order; Escape closes the fertilizer preview with a discard guard and returns focus to the recommendation card; at 360 px the analyte table and the subtraction line reflow without horizontal overflow and every control is a 44 px target.
- **Axe and names:** the soil test and fertilizer dialogs are axe-clean for serious/critical violations, and the credit chip's accessible name reads "Nitrate credit, 40 kg/ha, 22 days old", matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows nitrogen fertilizer costs money and that a field can be sampled.
- **Likely misconception:** the test permanently raises the nitrate credit. It decays under active growth, so the chip must carry the half-life note and the day it stops mattering.
- **First success:** sample a field, read the result, and watch the recommended N drop by the credit on the recommendation card.
- **Teaching order:** sample, read the analytes, see the credit, read the recommendation, order fertilizer, see the harvest payoff.
- **Safe practice:** the panel previews the composite cost and ETA before ordering, and the credit is stamped applied exactly once.

## Usability risks

- **Sampling after fertilizer, manure or heavy rain** - prevention: the conditions note before the order; recovery: a voided-nitrate message with resample guidance.
- **Trusting a stale credit** - prevention: the freshness bar with a "stops mattering" day; recovery: the recommendation stops subtracting it and says so.
- **Settling the credit twice** - prevention: the chip flips to "applied" and a second attempt is refused; recovery: a link to the field nutrient history.
- **Typing in a nitrate number** - prevention: no input exists; the result card is read-only from the persisted lab result.
- **A missing analyte read as zero** - prevention: an unavailable analyte says "not measured" with the reason, never 0; recovery: the result card names which analyte blocks the credit.
- **A pending lab result showing a provisional credit** - prevention: the chip stays "in the lab" until the result day; recovery: the ETA is linked and the recommendation does not change before it.

## Emotional experience and pacing

- **Before:** curiosity - will the test pay for itself?
- **During:** patient waiting for the lab, then a satisfying reveal.
- **After:** confidence in the fertilizer order; pride at the harvest summary.
- **Peak and ending:** the recommendation dropping because of the credit is the peak; the harvest quality summary is the ending. Remove distrust of hidden math by showing "Crop need 160 - credit 40 = 120".

## Juice and feedback moments

- **Lab result arrives** (level 2): the analyte rows fill with values and error bands and the credit chip appears; reduced motion: instant values; sound: none.
- **Credit applied** (level 2): the chip stamps "applied" and the field N bar rises; reduced motion: instant; sound: stamp, opt-in.
- **Recommendation updates** (level 1): the subtraction line resolves to the recommended rate; reduced motion: final line; sound: none.
- **Harvest payoff** (level 3): the sufficiency gauge and grade settle with the net-N sentence; reduced motion: final values; sound: rustle, opt-in.

## Open questions

- Does a student actually feel the credit decay, or is it just a number moving?
- Is the 80% error band too wide to trust, or exactly the honesty we want?
- Should the harvest summary mention the test at all, or only the net credited N?

## Acceptance criteria

- [ ] A student can sample a field, read the result and create a fertilizer order without reading JSON or a tool name.
- [ ] The nitrate credit comes from the measured result, never a typed value, and its freshness is visible.
- [ ] The recommendation subtracts the same credit the field shows.
- [ ] The credit settles once per season and a second attempt is refused with an explanation.
- [ ] A voided or stale result fails closed and suggests resampling.
- [ ] The fertilizer order debits inventory and cash once.
- [ ] Harvest quality visibly connects to the net credited nitrogen.
- [ ] The test record survives the tick and year boundary and is inspectable.
- [ ] The soil test, credit and recommendation surfaces carry no raw tool name, JSON or analyte id; every number shows its unit.
- [ ] Composite count is a bounded whole number with a default and a live total cost; the field is a picker, not a typed id.
- [ ] The credit chip, the recommendation line item and the fertilizer preview show the same credit value before commitment.
- [ ] An unavailable analyte is labelled "not measured" with its reason and is never rendered as zero.
- [ ] A test names the freshness behaviour: the credit decays with age, the recommendation stops subtracting it when stale, and a second settlement is refused.

## Core dependencies (out of scope)

- Turnaround randomness, composite math, sampling-condition rules, credit decay, recommendation math, nutrient uptake and yield/quality settlement are engine-owned.
- Soil nutrient state is owned by the soil system; the UI reads and displays it.
- Product prices and availability come from the input market; the UI quotes them.
