# Grain dryer - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-35-grain-dryer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the one who turns a wet, fragile harvest into grain that will keep. The dryer is your workshop: plan the batch, watch the moisture fall, keep the heat gentle, and decide whether drying it yourself beats paying the elevator. Done right, it smells like a warm autumn evening; done wrong, it smells like burnt grain.

## Goals

- Make batch planning tangible: wet bushels, points to remove, hours, fuel, cost.
- Teach the provisional versus calibrated fuel rate and why the difference matters.
- Make heat damage and safe-moisture targets visible before a batch starts.
- Let the player compare home drying with the commercial drying fee.
- Keep wet holding clocks and mycotoxin risk in view.
- Support the dryer's life: acquire, run, wear, repair, automate, dispose.

## Where it appears

- **Guided Farm:** Dryer card in Holdings; Plan-queue chore "Dry grain"; harvest unload prompt "Too wet - dry?"; Inbox batch report; journal; suggestion "Holding clock is running - start a batch".
- **Manual:** Drying tools (plan batch, start, stop), dryer detail, automation purchase, repair, sale.
- **AI cockpit:** Trace shows the batch plan, fuel, temperature, damage and destination.

## Core loop

1. **Notice** a wet lot and its holding clock.
2. **Choose** home drying, commercial drying, or store wet and risk it.
3. **Plan** the batch: points to remove, hours, fuel, cost.
4. **Confirm** the temperature and destination.
5. **Run** and watch moisture, fuel, temperature and damage.
6. **Move** dried grain to a bin or sale.
7. **Review** the cost versus the commercial alternative.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plan batch | Dryer card → Plan | Lot, target moisture, temperature | Preview: hours, fuel, cost, damage risk |
| Start batch | Preview → Start | Confirmation | Batch runs; wet clock pauses; fuel drawn |
| Stop batch | Batch card → Stop | - | Honest partial state; no double posting |
| Compare commercial | Preview → Compare | Bushels, points | Commercial fee vs home cost |
| Buy/attach controller | Automation shop | Asset kind, linked dryer | Automation asset (if supported) |
| Repair | Dryer detail → Repair | Quote | Restored condition; fault cleared |
| Lay up / sell | Dryer detail | Shed / sale type | Stored or disposed |

## Screens and panels

- **Dryer card:** capacity (500 bu/h provisional), fuel rate (0.02 gal/bu/point provisional), calibrated band 0.018-0.022 with a "calibrated / provisional" badge, condition, controller status, current batch.
- **Batch planner:** a small calculator - wet bushels, current moisture, target moisture, points removed, estimated hours, estimated fuel, estimated cost, and a heat-damage risk meter tied to the temperature setting.
- **Temperature control:** a slider with the safe zone, a marked "damage begins" threshold, and a hint explaining the trade-off.
- **Destination picker:** bin capacity, moisture check, and a "bin entry blocked" reason if unsafe.
- **Batch card:** moisture gauge, fuel remaining, hours left, temperature, damage so far, and a stop button.
- **Comparison panel:** home cost vs commercial fee, with the assumptions shown.
- **Journal:** batch summary and the fuel ledger line.

## Feedback and consequences

- **Before:** "This batch removes 6 points from 1,200 bu - about 2.4 h, 144 gal, $X" plus "At 65 °C you risk heat damage."
- **During:** a live moisture gauge, fuel draw, and a temperature warning if the setting crosses the damage threshold.
- **After:** final moisture, grade, fuel cost, and whether the lot reached safe storage.
- **Wet holding:** "Held 3 days - spoilage risk rising" with the dryer shortcut.
- **Mycotoxin:** "Risk 52 - this lot may grade sample even after drying."
- **Out of fuel:** "Batch paused - no fuel. Refuel to continue." No grain is claimed dry.
- **Overheat:** "Temperature too high - heat damage applied to this lot."
- **Calibration:** an out-of-band rate is labelled clearly, and the UI never silently improves the economics.

## Progression and unlocks

- Appears after the first wet harvest or when a dryer is acquired.
- Tutorial chain: plan one batch → compare with commercial → run → store → read the fuel line.
- Later objectives: dry a full harvest without heat damage, beat the commercial fee, automate one batch, repair a mid-season fault, and complete a second season.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No fuel | "Batch paused - refuel." | Refuel |
| Overheat | "Heat damage applied - lower the temperature." | Cool and restart |
| Out-of-band calibration | "Fuel rate outside the calibrated band." | Recalibrate or accept the label |
| Full destination bin | "No room for dried grain." | Move or sell |
| Broken burner | "Dryer fault - repair required." | Repair |
| Duplicate batch claim | "This batch is already complete." | Refresh |
| Already-dry lot | "This lot is already at safe moisture." | Store it |

## Workers and automation

- Operator hours bind a batch; the crew panel shows them.
- The grain dryer controller can automate a supported batch; the player buys it as a separate asset and can see its status and last action.
- Batch: dry lot A, move to bin, dry lot B.
- If the automation schema cannot target a specific dryer, the UI says so honestly instead of pretending.

## Accessibility and comfort

- Keyboard: planner fields, temperature slider, start/stop.
- Moisture and temperature have text values alongside gauges.
- Units: bu, %, °C, h, gal/L, $.
- Damage risk uses text + colour.
- Reduced motion on gauges.
- Screen-reader labels for the batch progress.

## Acceptance criteria

- [ ] A student can plan, run and store a batch without JSON.
- [ ] Provisional versus calibrated fuel rates are clearly distinguished.
- [ ] The planner shows hours, fuel and cost before starting.
- [ ] Heat-damage risk is visible before and after a batch.
- [ ] Commercial drying is a real comparison.
- [ ] Wet holding and mycotoxin risk are visible.
- [ ] Out-of-fuel and overheat states are recoverable and honest.
- [ ] The fuel ledger line matches the batch report.
- [ ] Repair and disposal are reachable and settle once.
- [ ] The AI cockpit can replay the batch decision and its cost.

## Core dependencies (out of scope)

- Drying math, equilibrium moisture and heat-damage thresholds live in the engine. The advertised 60 °C ceiling and the actual damage onset may differ; the UI must show the threshold the engine actually applies.
- Dryer wear and breakdown currently may not run on the Night tick; the UI can only display faults the engine produces.
- The automation purchase schema may not carry dryer-specific targeting; that is a core schema dependency.
- Dry-matter conservation and shrink rules are engine-side.
