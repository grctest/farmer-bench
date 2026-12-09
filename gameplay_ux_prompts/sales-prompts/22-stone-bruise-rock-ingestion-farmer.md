# Stones, bruising and rock ingestion - gameplay UX prompt

> Adapted from `prompts/sales-prompts/22-stone-bruise-rock-ingestion-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Feel the ground before you dig: stony fields bruise your roots and hide rocks that can wreck a machine - so scout, protect and harvest smart.

## Goals

- Make stone risk readable before harvest: which fields are stony, and what that means for the crop's sale value.
- Make bruise dockage a visible line on the sale, not a mystery haircut.
- Make rock strikes dramatic and fair: a real repair bill and real downtime, with clear prevention.
- Reward mitigation: a rock trap, slower harvest speed or a hired operator should show a payoff.
- Keep machinery and crops in one story: the field's condition affects both the harvest and the year.

## Where it appears

- **Guided Farm:** Field card with a stone-risk badge; harvest preview dialog; root-crop lot card with a bruise-dockage row; machinery card with condition and a downtime banner.
- **Manual:** the soil-read panel, the harvest form, the repair work order and the root-crop sale form.
- **AI cockpit:** the model's scouting, harvest and repair decisions with the stone risk it saw and the dockage or repair cost it got.

## Core loop

1. **Notice** the stone-risk badge on a field and the machinery condition of the harvester.
2. **Choose** a mitigation: scout first, slow the pass, fit a rock trap, or hire an operator.
3. **Confirm** the harvest with a preview of expected bruise dockage and rock-strike risk.
4. **See** the outcome: crop lot with a bruise score, or a rock strike with repair cost and downtime days.
5. **Recover:** repair the machine, reschedule work orders, and sell the lot with the dockage explained.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout stones | Field card > Scout | Field | Reveals stone load and rock-risk zones for the season |
| Harvest root crop | Field card > Harvest | Field, machine, speed, rock protection | Crop lot plus a bruise score |
| Fit rock trap | Machinery card > Upgrades | Machine | Reduces rock damage when fitted |
| Repair machine | Machinery card > Repair | Machine, vendor | Pays repair cost and clears or shortens downtime |
| Sell root crop | Holdings > lot > Sell | Lot, buyer | Quote shows gross, bruise dockage and net |

## Screens and panels

- **Field stone card:** a simple low/medium/high risk scale, a "what this means" sentence and a map tint.
- **Harvest preview:** expected bruise dockage range, rock-strike chance, machine wear and a "protect" toggle.
- **Root-crop lot card:** bruise percentage, dockage in cents per unit and a net-price estimate.
- **Machinery downtime banner:** "Harvester down 3 days - repair or rent a replacement", with work orders that depend on it listed.
- **Empty state:** "No stone survey yet. Scout a field to see what the soil is hiding."

## Feedback and consequences

- **Before commitment:** stone risk, expected dockage, strike risk, mitigation cost and the trade-off ("slower pass = less dockage, more days").
- **After commitment:** lot bruise score, dockage on the sale, rock-strike event card, repair bill and downtime.
- **Warnings:** "Stony ground ahead - harvest speed high", "Rock trap missing on a high-risk field", "Repair shop booked - 2-day wait", "This lot's dockage is 8% of gross".
- **Comparison:** after the first stony harvest, show "a clean field would have paid X more" as a learning recap.

## Progression and unlocks

- **New player:** "Scout a field" -> "Harvest a root crop" -> "Sell a bruised lot".
- **Mid game:** rock trap upgrade, machine-downtime planning and multi-field scouting.
- **Later:** stony-soil mapping, operator skill that reduces bruising, and AI cockpit comparison of stony versus clean years.

## Failure and recovery

- "The harvester hit rock and is damaged." -> "Repair now" or "Rent a replacement" with cost and downtime shown.
- "This field is too stony for the current header." -> "Fit a rock trap" or "Harvest slower".
- "The lot's bruise dockage is high." -> "Sell now at dockage" or "Hold and inspect for a better buyer".
- "Work orders are blocked by machine downtime." -> a list of affected orders with reschedule options.

## Workers and automation

- Harvesting and rock-picking are chores; a skilled operator reduces bruising and a rock-picking crew clears fields.
- The crew panel shows who is available during downtime and which fields wait.
- In AI mode the cockpit shows the model's scouting-to-harvest decision and the repair it triggered.

## Accessibility and comfort

- Keyboard path: farm map > field > Scout/Harvest > confirm.
- Stone risk uses three labeled shapes (low, medium, high) with text, not color alone.
- Dockage shows as both a percentage and a money amount in the player's currency.
- The strike event has a text summary plus a replay-free description; reduced motion skips the shake animation.
- Numbers use tabular figures and explicit units.

## Acceptance criteria

- [ ] Stone risk is visible before harvest and explained in one plain sentence.
- [ ] The harvest preview shows expected bruise dockage and rock-strike risk before commitment.
- [ ] The bruise dockage on the receipt equals the dockage previewed (or the preview shows a range and the reason for the final value).
- [ ] A rock strike produces a real repair cost and a real downtime that blocks listed work orders.
- [ ] A mitigation (trap, speed, operator) shows its cost and its expected reduction before it is applied.
- [ ] The player can always see which field and machine caused a loss.
- [ ] The result appears in the journal and inbox and links to the field, lot and machine.

## Core dependencies (out of scope)

- Stone distribution, rock-strike probability, bruise sensitivity and repair costs are engine calibration.
- Soil maps and field conditions come from the environmental and crops systems.
- Machine wear and downtime scheduling are machinery-system rules; the UI only presents them.
