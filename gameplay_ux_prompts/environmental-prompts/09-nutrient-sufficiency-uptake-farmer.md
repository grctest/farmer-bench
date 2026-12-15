# Nutrient-sufficiency uptake farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/09-nutrient-sufficiency-uptake-farmer.md`. Focus: the Guided Farm experience of feeding a crop through its growth stages - sufficiency, pH and the beta-shaped uptake curve - without slipping into MRTN rate math.

## Player fantasy

You read a crop the way a good grower reads a leaf: enough nitrogen now, enough phosphorus at rooting, the pH in the band where nutrients are actually available, and a demand curve that rises fast through the middle of the season. You want the Nutrition tab to show each nutrient as a sufficiency gauge against a stage-shaped demand curve, so you can see the crop drawing the pool down and decide whether the next product pays - not just whether the tank is empty.

## Goals

- **Read the pools:** N, P, K and pH per field before any decision, with pH shown as an availability factor rather than a bare number.
- **Convert products:** a fertilizer product becomes nutrient units in the soil, with N, P and K itemized.
- **Follow the curve:** the crop's uptake demand over thermal time, stage by stage, with the cumulative draw visible.
- **See the limits:** suboptimal sufficiency or pH reduces growth and yield, and the cap is attributed to the nutrient that caused it.
- **Time the applications:** apply before the demand curve outruns the pool, with a preview of the sufficiency change.
- **Settle the export:** harvested nutrient removal is reconciled against applied and remaining pools in the recap.

## Where it appears

- **Guided Farm:** the Crop desk with a Nutrition tab - three sufficiency gauges (N, P, K), a pH factor, a stage demand chart, an uptake progress line, a Fertilize planner and the harvest export card; the season recap's nutrient ledger.
- **Manual:** field-status and soil-report forms plus the fertilize work order, with field pickers, product, rate and the nutrient units the product carries.
- **AI cockpit:** the soil, uptake and fertilize calls the model made, the sufficiency and pool deltas returned, and any rejected call with its code.

## Core loop

1. **Notice** the gauges: which nutrient is limiting, the pH factor, and the stage the crop is in.
2. **Choose** a product and a rate, or wait for uptake to draw the pool down.
3. **Confirm** with the nutrient units, cost, and the expected sufficiency change - labelled estimate.
4. **See** the uptake line advance and the gauge recover or fall in the journal.
5. **Plan** the next stage's application from the demand chart and the harvest export.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read pools and pH | Nutrition tab | Field | N/P/K pools, pH factor, sufficiency per nutrient |
| Read the demand curve | Nutrition tab > Uptake | Field, stage | Stage demand, cumulative uptake, thermal time |
| Apply fertilizer | Fertilize planner | Field, product, rate | Work order; nutrient units added; gauges update |
| Inspect a limit | Gauge card | Nutrient | The sufficiency cap and its yield effect |
| Read the export | Harvest card | Field | Nutrient removed in grain and residue |
| Review the ledger | Season recap | - | Applied, uptake, export, remaining pool, yield link |

- **Fertilize planner controls:** field is a named label; product cards itemize N-P-K units; rate is a bounded number (kg product/ha, min-max-step, unit chip) defaulted to the rate that closes the limiting gauge's gap; each gauge shows its expected move with an estimate tag, and the cost line stays beside the Confirm button.

## Screens and panels

- **Sufficiency gauges:** three compact gauges, each with a band (deficient, adequate, ample, excess), the current percent, and a one-line "N is limiting" label on the lowest.
- **pH factor card:** the pH value, a band marker, and the availability multiplier in plain words ("pH 5.4: phosphorus availability reduced").
- **Stage demand chart:** thermal time on the x-axis, daily demand as a curve, cumulative uptake as a filled area, and a "you are here" stage marker.
- **Uptake progress line:** expected cumulative uptake against actual, with the gap shaded when the pool could not meet demand.
- **Fertilize planner:** product cards with their N-P-K units, the cost, and a preview of how each gauge moves.
- **Harvest export card:** grain removed, residue removed, and the nutrient units in each.
- **Empty state:** "No nutrient history yet. The gauges fill from the soil report." with the report action.

## Feedback and consequences

- **Before commitment:** the planner previews nutrient units, cost, and each gauge's expected move, labelled as an estimate; the pH note explains any availability limit.
- **After commitment:** a journal line such as "MAP 60 kg on Home: +6 N, +14 P. P sufficiency 62% -> 78%. pH 5.8 unchanged." and the gauges updating.
- **Warnings:** a nutrient below the stage demand, pH outside the availability band, and a pool above the ample band with the leaching risk named.
- **Never hide:** which nutrient is limiting, the pH factor, or the gap between demanded and taken up.

- **In-dialog receipt:** the application receipt keeps the product, the N-P-K units, cost, each gauge before -> after and the pH note - the same preview the player confirmed, not a summary toast.

## Progression and unlocks

- **New player:** N gauge and one application; P, K and pH appear after the first soil report.
- **Mid game:** the demand curve and the uptake line unlock at the first reproductive stage.
- **Later:** the export ledger and multi-field comparison appear after the first harvest.

## Failure and recovery

- "The field is too wet to apply." -> the planner names the next trafficable window.
- "This product carries no K." -> the product card itemizes its units and the planner suggests a K source if one exists.
- "pH is limiting uptake: phosphorus is less available." -> the pH card links to a lime order.
- "Uptake detail is unavailable for this stage." -> the chart keeps the demand curve and says the actual is not published.

## Workers and automation

- Fertilizer passes are work orders: the crew panel shows the spreader, the operator and the phase, and the planner links each order to its field and stage.
- A soil-test job can be queued; the Nutrition tab shows the last report date and a stale badge when it is old.

## Accessibility and comfort

- Keyboard path: Crop desk -> Nutrition tab -> gauge -> fertilize planner -> confirm.
- Gauges use a fill, a band label and a numeric percent; the limiting nutrient is named in text, not marked by colour alone.
- Units are always kg/ha with the element named (kg N/ha, kg P/ha, kg K/ha); pH is unitless and labelled.
- Reduced motion: the uptake line draws instantly; count-ups snap to the final value.
- Plain copy: "sufficiency" is explained as "how much the crop can get of what it needs", and the beta curve is simply "the stage shape of demand".

- At 360 px the three gauges stack with the limiting nutrient first and the demand chart scrolls vertically only; planner product cards are 44 px targets.
- Axe clean with the planner open; each gauge's accessible name is "nitrogen sufficiency 62 percent, adequate", and the "you are here" stage marker is text, not just a dot.

## Player mental model and learnability

- **Prerequisites:** the student knows plants need nutrients and that pH affects availability.
- **Likely misconception:** that one big application at planting covers the season. The stage demand chart shows demand peaking mid-season while the pool falls, so timing becomes the visible lesson.
- **First success:** catching a limiting nutrient with an application before the uptake gap opens.
- **Teaching order:** pools -> sufficiency -> pH -> product conversion -> stage demand -> uptake -> export.
- **Safe practice:** Practice mode; applications are previewed, and an over-application shows the excess band without a hidden penalty.

## Usability risks

- **The player chases the biggest gauge** - prevention: the limiting nutrient is named and the others are labelled ample or excess; recovery: the yield attribution names the actual cap.
- **pH is ignored** - prevention: the pH card states the availability effect in words whenever it limits; recovery: the lime order path is one click away.
- **Product units are confused with product weight** - prevention: the product card shows both kg of product and kg of N-P-K; recovery: the journal repeats the nutrient units, not the bag weight.
- **Trust risk:** sufficiency and yield projections are estimates - prevention: they carry an estimate tag and the measured pool they use; recovery: the recap reconciles projected and settled yield.

- **An unpublished uptake value read as zero uptake** - prevention: the chart keeps the demand curve and says "actual uptake not published for this stage"; recovery: the next published stage fills the line.
- **A rate past the crop's need applied unnoticed** - prevention: a rate beyond the ample band shows the excess and the leaching warning before Confirm; recovery: the receipt shows the excess band and the recap reconciles it.

## Emotional experience and pacing

- **Before:** attention - the crop is growing and the gauges are moving.
- **During:** a satisfying puzzle while matching product, rate and stage.
- **After:** either the relief of an adequate gauge at the right stage, or a useful lesson from a gap.
- **Peak and ending:** the peak is the demand chart and the uptake line converging at the reproductive stage; the ending is the export ledger. Remove the sense that nutrients are a slot machine: every gauge has a cause.

## Juice and feedback moments

- **Uptake line advances** (level 2): the filled area grows to the stage marker and the limiting gauge ticks; reduced motion: final line and gauge; sound: none.
- **Application settles** (level 2): the three gauges move to their new values and the planner's preview collapses into the receipt; reduced motion: final gauges; sound: one spreader pass, opt-in.
- **pH response returns** (level 3): the pH band marker slides into the availability zone and the phosphorus note clears; reduced motion: final marker; sound: a soft lime spread, opt-in.

## Open questions

- Are three gauges readable at once, or should only the limiting nutrient lead with the others collapsed?
- Should the demand curve be shown in thermal time units or in growth stages for students?
- How much of the export ledger belongs in the guided flow versus the recap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] N, P, K pools and pH are visible before an application.
- [ ] A product's nutrient units are itemized and visibly added to the pool.
- [ ] The stage demand curve and cumulative uptake are shown over thermal time.
- [ ] A limiting nutrient or pH factor is attributed to the growth or yield cap.
- [ ] Harvest export is reconciled against applied and remaining nutrients.
- [ ] Any uptake or sufficiency value the engine does not publish shows an honest unavailable state.

- [ ] No raw tool name, JSON or field id appears on the Nutrition tab or planner; fields and products are named.
- [ ] Every nutrient figure names its element and unit (kg N/ha), pH is labelled unitless, and the rate is bounded and defaulted.
- [ ] The planner shows each gauge's expected move and the cost before Confirm, and the receipt keeps them after.
- [ ] The limiting nutrient is named in text, and an unpublished uptake value says so instead of showing zero.
- [ ] A test names the behaviour: the demand curve outruns the pool, the limiting gauge falls, and a timely application recovers it.

## Core dependencies (out of scope)

- Nutrient sufficiency, pH quality, uptake shapes, cumulative uptake and yield potential are engine systems; the UI displays their values.
- Fertilizer product composition and nutrient application remain engine authority.
- Harvest nutrient export and yield settlement remain engine authority.
