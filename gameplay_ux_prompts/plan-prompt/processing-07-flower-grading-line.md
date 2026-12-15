# Flower grading line - gameplay UX prompt

> Adapted from `prompts/plan-prompt/processing-07-flower-grading-line.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your cut flowers come in from the field in armloads. You are the florist-packhouse manager: sort each bunch by quality, drop the stems into the cooler, wrap the best ones, maybe tie a bouquet, and send them to a florist before they fade. It is the most tactile line on the farm - a grading table full of color where quality decides the price.

## Goals

- Make the flower grading line a complete, satisfying chain: fresh intake, grading, cooling, packing, optional bouquets, pricing and sale to a florist.
- Make grades legible and fair: **florist A, florist B, florist C and cull** derived from the actual stems and bunches, never from a label the player (or a caller) types.
- Make cooling and packing feel like they **preserve** quality rather than free degradation.
- Give each grade a trustworthy, source-set price - no caller-supplied price anywhere.
- Show how long bunches hold and how they decay on the line.
- Make labour, energy and packaging costs visible per batch.
- Make the line contribute to NAV and have resale value.
- Be honest if a piece is not yet in the game: show "research in progress", never a fake result.

## Where it appears

- **Guided Farm:** Shop -> Processing -> Flower grading line; Harvest -> "Send flowers to grading"; Holdings -> Flower line card; Inbox "Bunches are wilting" / "Bouquet order ready"; Plan-queue "Grade flower bunches" / "Pack and cool"; suggestion "Florist A bunch - sell premium"; journal.
- **Manual:** More Tools -> Flower grading; intake form; grading table; cooler controls; packing form; bouquet recipe; status; sale to florist; ledger.
- **AI cockpit:** bunches in, grade distribution, cooler state, shelf-life countdown, labour/energy cost per batch, bouquet margin, NAV.

## Core loop

1. **Harvest** cut flowers or sunflowers.
2. **Send** fresh bunches to the line.
3. **Grade** - see A/B/C/cull assigned from stem quality, not from a label.
4. **Cool** to slow decay.
5. **Pack** or **make a bouquet**.
6. **Price** - read the grade's market price.
7. **Sell** to the florist buyer.
8. **Review** grade mix, waste and margin.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build line | Shop -> Flower grading | - | Line built; capital charged |
| Intake bunches | Line card -> Intake | Fresh flower lot | Bunches recorded with stem quality and cut date |
| Grade | Grading table -> Grade | Batch | florist A/B/C/cull assigned from persisted quality |
| Cool | Cooler -> Cool | Batch | Decay slowed; grade preserved |
| Pack | Packing -> Pack | Batch, pack size | Packed product with cost posted |
| Make bouquet | Bouquet bench -> Recipe | Grade mix, wrap | Value-added bouquet lot |
| Price check | Sale panel | Grade | Read-only price by grade |
| Sell | Market -> Florist | Lot, quantity | Cash at source price |
| Inspect | Lot -> Details | - | Grade, age, hold life, value |

- The intake and bouquet forms use bunch pickers (crop, grade, stems, age - never a lot id), a whole-number stems/bunches field bounded by the batch and cooler capacity with a unit chip, pack-size and recipe selects instead of free text, and defaults at the first usable grade mix; no form offers a grade or price input.

## Screens and panels

- **Line card:** intake capacity, cooler temperature, bunches in each grade, oldest bunch age, labour and energy per day, next action.
- **Grading table:** a visual bench of bunches; each gets a grade stamp with the reason ("long stems, no blemish -> A"). A summary bar of A/B/C/cull.
- **Cooler panel:** temperature, capacity, decay rate, "cooling preserves grade" explanation, and a warning when bunches are warm too long.
- **Packing and bouquet bench:** pack options, bouquet recipes with a margin preview (inputs by grade, wrapper cost, output value).
- **Price board:** florist A/B/C prices, read-only, with the buyer's acceptance rules (cull never sells at premium).
- **Shelf-life strip:** hold life per grade, decay curve and days remaining.
- **Cost panel:** labour, cooling energy and packaging per batch, all itemized.
- **Empty state:** "No fresh flower bunches - harvest cut flowers or sunflowers."

## Feedback and consequences

- **Before intake:** freshness check; only fresh bunches are accepted.
- **Before grading:** estimated grade mix based on stem quality, never a guaranteed split.
- **Before packing/bouquet:** all costs, expected grade, and the price each grade earns.
- **After each step:** journal line, ledger entry for labour/energy/packaging, and updated grade distribution.
- **Decay:** "Bunches lost a grade - they sat warm for 2 days." Cooling visibly slows this.
- **No forged value:** the UI never offers a grade or a price field; the reasons for a grade are shown instead.
- **Cull honesty:** cull bunches cannot be sold as premium; the florist buyer's rules explain why.
- **Not yet built:** if a step is not in the current build, show "Coming soon - research in progress" and disable the action; never simulate a fake success.
- **The deal before the trigger:** packing and bouquet dialogs show the grade mix in, wrapper and labour cost, expected grade out and the florist price it earns in one block before confirm, with the margin labelled "estimate".
- **In-dialog receipt:** each step's result stays in the dialog - grade stamps with reasons, cost lines for labour, energy and packaging, and the updated A/B/C/cull summary - with "Next step" and "Done", so the sale price is never the only settled number.

## Progression and unlocks

- Unlocks with the first cut-flower or sunflower harvest.
- Tutorial: intake -> grade -> cool -> sell one bunch.
- Then: pack, then bouquet making.
- Later objectives: raise the A-grade share, keep waste under a target, and build a bouquet brand margin.
- Complexity grows from one line to a full packhouse.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Not fresh | "These bunches are too old to grade." | Compost or cull; harvest fresher next time |
| Wrong crop | "This line takes cut flowers and sunflowers only." | Choose a valid lot |
| Over capacity | "Intake is full - cool or sell some bunches." | Clear the backlog |
| Cooler full | "Cooler capacity reached." | Sell, pack or expand |
| Warm too long | "Bunches are wilting - cool them now." | Cool immediately |
| No cash for packaging | "Packing needs $X; you have $Y." | Sell a few bunches or borrow |
| Cull to premium buyer | "Cull bunches cannot be sold as florist A." | Sell to a lower outlet or compost |
| Not implemented | "This step is still being researched." | Use the available steps |

## Workers and automation

- Grading crew and packer duties; a florist contact can advise on grade mix.
- Optional duty: "Cool fresh bunches immediately after harvest" and "Pack all A-grade bunches".
- Bouquet making can be queued as a repeatable job with a recipe and a stop condition.
- No auto-sale at a player price; the florist buyer price is fixed by the market.

## Accessibility and comfort

- Keyboard path through intake, grading table, cooler and sale.
- Grades use letters + shapes + color; never color alone.
- Units: bunches, $/bunch, $, days, °C.
- The grading table has a list view for screen readers.
- Reduced-motion option for wilting animation.
- All decay and cost changes announced as text.
- The grading table's list view is the keyboard path: each bunch row is focusable with grade and reason read aloud, stamp actions are Enter/Space, and Escape closes any step dialog with focus returned to its row.
- At 360px the grading table collapses to the list view with no horizontal overflow, stamp and cooler controls are 44 px, and axe is clean on the line card, grading table and sale panel; the accessible names match the visible grade letters and price text.

## Player mental model and learnability

- **Prerequisites:** the student knows a lot can carry a grade, that a price can depend on it, and that cut flowers are perishable.
- **Likely misconception:** a grade is a label you can set. Grades come from stem quality, so the grading table must show the reason ("long stems, no blemish -> A") and never offer a grade field.
- **First success:** grade one bunch, cool it, and sell it at the florist A price with the grade reason visible.
- **Teaching order:** intake freshness, grade reasons, cooling, packing, bouquet making, then the price board and buyer rules.
- **Safe practice:** the first harvest is small and the cooler slows decay, so a beginner loses at most one grade while learning.

## Usability risks

- **Leaving bunches warm** - prevention: the wilting warning and cooler panel state the decay cost; recovery: cool now and report how many grades were lost.
- **Expecting cull to sell at premium** - prevention: the price board shows buyer acceptance by grade; recovery: a lower outlet or compost, with the reason explained.
- **Reading "Coming soon" as a bug** - prevention: disable the step with "Coming soon - research in progress" and point at the available steps; recovery: the line card lists what can be done today.
- **Treating the bouquet margin preview as final** - prevention: label it estimate and itemize labour, energy and wrapper cost; recovery: the receipt reconciles each cost line.
- **A "Coming soon" step reading as a bug or a silent skip** - prevention: the disabled step keeps its place with the reason and a list of what works today; recovery: the line card's next-action line points at an available step.
- **A wilting bunch with no visible reason** - prevention: the hold-life strip shows days remaining and "sat warm 2 days" as text, not colour alone; recovery: cool now and report the grades lost.

## Emotional experience and pacing

- **Before:** tactile delight - a grading table full of colour.
- **During:** focused sorting; each grade stamp is a small judgment.
- **After:** pride in the A-grade share; honest disappointment in the cull pile.
- **Peak and ending:** the first bouquet sale is the peak; the weekly grade-mix and waste review is the ending. Remove the tedium of handling every stem one by one.

## Juice and feedback moments

- **Grade stamp** (level 2): the stamp lands on the bunch with its reason line and the A/B/C/cull summary bar ticks; reduced motion: instant stamp and text; sound: soft stamp, opt-in.
- **Cooler engage** (level 1): the temperature ticks down and the decay rate visibly slows; reduced motion: static values; sound: none.
- **Bouquet completed** (level 3): stems gather into the wrap and the margin preview settles on its final value; reduced motion: the finished bouquet card appears; sound: ribbon pull, opt-in.
- **Wilting warning** (level 1): a bunch's hold-life strip shrinks with a text reason; reduced motion: text only; sound: none.

## Open questions

- Should grading be automatic with an inspection option, or manual for every bunch?
- Which bouquet recipe teaches margin without demanding a spreadsheet?
- How do we make cull feel fair rather than punishing?

## Acceptance criteria

- [ ] A student can take fresh bunches through grading, cooling, packing and sale without JSON.
- [ ] Grades A/B/C/cull come from stem quality and are explained, never typed in.
- [ ] No screen offers a price input; every price is read-only.
- [ ] Cooling slows decay; packing preserves grade.
- [ ] Bouquet economics show inputs, costs and output value.
- [ ] Labour, energy and packaging costs are itemized.
- [ ] The line has resale/NAV value shown once.
- [ ] Unimplemented steps are honestly disabled, not faked.
- [ ] Cull cannot reach the premium florist outlet.
- [ ] No form offers a grade or price input; the reasons for each grade are shown as text beside the stamp.
- [ ] Packing and bouquet dialogs preview the grade mix, costs and estimated margin before confirm, labelled "estimate".
- [ ] Each step ends in an in-dialog receipt with itemized costs and the updated grade mix, in one shell across intake, grading, cooler and sale.
- [ ] At 360px the list view has no horizontal overflow, targets are 44 px, axe is clean, and a test names the cull-to-premium rejection.
- [ ] An unimplemented step stays visible, disabled with "Coming soon - research in progress", and a wilting bunch shows its days and warm-days reason as text.

## Core dependencies (out of scope)

- The flower grading line, florist grades and bouquet output do not exist in the current build; they need engine and catalog work.
- Stem-quality derivation, grade rules, decay rates and price table.
- Labour/energy/packaging cost model, NAV/resale, and the florist buyer outlet.
