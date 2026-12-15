# Biogas digester - gameplay UX prompt

> Adapted from `prompts/sales-prompts/55-biogas-revenue-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your manure pile stops being a smell and starts being a cheque. Build a digester once the herd is big enough, feed it every day, collect annual biogas revenue, and spread the digestate back on your fields as better-than-raw fertilizer.

## Goals

- Make the digester a project with requirements: herd size, power, manure supply and capital.
- Show feedstock flowing: manure in, gas and digestate out, with a gauge the player can read.
- Post revenue as a clear annual settlement tied to the digester, not a mystery credit.
- Return digestate to fields as a real nutrient benefit the player can apply and see.
- Teach the trade-off: the digester ties up capital and depends on the herd you keep.

## Where it appears

- **Guided Farm:** a "Biogas" card under Diversify; a requirements checklist when locked; a digester card with feedstock and revenue; a digestate planner; inbox settlement.
- **Manual:** Diversify > Biogas, and Nutrients > Digestate.
- **AI cockpit:** a digester view showing the model's build decision, feedstock routing and revenue.

## Core loop

1. **Notice** the Biogas card with locked requirements ("90 of 150 cows", "Power: available").
2. **Grow** the herd or power supply until the requirements are met.
3. **Build** the digester with a capital preview and annual revenue estimate.
4. **Feed** manure into it daily - the feedstock gauge rises and falls with the herd.
5. **Collect** the annual revenue in the inbox.
6. **Plan** digestate application: field, rate and nutrient delta.
7. **Evaluate** the project: cumulative revenue versus capital.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View project | Diversify > Biogas | - | Requirements, capital, revenue, feedstock |
| Build digester | Project card | Site, capacity | Capital posted, digester built if gates pass |
| Route manure | Digester card | Manure source, amount | Feedstock gauge changes |
| Apply digestate | Digestate planner | Field, rate | Nutrient state changes, field card updates |
| View settlement | Inbox | - | Annual revenue ticket |
| Dispose / sell digester | Project detail | - | Resale share applied if the asset is sold |

- **Site and capacity controls:** the site is picked from the farm's structures by name and footprint, and capacity is a bounded option list (small / medium / large) with capital and estimated revenue on each row - never a free-text id or an unbounded number.
- **Manure routing form:** manure source is a select over the herd's manure stores with the amount on hand beside each, and the amount field is bounded by what is available and by daily need, with tonnes as a unit chip.
- **Digestate planner form:** the field is chosen from the farm's fields by name and acreage, the rate is a bounded number (lbs/acre) with the nutrient preview updating live, and the remaining capacity is shown next to the input.

## Screens and panels

- **Requirements checklist:** herd size with current/target, power availability, manure supply, capital needed - each with a green check or a reason and a link to fix it.
- **Digester card:** feedstock gauge (manure in storage versus daily need), gas output estimate, annual revenue, days since last payment, condition.
- **Revenue ticket:** period, revenue, cash delta and cumulative total.
- **Digestate planner:** field picker, application rate, nutrient preview (N-P-K equivalents), capacity limit and a "versus raw manure" comparison.
- **Resale card:** if the player can dispose of the digester, the resale share and resulting cash.
- **Empty state:** "No digester. You need a larger herd and available power to make one pay."

## Feedback and consequences

- **Before build:** capital, annual revenue, simple payback, feedstock assumption and digestate nutrient value.
- **After build:** journal line ("Digester built: -$250,000; annual biogas revenue $38,000"), feedstock updates.
- **Warnings:** "Herd too small to feed the digester", "Power is unavailable - the digester is idle", "Digestate storage is full".
- **Never hide:** the dependency on herd size or the fact that digestate has nutrient value.
- **In-dialog receipt:** the build and the annual settlement both end in a receipt in place - the seal, capital or revenue as money lines, cumulative total and payback - with "View project" or "Do another", instead of closing to a toast.
- **Deal visible before commitment:** the build Review shows capital, annual revenue estimate, payback, feedstock assumption, digestate nutrient value and cash after together, so the project is legible before it is built.

## Progression and unlocks

- **New player:** the Biogas card is visible but locked with clear requirements, as an aspiration.
- **Mid game:** after herd growth, the build unlocks and a first annual payment lands.
- **Later:** capacity upgrades, digestate optimization and power sale synergy.
- **AI cockpit:** the digester view unlocks after the player uses AI mode.

## Failure and recovery

- "You need 150 cows to feed this digester; you have 90." -> "View herd" or "Build a smaller digester".
- "Power is unavailable. Start the generator or wait for the grid." -> "Start generator".
- "Digestate storage is full. Apply to a field or it will be lost." -> "Open digestate planner".
- A failed build leaves cash and the farm unchanged with the unmet requirement named.

## Workers and automation

- Manure handling and digestate spreading are work orders; the crew panel shows the schedule.
- AI mode: the cockpit shows whether the model fed the digester and applied the digestate or only collected revenue.

## Accessibility and comfort

- Keyboard path from the Diversify card to the project and planner.
- The requirements checklist uses text plus icon.
- The feedstock gauge also shows a number ("68% full, 12 days of feedstock").
- Revenue and nutrient values are tabular with units.
- Reduced motion removes the gas-flame animation.
- Keyboard: the requirements checklist links, the build form, the feedstock gauge's routing control and the digestate planner are reachable in order; Escape closes the planner and returns focus to the digester card.
- At 360 px the requirements checklist and nutrient preview stack in one column with no horizontal overflow; the feedstock gauge keeps its numeric label and the planner's apply button stays 44 px.

## Player mental model and learnability

- **Prerequisites:** the student knows the herd size, that manure is produced, and that a digester is a capital asset with an annual return.
- **Likely misconception:** the digester runs itself once built. It needs manure daily and power to run, so the card must show the feedstock gauge and the power check, not just the revenue.
- **First success:** meet the herd and power requirements, build a small digester and collect the first annual biogas payment.
- **Teaching order:** read the locked requirements, grow the herd, preview capital and revenue, build, feed, then apply the digestate.
- **Safe practice:** the card is visible but locked as an aspiration, so the student can study the requirements without spending anything.

## Usability risks

- **Building a digester the herd cannot feed** - prevention: the requirements checklist shows "90 of 150 cows" and the build button stays gated; recovery: "View herd" or "Build a smaller digester".
- **Letting digestate storage fill and lose nutrients** - prevention: the digester card warns at 80% storage; recovery: "Open digestate planner" applies it to a field.
- **Ignoring the power dependency** - prevention: the checklist shows power availability with a reason; recovery: "Start generator" or wait for the grid.
- **Treating biogas revenue as profit** - prevention: the project card shows cumulative revenue against capital; recovery: payback is restated on the revenue ticket.
- **A gated Build button with no visible reason** - prevention: each unmet gate shows "90 of 150 cows" with a link beside it, tied to the button by `aria-describedby`; recovery: the link opens the herd or power screen and the checklist updates on return.
- **Digestate storage silently overflowing** - prevention: the card warns at 80% with "storage full loses nutrients"; recovery: "Open digestate planner" is one click from the warning.
- **An estimated annual revenue read as settled** - prevention: the revenue on the build form is labelled "estimate" until the first ticket; recovery: the ticket reconciles actual revenue to the estimate.

## Emotional experience and pacing

- **Before:** aspiration while the requirements are still out of reach.
- **During:** the satisfaction of watching the feedstock gauge respond to the herd and of routing digestate.
- **After:** pride in a closed loop - waste in, gas and fertilizer out.
- **Peak and ending:** the first annual revenue ticket is the peak; the digestate planner closing the nutrient loop is the ending. Remove any feeling that the revenue is a mystery credit.

## Juice and feedback moments

- **Requirements check** (level 1): each gate flips to a green check as the herd grows, with current and target numbers; reduced motion: instant check; sound: none.
- **Build complete** (level 3): the digester dome rises on the site and the feedstock gauge fills; reduced motion: final dome and gauge values; sound: low thrum, opt-in.
- **Annual revenue** (level 2): the ticket posts and cash counts up by the year's biogas amount; reduced motion: final amount with cumulative total; sound: none.
- **Digestate application** (level 2): the field's nutrient bars rise as the spreader passes; reduced motion: bars jump to final values; sound: none.

## Open questions

- Should the digester's revenue scale with herd size, or be fixed once built?
- Is digestate's "versus raw manure" comparison enough to teach its value?
- What herd gate makes the digester feel earned without making it unreachable in a first season?

## Acceptance criteria

- [ ] A student can see why the digester is locked and what unlocks it.
- [ ] Building requires the gates and shows capital, revenue and payback before confirmation.
- [ ] Annual revenue lands in cash with a ticket tied to the digester.
- [ ] Digestate application changes field nutrients and is visible afterward.
- [ ] The project card tracks cumulative revenue against capital.
- [ ] A locked or failed build leaves the farm unchanged and names the blocker.
- [ ] The herd-size dependency is visible, not hidden.
- [ ] No site, field or tool id appears on the biogas card or planner; sites and fields are picked from named lists.
- [ ] Manure amount and digestate rate are bounded, unit-labelled and show the available capacity beside them.
- [ ] The build Review shows capital, revenue estimate, payback, feedstock assumption and cash after before confirmation.
- [ ] The build and each annual settlement end in an in-dialog receipt that reconciles to the project card.
- [ ] The planner is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Digester capital, annual revenue, gate thresholds and resale share are engine/catalog values.
- Manure production and digestate nutrient content come from the herd/environmental systems.
- Power availability comes from the power system.
- NAV treatment of the digester asset comes from scoring.
