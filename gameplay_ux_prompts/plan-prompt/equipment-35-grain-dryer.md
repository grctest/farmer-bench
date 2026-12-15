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

- **Control specificity:** Plan batch pairs a lot picker (each showing wet bushels and moisture) with a target-moisture stepper bounded to the crop's safe band and a temperature slider that marks "damage begins"; the destination is a bin picker with free capacity and a moisture check.
- **Bounds, units, defaults:** target moisture defaults to the safe-storage value, wet bushels default to the lot's full weight, and points removed, hours, fuel and cost update live with units (bu, %, h, gal/L, $).
- **Picker over id:** lot, destination bin and dryer controller are chosen by name with their state; no lot or bin id is typed.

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
- **In-dialog receipt:** after a batch settles the dialog keeps a receipt - lot, bushels, moisture before/after, fuel used, grade, damage, cost and the commercial comparison - with "Dry another lot" and "Store".
- **The deal is visible before commitment:** the planner shows hours, fuel, cost and the heat-damage risk at the chosen temperature, with the commercial fee side by side, before Start enables.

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
- At 360 px the planner fields, temperature slider and comparison bars stack with no horizontal overflow; the moisture gauge keeps a text value.
- Accessible names match visible content ("Moisture 18.2%, target 13%", "Fuel 144 gal") and axe reports no serious or critical violations with the planner open; slider thumbs and start/stop are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows wet grain spoils and that drying removes moisture points per bushel.
- **Likely misconception:** a bigger temperature dries faster for free. Heat above the damage threshold cracks grain; the planner must show the risk meter beside the temperature slider.
- **First success:** plan one 1,200 bu batch from 6 points, compare the home cost with the commercial fee, run it, and store it safely.
- **Teaching order:** wet bushels and points, fuel and cost estimate, temperature and damage, destination and storage, the commercial comparison.
- **Safe practice:** a small starter batch with a forgiving target moisture lets the first run finish even at a clumsy temperature.

## Usability risks

- **Treating the provisional fuel rate as exact** - prevention: the "provisional" badge sits beside 0.02 gal/bu/point and the calibrated 0.018-0.022 band; recovery: the batch report shows the actual fuel and the out-of-band label.
- **Setting the temperature above damage onset** - prevention: the slider marks "damage begins" and the cost preview adds a heat-damage warning; recovery: lower and restart, and the lot card keeps the damage so far.
- **Storing into a full or unsuitable bin** - prevention: the destination picker checks capacity and moisture and gives a "bin entry blocked" reason; recovery: pick another bin or sell, with the batch paused rather than lost.
- **Reading a wet lot as dry because the batch was stopped** - prevention: a stopped batch shows an honest partial state; recovery: the moisture gauge and the "not claimed dry" note stay on the lot.
- **A disabled Start with no reason** - prevention: each unmet precondition (no fuel, full destination, no operator) is named above the button with a shortcut; recovery: the shortcut fixes it without losing the planned batch.
- **The home-vs-commercial bars read as profit** - prevention: both sides list their assumptions and the comparison is cost-only, not revenue; recovery: the batch report shows actual cost beside the estimate.

## Emotional experience and pacing

- **Before:** urgency from the wet holding clock, plus curiosity about the cost comparison.
- **During:** watchfulness as moisture falls and fuel burns, with a jolt at an overheat warning.
- **After:** relief at a safe lot; a clear ledger line whether it beat the elevator or not.
- **Peak and ending:** the moisture gauge crossing into the safe band is the peak; the cost-versus-commercial line is the ending.

## Juice and feedback moments

- **Batch start** (level 2): the flame and fan indicators light and the moisture gauge begins to fall; reduced motion: gauge steps in discrete values; sound: burner hum, opt-in.
- **Heat-damage warning** (level 1): the risk meter turns text-amber with a one-line reason; reduced motion: same; sound: none.
- **Batch complete** (level 3): moisture settles to the final number and the fuel ledger line slides in; reduced motion: final values with a highlight; sound: cooling fan winding down, opt-in.
- **Commercial comparison** (level 1): two bars - home cost and elevator fee - with the assumptions listed; reduced motion: same; sound: none.

## Open questions

- Which number should a student trust first: the hourly capacity or the fuel per point, and how is the other explained?
- Is the heat-damage threshold legible enough as a slider marker, or does it need a named "why" card?
- Does comparing with the commercial fee change the decision, or is wet holding the only pressure a student feels?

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
- [ ] No raw lot, dryer or bin id appears; the lot and destination are picked with human labels and current state.
- [ ] Target moisture is bounded to the safe band and defaults to it; wet bushels default from the lot and points, hours, fuel and cost are derived with units.
- [ ] The heat-damage risk at the chosen temperature is shown in words beside the slider before Start.
- [ ] The batch ends in an in-dialog receipt with moisture before/after, fuel, grade, damage and the commercial comparison.
- [ ] A test asserts a stopped batch never marks the lot as dry.

## Core dependencies (out of scope)

- Drying math, equilibrium moisture and heat-damage thresholds live in the engine. The advertised 60 °C ceiling and the actual damage onset may differ; the UI must show the threshold the engine actually applies.
- Dryer wear and breakdown currently may not run on the Night tick; the UI can only display faults the engine produces.
- The automation purchase schema may not carry dryer-specific targeting; that is a core schema dependency.
- Dry-matter conservation and shrink rules are engine-side.
