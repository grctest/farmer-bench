# Barn and machine shed - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-36-barn-and-machine-shed.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the builder and caretaker of the farmstead: a barn full of animals and a shed full of machines, both one storm away from trouble. The fantasy is quiet competence - knowing what is under each roof, protecting it before winter, and repairing what the weather breaks.

## Goals

- Make both structures real places with capacity, condition, damage and resale.
- Teach the barn as animal housing and the shed as machine protection.
- Make failure consequential: a failed barn loses 20 head of housing; a broken shed exposes machines.
- Show the storm cap (40%) and flood exposure (15%) honestly.
- Make repair a real, partial, paid process that clears storm damage only at full condition.
- Support sale/disposal at true condition.

## Where it appears

- **Guided Farm:** Farmstead card "Barn" and "Machine shed"; Plan-queue "Build/repair"; Inbox storm alerts; journal; Holdings structures list; suggestion "Storm coming - protect the shed".
- **Manual:** Structure tools (build, repair, protect, sell), lay-up form, housing form.
- **AI cockpit:** Trace shows build, stock, lay-up, storm damage, repair and sale.

## Core loop

1. **Notice** capacity, condition and weather risk.
2. **Choose** to build, stock, lay up, protect or repair.
3. **Confirm** the cost and the effect on animals or machines.
4. **See** the result: housed head, stored machines, damage %, resale value.
5. **Decide** next: repair fully, protect, relocate, or sell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build barn/shed | Farmstead card → Build | Size, site, cash/owner hours | New structure in Holdings |
| House animals | Barn card → House | Herd, head count | Head housed up to capacity |
| Lay up machine | Shed card → Lay up | Machine | Machine stored under cover |
| Draw machine | Shed card → Draw | Machine | Machine available for work |
| Protect from flood | Structure card → Protect | Protection option | Flood exposure reduced |
| Repair | Structure card → Repair | Full or partial quote | Condition restored; storm damage cleared only at full |
| Sell | Structure card → Sell | Sale type | Proceeds after fees |

- **Control specificity:** House animals is a herd picker plus a head stepper capped at remaining capacity; Lay up machine is a machine picker showing each machine's cover state and condition; Repair offers "Partial" and "Full" as labelled options with the storm-damage consequence on each.
- **Bounds, units, defaults:** head defaults to the herd's full count and clamps to free capacity with the overflow shown; repair days and cost appear per option; sq ft, head, % and $ are read-only with units.
- **Picker over id:** herd, machine, structure and sale type are chosen from the farm's lists with names and state; no structure or machine id is typed.

## Screens and panels

- **Farmstead structures list:** two cards with name, square footage, condition, storm damage %, flood exposure, capacity used, resale value and status chip.
- **Barn detail:** housing capacity bar (head), list of herds housed, and the "if this barn fails: -20 head housing" consequence note.
- **Shed detail:** stored machines with lay-up dates, cover status, and each machine's condition trend while stored.
- **Repair dialog:** partial vs full repair, cost, days, and "storm damage clears only at 100% condition".
- **Storm/protection panel:** forecast, exposure, protection cost and projected damage.
- **Sale dialog:** condition-based price, fees, and what happens to stored contents.

## Feedback and consequences

- **Before:** capacity, cost, condition, storm forecast and the expected effect.
- **During:** "Storm hit - barn damage 18% (cap 40%)", "Flood exposure - shed at 15%", "Barn failed - 20 head of housing lost".
- **After:** repaired condition, machine condition after storage, resale value change.
- **Overstock:** "Barn holds 40 head - you tried to house 48."
- **Uncovered machine:** "This machine is outside - extra winter wear."
- **Partial repair:** "Condition 68% - storm damage remains until full repair."
- **Protection:** "Flood protection installed - exposure reduced."
- **In-dialog receipt:** after a repair or sale the dialog keeps a receipt - structure, condition before/after, storm damage remaining, days, cost and NAV change - with "Protect" and "Sell" as next steps.
- **The deal is visible before commitment:** the repair dialog shows both quotes with the condition after each and whether storm damage will clear; the sale dialog shows the condition-based price, fees and what happens to stored contents.

## Progression and unlocks

- Appears when the player first buys animals or machinery.
- Tutorial chain: house one herd → lay up one machine → repair storm damage → sell a structure.
- Later objectives: survive a severe storm, keep machines serviceable through winter, avoid a barn failure, and complete a full repair cycle.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Overstock | "Capacity exceeded." | Reduce head or expand |
| Storm damage | "Storm damage on the barn." | Repair / protect |
| Flood | "Flood exposure on the shed." | Protect / repair |
| Barn failed | "Housing capacity reduced by 20 head." | Repair quickly, destock |
| Double repair | "Repair already in progress." | Wait |
| Double sale | "Already sold." | Refresh |

## Workers and automation

- Build/repair consumes owner or contractor hours; the crew panel shows them.
- Batch: protect shed, repair barn, lay up two machines.
- No automatic repair; the player chooses partial or full.

## Accessibility and comfort

- Keyboard: capacity steppers, repair options, sale dialog.
- Condition and damage shown as text + bar.
- Units: sq ft, head, %, $, days.
- Alerts are sentences, not colour-only.
- Reduced motion on storm effects.
- Screen-reader labels on capacity and damage bars.
- At 360 px the farmstead cards and the repair and sale dialogs stack with no horizontal overflow; capacity and damage bars keep numeric text beside the colour.
- Accessible names match visible content ("Barn: 40 of 40 head, condition 68%") and axe reports no serious or critical violations with the repair dialog open; steppers and the sale confirm are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need housing and machines need cover, and that structures have a condition.
- **Likely misconception:** a repaired structure is fully protected. Storm damage only clears at 100% condition; the repair dialog must say so before the quote.
- **First success:** house one herd in the barn, lay up one machine in the shed, and see both capacity bars and condition chips update.
- **Teaching order:** capacity, condition and storm exposure, housing versus lay-up, partial versus full repair, resale.
- **Safe practice:** a mild first storm season with one structure lets a student watch damage and repair without losing animals.

## Usability risks

- **Overstocking the barn** - prevention: the capacity stepper caps at the housed head and shows "40 head" beside the herd; recovery: the message "Barn holds 40 head - you tried to house 48" and a destock or expand choice.
- **Assuming a partial repair clears storm damage** - prevention: the repair dialog separates condition repair from storm-damage clearing; recovery: the card keeps the storm damage % until a full repair, and the receipt says why.
- **Leaving machines outside for winter** - prevention: an uncovered machine chip shows the extra winter wear; recovery: lay up from the shed card and watch the condition trend while stored.
- **Reading the 40% storm cap as a guarantee** - prevention: the storm panel shows expected damage up to the cap, not always the cap; recovery: the receipt states the damage, the cap and the NAV change.
- **A full barn read as a healthy barn** - prevention: capacity used, condition and storm damage are three separate chips, never one status; recovery: the consequence note says what a failure would cost in head.
- **Stored machines assumed safe from a storm** - prevention: the shed detail shows shed condition beside the stored list and promises no protection the engine does not give; recovery: after a storm the machine condition trend and repair are shown.

## Emotional experience and pacing

- **Before:** quiet competence and a sense of responsibility for the farmstead.
- **During:** steady management, sharpening when a storm forecast appears.
- **After:** relief after a protected storm; resolve after damage.
- **Peak and ending:** the storm receipt is the peak; the restored condition bar and resale value are the ending.

## Juice and feedback moments

- **Housing confirm** (level 2): the barn capacity bar fills by head and the herd chip appears; reduced motion: instant fill; sound: barn door, opt-in.
- **Storm alert** (level 2): a dark cloud crosses the farmstead card and the damage % lands on both structures; reduced motion: static receipt; sound: wind, opt-in.
- **Repair complete** (level 2): the condition bar rises to the new value and the storm chip clears only at 100%; reduced motion: final bar; sound: hammer, opt-in.
- **Sale** (level 1): the resale value and fees show before confirm; reduced motion: same; sound: none.

## Open questions

- Does a student feel the 20-head housing loss without actually losing animals in the first failure?
- Is the 40% storm cap better taught by one big storm or several small ones?
- Which structure should the tutorial start with, barn or shed, for a student with neither?

## Acceptance criteria

- [ ] A student can build, house, lay up, repair and sell without JSON.
- [ ] Barn and shed are distinct assets with distinct roles.
- [ ] The 20-head failure loss is visible and consequential.
- [ ] Storm damage respects the 40% cap and flood exposure the 15% level.
- [ ] Covered machinery weathers better than uncovered.
- [ ] Partial repair is honest; storm damage clears only at full condition.
- [ ] Resale prices actual condition and removes the asset.
- [ ] The AI cockpit can replay a storm/repair year.
- [ ] No raw structure or machine id appears; herds, machines and structures are picked with names and current state.
- [ ] Head count is bounded by capacity and the exact overflow is shown before confirming.
- [ ] The repair dialog prices partial and full separately and says on each whether storm damage clears.
- [ ] The repair and sale dialogs end in a receipt with condition before/after, cost and NAV change.
- [ ] A test asserts a barn at capacity refuses one more head and the message names the exact count.

## Core dependencies (out of scope)

- Storm/flood damage math and structure failure rules live in the engine.
- The storm path may currently spare laid-up machines without rechecking shed condition; the UI must not promise protection the engine does not give.
- Insurance and capacity-loss interactions with livestock systems are engine-side.
