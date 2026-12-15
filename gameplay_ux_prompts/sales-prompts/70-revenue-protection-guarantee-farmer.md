# Revenue protection guarantee - gameplay UX prompt

> Adapted from `prompts/sales-prompts/70-revenue-protection-guarantee-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Buy a safety net for the whole season's revenue, then watch it work: projected price at planting, harvest price at the end, your own yield history in the middle - and one honest indemnity if the year comes up short.

## Goals

- Make the guarantee formula tangible: APH yield x coverage level x the price basis equals the guarantee, updated as prices move.
- Show the two prices that matter: projected price when you enroll and harvest price when the season closes, with the difference explained.
- Keep the premium honest: what you pay, what is subsidized and what the coverage level changes.
- Enforce timeliness and dedupe: a claim deadline and exactly one indemnity per policy-year.
- Make the year-end settlement a clear moment: guarantee versus actual revenue, and the indemnity if any.

## Where it appears

- **Guided Farm:** a "Revenue Protection" card, a Season Monitor with the two price lines, and a Harvest Settlement screen at year end.
- **Manual:** More Tools > Money & Risk > Insurance > Revenue policy with the coverage ladder.
- **AI cockpit:** a guarantee job view showing the price basis, APH input, the claim deadline and the final indemnity.

## Core loop

1. **Choose** coverage before the sales-closing day, seeing the guarantee and premium.
2. **Watch** projected and harvest prices during the season.
3. **Report** a loss if one occurs, keeping the deadline in view.
4. **See** the year-end comparison: guarantee versus realized revenue.
5. **Receive** the single indemnity or the "no claim" explanation.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare coverage | Insurance card > "Revenue protection" | Crop, coverage level | Shows guarantee, premium and subsidy for each level |
| Enroll | Policy builder > "Enroll" | Crop, coverage, acres | Creates the policy and posts the premium |
| Monitor prices | Season Monitor | - | Shows projected price, harvest price and the guarantee change |
| Report a loss | Claim card > "Report loss" | Date, cause, documents | Starts the claim and stamps timeliness |
| View settlement | Harvest Settlement | - | Shows guarantee, actual revenue and indemnity |
| Pick a coverage level | Policy builder > Coverage | Radio table of levels with guarantee, premium and subsidy per row, default the recommended level | Updates the guarantee meter and premium |
| Pick crop and acres | Policy builder > Crop | Picker of insurable crops and whole acres capped at the insurable acres, default all plantable acres | Sets the guarantee basis |
| Set claim date | Report loss > Date | Date picker, default today and no later than the claim deadline | Stamps timeliness |

## Screens and panels

- **Guarantee meter:** a big number with its formula underneath and a "what changed" note when a price moves.
- **Price pair:** projected price and harvest price as two lines on a chart with the latest values and the guarantee impact.
- **Premium panel:** coverage level table - guarantee, farmer premium, subsidy, total - sorted by risk.
- **Claim card:** deadline countdown, documents, status and an indemnity preview.
- **Settlement receipt:** guarantee, actual revenue, shortfall and indemnity, plus a line on what drove the outcome (price, yield or both).
- **Empty state:** "No revenue protection yet. Compare coverage levels before the sales-closing day."

## Feedback and consequences

- **Before commitment:** guarantee, premium, subsidy, the deadline and what happens at each coverage level.
- **After commitment:** journal line ("Revenue protection enrolled: guarantee $148,000, premium paid $4,200, subsidy $2,800"), and the policy card.
- **Warnings:** "Sales-closing day is in 5 days", "Harvest price has fallen - your guarantee changed", "Claim deadline in 10 days".
- **Never hide:** the harvest price effect, the deadline or the dedupe rule.
- **In-dialog receipt:** enrollment and settlement keep their result in the dialog - guarantee, premium and subsidy, and at year end guarantee versus actual revenue with the indemnity - with "View policy" and "Done".
- **The deal before commitment:** Review shows the guarantee formula with current inputs, the premium and subsidy split, the sales-closing day and cash before -> after; the guarantee is marked provisional while the harvest price can still move it.

## Progression and unlocks

- **New player:** one crop, three coverage levels, a plain-language explainer.
- **Mid game:** multiple crops, enterprise-unit policies and a season comparison.
- **Later:** price monitoring subscriptions and the AI cockpit's risk-adjusted comparison of insured and uninsured years.

## Failure and recovery

- "The claim was filed after the deadline. No indemnity is payable." -> button "See next year's options".
- "A claim for this policy-year already exists." -> button "View claim".
- "The acres on this claim exceed the insured acres." -> the excess is rejected and the insurable acres are shown.
- A denied claim explains the reason and whether an appeal is available.

## Workers and automation

- The policy paperwork consumes owner-hours; the crew panel shows it.
- A price monitor can alert when the guarantee changes materially.
- AI mode: the cockpit shows the model's coverage choice, claim timing and indemnity.

## Accessibility and comfort

- The price chart has a table view and a short text summary.
- Coverage levels are compared in a real table with headers and a recommended row explained, not just highlighted.
- Currency and yield values use tabular figures with units.
- Deadlines are announced as both dates and days remaining.
- Keyboard path from Insurance card -> coverage table -> enroll -> confirm.
- At 360 px the coverage table collapses to stacked rows per level with the recommended row first in reading order, and the price chart falls back to its table; no horizontal overflow, and level rows and acre inputs keep 44 px targets.
- Axe is clean of serious/critical findings on the policy card and settlement screen, and the guarantee meter's accessible name includes its formula, matching the visible breakdown.

## Player mental model and learnability

- **Prerequisites:** the student knows a yield history exists, that prices move, and that a guarantee is a promised floor.
- **Likely misconception:** the guarantee is fixed at enrollment. The harvest price can move it, so the guarantee meter must show the formula and a "what changed" note when a price moves.
- **First success:** compare three coverage levels, enroll in one, and watch the guarantee meter update as the projected price moves.
- **Teaching order:** compare coverage, read the two prices, enroll before the sales-closing day, monitor, then read the year-end settlement.
- **Safe practice:** the first policy has one crop and three coverage levels with a plain-language explainer, and the sales-closing day is shown early.

## Usability risks

- **Choosing coverage without seeing the premium trade-off** - prevention: the coverage table shows guarantee, farmer premium and subsidy per level, sorted by risk; recovery: the recommended row is explained, not just highlighted.
- **Missing the sales-closing day** - prevention: a countdown sits on the policy card and the season monitor; recovery: after it passes, the card explains the next enrollment window.
- **Filing a duplicate or late claim** - prevention: the claim card shows the deadline and marks an existing claim; recovery: the refusal links to the existing claim or the deadline.
- **Believing a typed price or APH changes the guarantee** - prevention: inputs are read-only and labeled from the engine; recovery: the formula shows the actual inputs.
- **The guarantee read as locked at enrollment** - prevention: the meter shows "projected price - harvest price - guarantee" with a "what changed" note after each move; recovery: the settlement receipt attributes the outcome to price, yield or both.
- **A missing harvest price shown as $0** - prevention: before discovery the harvest price row says "not published yet" rather than zero; recovery: the guarantee holds at the projected basis until the price exists, and the note says so.

## Emotional experience and pacing

- **Before:** prudence, with a little sticker shock at the premium.
- **During:** watchful tension as the two price lines move against the guarantee.
- **After:** relief if the indemnity lands; honest acceptance if the year was good enough without it.
- **Peak and ending:** the harvest-price move that changes the guarantee is the peak; the settlement receipt comparing guarantee with actual revenue is the ending. Remove the feeling that the formula is a mystery.

## Juice and feedback moments

- **Guarantee meter** (level 1): the big number and formula update with a short "what changed" note when a price moves; reduced motion: same; sound: none.
- **Price pair chart** (level 1): projected and harvest lines plot with latest values; reduced motion: table equivalent shown; sound: none.
- **Enrollment posted** (level 2): the policy card appears with premium and subsidy split; reduced motion: final card; sound: none.
- **Settlement receipt** (level 3): guarantee versus actual revenue resolves into an indemnity that counts up; reduced motion: final indemnity; sound: cash register, opt-in.

## Open questions

- Do students grasp the harvest-price effect better as a line crossing or as a sentence?
- Should the coverage ladder recommend one row, or is that steering?
- Is revenue protection taught too early if it outshines simpler insurance?

## Acceptance criteria

- [ ] A student can compare coverage, enroll and understand the guarantee without JSON or tool names.
- [ ] The guarantee formula is shown with the current inputs.
- [ ] Projected and harvest prices are both visible and their effect is explained.
- [ ] The premium and subsidy are shown separately.
- [ ] A price or APH typed in by the player has no effect on the guarantee.
- [ ] A duplicate or late claim pays nothing and shows the existing claim or deadline.
- [ ] The year-end indemnity posts once and is visible in the journal/inbox.
- [ ] No raw tool name, JSON or policy id appears on the policy card or settlement; coverage levels are named by what they promise.
- [ ] Every number is bounded and unit-labelled: acres cap at the insured acres, and guarantee, premium and subsidy carry $ with the formula shown.
- [ ] Current state sits beside the choice: the two prices and the current guarantee are visible while comparing coverage levels.
- [ ] Enrollment and settlement each end in an in-dialog receipt, and a "no claim" year explains why.
- [ ] A 360 px render of the coverage table and settlement has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- RMA crop profiles, premium rates, subsidy shares, price discovery and indemnity math are engine calibration.
- Night posting and policy year scoping are finance-system rules.
- Timeliness rules and claim keys are engine rules.
