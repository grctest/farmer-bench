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

## Acceptance criteria

- [ ] A student can build, house, lay up, repair and sell without JSON.
- [ ] Barn and shed are distinct assets with distinct roles.
- [ ] The 20-head failure loss is visible and consequential.
- [ ] Storm damage respects the 40% cap and flood exposure the 15% level.
- [ ] Covered machinery weathers better than uncovered.
- [ ] Partial repair is honest; storm damage clears only at full condition.
- [ ] Resale prices actual condition and removes the asset.
- [ ] The AI cockpit can replay a storm/repair year.

## Core dependencies (out of scope)

- Storm/flood damage math and structure failure rules live in the engine.
- The storm path may currently spare laid-up machines without rechecking shed condition; the UI must not promise protection the engine does not give.
- Insurance and capacity-loss interactions with livestock systems are engine-side.
