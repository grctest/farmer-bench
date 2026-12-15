# Butter processing line - gameplay UX prompt

> Adapted from `prompts/plan-prompt/processing-02-butter-line.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are churning cream into golden blocks of butter. It is a small, precious output - only about 4.5 kg of butter per 100 kg of milk - but it sells for $95 a kilogram and has to move within 45 days. The fantasy is a boutique dairy product: tiny batches, high value, tight timing.

## Goals

- Make the low yield understandable up front: lots of raw input, little output, high per-kg value.
- Make the $45,000 build and the 45-day shelf life honest parts of the decision.
- Let the player run, inspect and sell real batches.
- Show that raw quality carries into the finished butter.
- Enforce the market price at every outlet; no player-typed price.
- Make spoilage and sale blocks visible and recoverable.

## Where it appears

- **Guided Farm:** Shop -> Processing; "Build butter line" chore; Holdings -> Butter line card; Inbox shelf-life warning; suggestion "Cream is ready to churn"; sale card.
- **Manual:** More Tools -> Value-added processing; batch form; line status; sale; ledger.
- **AI cockpit:** batch trace, input/output kg, aging, spoilage risk, sale gate, NAV.

## Core loop

1. **Build** the line after reading cost and throughput.
2. **Choose** a raw milk/cream lot.
3. **Preview** the batch - see the large input required for a small butter output.
4. **Run** the batch and inspect the finished lot.
5. **Watch** the 45-day clock.
6. **Sell** at the read-only price.
7. **Reconcile** margin and decide whether to run another.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build line | Shop or More Tools | Line type | $45,000 charged; structure in Holdings |
| Inspect line | Holdings -> Butter line | - | 180 kg/day, 4.5% yield, 45-day shelf, $95/kg |
| Start batch | Line card -> Process | Raw lot, kg | Processed lot minted; raw lot drawn |
| Inspect | Lot -> Details | - | kg, grade, age, shelf left, estimated value |
| Sell | Lot or Market -> Sell | Lot, kg | Cash at market price; gate checked |
| Hold | Lot -> Hold | - | Ages; risk rises |
| Status | Line card | - | Capacity, batches, oldest age, next action |
| Set batch kg | Batch dialog -> kg | Whole kg, 1 to min(180 kg/day, lot kg), default the largest valid batch | In kg -> 4.5% out kg, shelf 45 days and estimated gross preview live |
- **Picker over id:** raw cream lots are listed with kg, grade and age; buyers come from the outlet list; no lot id is typed.

## Screens and panels

- **Shop card:** "$45,000. 180 kg/day. About 4.5 kg butter per 100 kg milk. Sells near $95/kg. Best for small, high-value batches."
- **Build confirm:** capital, included assets, placement and a warning that this is a big commitment.
- **Line card:** capacity, batches, stock age, days to spoilage, a "next best action" sentence.
- **Batch dialog:** valid raw-lot picker; kg slider capped at capacity; preview "1,000 kg milk -> 45 kg butter, shelf 45 days, est. gross $4,275".
- **Lot inspector:** source, made-on, age, shelf left, kg, grade, value.
- **Sale panel:** $95/kg read-only, buyer list, net proceeds, gate status.
- **Empty state:** "No cream lots - your dairy or a purchase is needed first."

## Feedback and consequences

- **Before build:** $45,000, throughput, yield and expected value.
- **Before batch:** the dramatic input-to-output ratio stated plainly, shelf life and estimated gross.
- **After:** lot id, journal line and any cost.
- **Aging:** amber at 10 days, red at 3, with kg at risk.
- **Spoilage:** "9 kg of butter expired and lost most of its value."
- **Lien:** "This stock is pledged - release the lien to sell."
- **NAV:** line plus stock counted once.
- **Receipt:** the sale ends in-dialog with the settled lines - "$95/kg x 45 kg = $4,275, lien clear, margin vs milk $" - and "Churn another" / "Done"; a spoiled lot's receipt names the kg lost and the salvage paid.
- **Deal line:** Review shows the ratio beside the money - "1,000 kg cream -> 45 kg butter - est. $4,275 at $95/kg" - before the batch runs, so the small output is never a surprise after.

## Progression and unlocks

- Unlocks with a dairy/milk supply and capital.
- Tutorial: build -> first batch -> sell.
- Later: three profitable batches before spoilage, and a comparison of butter versus cheese on the same milk.
- Shares the six-line cap, so the choice between dairy lines matters.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No cash | "The line costs $45,000; you have $25,000." | Save, borrow or sell |
| Line cap | "Six processing lines already." | Retire or upgrade another |
| No raw lot | "No valid cream lot." | Get milk first |
| Over capacity | "Batch exceeds 180 kg/day." | Reduce or split |
| Stale | "Past shelf life - value mostly gone." | Salvage sale |
| Lien-blocked | "Release the lien first." | Repay or substitute |
| Duplicate | "Already processed - no double mint." | Inspect finished lot |
| Caller price | No price field | Read-only price |

## Workers and automation

- Processing crew affects throughput; assignments in the crew panel.
- Optional duty: "Run a butter batch when idle and a raw lot exists", with preview and no auto-sell.
- Butter maker contact can suggest batch size.

## Accessibility and comfort

- Keyboard path build -> batch -> sell.
- Shelf-life text plus bar; color-blind-safe.
- Units: kg, $/kg, $, days.
- Numeric kg field plus slider.
- Reduced motion; screen-reader gauge labels.
- At 360 px the shop card, batch dialog and sale panel stack without horizontal overflow, and the kg input and slider stay usable in one column.
- 44 px targets on the slider step buttons; axe clean with the batch dialog open; the aging bar's accessible name matches "10 days left".

## Player mental model and learnability

- **Prerequisites:** the student has milk, can read a cost line, and has seen a processed lot or two.
- **Likely misconception:** a smaller output means a worse business. The preview states "1,000 kg milk -> 45 kg butter" beside the $95/kg value, so the ratio and the price are read together.
- **First success:** run one butter batch and sell it before day 45.
- **Teaching order:** the build cost and yield, batching, the 45-day clock, selling, then comparing with cheese.
- **Safe practice:** a duplicate batch is refused without a double mint, and a lien-blocked sale is explained.

## Usability risks

- **Underestimating the input needed for a small butter output** - prevention: the batch preview states the ratio plainly before confirm; recovery: the raw-lot picker shows what each lot can produce.
- **Missing the short 45-day shelf** - prevention: amber at 10 days, red at 3, with kg at risk; recovery: salvage sale of a stale lot.
- **Over-capacity batches** - prevention: the slider is capped at 180 kg/day; recovery: reduce or split.
- **Expecting a negotiable price** - prevention: $95/kg is read-only; recovery: net proceeds are shown before sale.
- **A lot close to expiry shown at full value** - prevention: the lot inspector shows value at risk and "sell soon" beside the estimate; recovery: the salvage sale is one click.
- **A disabled sell with an invisible lien reason** - prevention: the control reads "Pledged - release the lien"; recovery: the lien release path is linked from the panel.

## Emotional experience and pacing

- **Before:** charm - a boutique product from a big input.
- **During:** tight-timing focus - churn, inspect, move it.
- **After:** satisfaction at a small, valuable lot sold in time.
- **Peak and ending:** the first butter sale is the peak; the hold-or-sell aging decision is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears and capital posts; reduced motion: instant; sound: construction thud, opt-in.
- **Batch complete** (level 2): the butter lot mints with its id and the raw lot draws down; reduced motion: static; sound: none.
- **Aging warning** (level 1): the clock shifts amber then red with kg at risk; reduced motion: static; sound: none.
- **Sale** (level 3): the proceeds count to the exact value and the margin line settles; reduced motion: final figures with a highlight; sound: register, opt-in.

## Open questions

- Is the dramatic yield ratio motivating or discouraging at the Shop card?
- Should butter be unlocked before or after cheese for a first dairy lesson?
- Does the 45-day clock need a calendar view, or is the line card enough?

## Acceptance criteria

- [ ] A student can build, batch and sell butter without JSON.
- [ ] The 4.5% yield and 45-day shelf are shown before commitment.
- [ ] The preview shows input, output, shelf life and estimated value.
- [ ] The sale price is read-only and consistent at all outlets.
- [ ] Spoilage is warned before and reported after.
- [ ] Quality carries from raw lot to finished lot.
- [ ] NAV counts the line and stock once.
- [ ] Failures are specific and recoverable.
- [ ] No lot id, tool name or JSON appears on the shop card, batch dialog or sale receipt; the id sits in Details.
- [ ] Batch kg is bounded (1 to 180 kg/day and the lot) and defaulted; kg, $/kg and days are labelled everywhere.
- [ ] The Review step shows the input-to-output ratio, shelf life and estimated gross before the batch runs; the receipt settles the sale.
- [ ] A near-stale lot shows value at risk, not full value; a lien-blocked sale explains itself in text.
- [ ] At 360 px no overflow, axe clean with the dialog open; a test names the 45-day aging thresholds.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and id format.
- Sale gates, lien checks and NAV.
