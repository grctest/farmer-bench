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

## Acceptance criteria

- [ ] A student can compare coverage, enroll and understand the guarantee without JSON or tool names.
- [ ] The guarantee formula is shown with the current inputs.
- [ ] Projected and harvest prices are both visible and their effect is explained.
- [ ] The premium and subsidy are shown separately.
- [ ] A price or APH typed in by the player has no effect on the guarantee.
- [ ] A duplicate or late claim pays nothing and shows the existing claim or deadline.
- [ ] The year-end indemnity posts once and is visible in the journal/inbox.

## Core dependencies (out of scope)

- RMA crop profiles, premium rates, subsidy shares, price discovery and indemnity math are engine calibration.
- Night posting and policy year scoping are finance-system rules.
- Timeliness rules and claim keys are engine rules.
