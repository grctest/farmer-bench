# Graze rest parasite load farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md`. Focus: the Guided Farm experience of rotational grazing - load building on grazed paddocks, decaying on rested ones, and the drench and withdrawal that follow.

## Player fantasy

You can see the worm pressure move across your paddocks. Grazing builds it, resting lets it fall, and you want to feel the rotation as a real plan: watch a paddock's load climb while the herd is on it, let it rest until the load drops, drench when you must, and respect the withdrawal before the sale.

## Goals

- **See the load**: each paddock's parasite load, days grazed and days rested on the paddock card before any allocation.
- **Understand accumulation**: grazing raises the persisted load day by day, shown as a number and a trend, not a hidden score.
- **Understand decay**: rest lowers it, with a visible floor so a long rest is honestly rewarded and no longer assumed to help.
- **Reach health**: the load must touch intake, condition or health in a way the player can see - if it is stored but never consumed, the game says so instead of pretending.
- **Drench with discipline**: a drench shows its efficacy, cost and withdrawal days, and a sale respects the withdrawal.
- **Learn the trade-off**: the recap compares heavy grazing against rest plus drench.

## Where it appears

- **Guided Farm:** the Animals desk paddock card, the Rotation map, the Health board with drench and withdrawal, Worm event cards, and the season recap.
- **Manual:** the grazing, health and drench forms with paddock and herd pickers - brief.
- **AI cockpit:** the paddock and herd view with load, rest days and treatments, calls made and rejected with reason - brief.

## Core loop

1. **Notice** the paddock load and the herd's condition on the paddock card.
2. **Choose** to move the herd, rest a paddock, drench, or hold.
3. **Confirm** after a preview of load change, drench withdrawal and cost.
4. **See** the settled result next day: the load, the condition and any health effect.
5. **Plan** the next move from the rotation map and the recap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the paddock | Paddock card | - | Load, days grazed, days rested, herd condition |
| Move the herd | Rotation map > Move | Herd, paddock | Herd moves; graze days start on the new paddock |
| Rest a paddock | Rotation map > Rest | Paddock | Rest days begin; load decays toward the floor |
| Drench | Health board > Drench | Herd, product | Efficacy and withdrawal previewed, then applied |
| Read the withdrawal | Health board > Withdrawal | Herd | Days remaining, the product and the sale block |
| Review the season | Season recap > Parasites | - | Heavy grazing versus rest plus drench |

- Herd, paddock and drench product are pickers over what the farm already knows (`North paddock · 12 ac · load 41 · rested 8 days`, the herd with its head count and condition, products with efficacy and withdrawal on each option); opening Move or Drench from the paddock card preselects that paddock and herd, and no id is typed.
- Rest days are a bounded stepper (1-60 days, unit "days") defaulted to the days still needed to reach the floor, and the drench quantity is bounded to the herd's head count with the cost updating as it changes.

## Screens and panels

- **Paddock card:** load with a 30-day sparkline, days grazed, days rested, the floor line, and the herd currently on it.
- **Rotation map:** paddocks shaded by load with a legend in words, the planned move, and the rest days each paddock has had.
- **Health board:** herd condition, fecal egg count if available, drench history, and withdrawal countdown.
- **Drench dialog:** product, efficacy as a percent, cost, withdrawal days, and the next sale date it clears.
- **Worm event card:** the load's effect on the herd, or an honest note that the load is tracked but has no priced effect yet.
- **Empty state:** "No paddocks grazed yet. Load appears once the herd starts grazing."

## Feedback and consequences

- **Before commitment**: the load before and after, expected rest days to reach the floor, drench efficacy, cost and withdrawal.
- **After commitment**: journal lines naming the paddock, the herd, the action and the settled load change; cash deltas for drench.
- **Warnings**: load above the herd's tolerance band, a sale inside a withdrawal window, and a paddock grazed past its safe days.
- **Never hide**: the floor value, the withdrawal block, or the fact that the load is tracked without a health consequence - say so plainly rather than implying harm.
- **Receipt:** every move, rest and drench ends on an in-dialog receipt - the settled load, the cost posted, the withdrawal end day and the herd or paddock state after - with "Do another" keeping the same herd or paddock selected.
- **The deal before commitment:** the drench dialog shows cash before and after, the efficacy and the first sale date it clears; the move preview shows the load the new paddock starts at and how many safe graze days it carries; an action that moves no cash says so on its receipt.

## Progression and unlocks

- **New player:** one paddock, one herd, and the load readout through a first graze.
- **Mid game:** a two- or three-paddock rotation with rest and the first drench.
- **Later:** a full rotation plan, withdrawal-aware sales, and a recap comparing strategies.

## Failure and recovery

- "This herd cannot be sold: 12 days of withdrawal remain from the drench on day 88." -> the health board shows the countdown and the drench receipt.
- "This paddock has rested enough to reach the load floor. More rest does not lower it further." -> the card shows the floor line.
- "The herd has grazed 18 days on this paddock, past its safe window." -> the load trend and a suggested move are shown.
- Every refusal stays in the journal with its reason and the next valid action.

## Workers and automation

- Moving the herd and drenching are work orders with a crew and a phase; the rotation map shows who is assigned and what waits.
- Rotation can be planned ahead; the plan chip shows the day and the condition that would cancel it.

## Accessibility and comfort

- Keyboard path: paddock card -> rotation map -> move or drench -> confirm; focus returns to the card.
- Load bands use words and icons ("high", "resting", "at floor"), not only color.
- Load units, days and withdrawal days with tabular figures; estimates are marked.
- Reduced motion: the load sparkline snaps to its latest point; pasture sway is decorative and can be off.
- Plain words: "parasite load", "rest days", "drench" and "withdrawal" are explained once.
- The paddock card, rotation map and drench dialog reflow to one column at 360 px with no horizontal scroll, and the map's herd markers and product rows keep 44 px touch targets.
- Axe serious/critical clean on the Animals desk with the drench dialog open; the visible button text is the accessible name ("Drench the herd", not an engine verb), and the withdrawal countdown is a live status in words, not colour alone.

## Player mental model and learnability

- **Prerequisites:** animals pick up worms grazing, resting pasture helps, and treated animals cannot be sold for a while.
- **Likely misconception:** that a high load is always immediately harmful, or that resting forever keeps helping - students will misread both. The floor line and the honest health note correct this.
- **First success:** resting a paddock and watching its load fall to the floor, then moving the herd onto it.
- **Teaching order:** load -> graze days -> rest days -> floor -> drench -> withdrawal, by doing through one rotation.
- **Safe practice:** Practice mode with two paddocks; moves are reversible and a drench is previewed with its withdrawal before it is applied.

## Usability risks

- **A sale is attempted inside withdrawal** - prevention: the sale action is blocked with the days remaining and the product named; recovery: the countdown links to the health board.
- **The load is assumed to hurt the herd when it does not** - prevention: the card states the current health effect honestly, including "no priced effect yet"; recovery: the detail explains what consumes the load and what does not.
- **Days grazed and days rested are confused** - prevention: two separate counters with different icons; recovery: the sparkline shows the direction of the load.
- **The floor is assumed to be zero** - prevention: the floor line is drawn and labeled; recovery: the recap shows rest days against load.
- **A drench option disabled with no visible reason** - prevention: a herd already inside withdrawal or a product the farm cannot afford stays in the list with the reason written out ("9 days of withdrawal remain", "costs $180, cash is $90") and the default skips it; recovery: the health board shows the countdown and the cash figure beside the option.
- **A missing fecal egg count read as zero** - prevention: the health board renders "not tested" distinctly from a tested count of 0 and shows the last test day; recovery: the drench decision can still be made from observed condition, and the board offers the test.

## Emotional experience and pacing

- **Before:** stewardship - a herd to keep healthy and pasture to manage.
- **During:** a planning rhythm of moves and rests, punctuated by a drench decision.
- **After:** satisfaction when a rested paddock is clean, and a sober respect for withdrawal before a sale.
- **Peak and ending:** the peak is a rotation completed with the herd healthy; the ending is the recap. Remove false alarm: no horror-shock when the load is only a number.

## Juice and feedback moments

- **Load climbs** (level 1): the sparkline extends and the band word updates; reduced motion: value changes in place; sound: none.
- **Paddock reaches the floor** (level 2): the load line settles on the floor marker and the paddock badge reads "rested"; reduced motion: final value; sound: none.
- **Herd moves to a rested paddock** (level 2): the map tile swaps its herd marker and the load readout resets to graze mode; reduced motion: static tile; sound: soft hooves, opt-in.
- **Drench clears** (level 3): the withdrawal countdown finishes and the sale unblocks, once; reduced motion: static countdown; sound: a single quiet chime, opt-in.

## Open questions

- How many paddocks before the rotation map becomes unreadable?
- Should the load floor be a hard constant or vary with weather and season?
- Is the drench decision better taught through a health scare or through the economics of withdrawal?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The paddock card shows load, days grazed and days rested before allocation.
- [ ] Grazing raises the load and rest lowers it toward a visible floor.
- [ ] The card states honestly whether the load currently affects herd health.
- [ ] A drench shows efficacy, cost and withdrawal, and a sale inside withdrawal is blocked with the countdown.
- [ ] The recap compares heavy grazing with rest plus drench.
- [ ] Every move, rest and drench ends in a receipt with the settled load, any cost posted and the withdrawal end day; "Do another" keeps the herd or paddock selected.
- [ ] The drench dialog shows cash before and after, efficacy and the first sale date it clears, with the deal readable before confirm.
- [ ] Herd, paddock and product are pickers with readable labels, no raw id is typed, and rest days are a bounded, unit-labelled stepper defaulted to the days to the floor.
- [ ] A herd under withdrawal is a disabled option with its days remaining written out, never a silently missing choice.
- [ ] The Animals desk at 360 px has no horizontal overflow, the drench dialog is axe serious/critical clean, and Escape closes it back to the paddock card with focus returned.

## Core dependencies (out of scope)

- The per-graze-day gain, per-rest-day decay, floor, drench efficacy and withdrawal are engine calibration; the UI displays them.
- The nightly herd pass owns condition and health outcomes; the UI reports them and never invents a health effect for the load.
- Sale gating during withdrawal is engine authority; the UI shows the block and the countdown.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
