# Infrastructure and automation - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/14-infrastructure-and-automation.md`. Focus: the Guided Farm experience of durable infrastructure, automation controls, sensors and energy sites - the quiet systems that keep water moving, fields reachable, animals in, the milking running and the advice honest.

## Player fantasy

You are the systems steward of the farm: ditches and culverts that drain, lanes and entrances that open, fences that hold, wells and pumps that supply, a generator that waits, a robotic milker that runs at night, sensors that tell you the truth. You want to feel the invisible network working for you - and to feel what happens when one node fails and the failure travels: water into a field, livestock out of a fence, an outage into the milking parlour, a drifting sensor into a wrong decision.

## Goals

- **See the baseline**: infrastructure asset ids and kinds - `ditch`, `culvert`, `lane`, `field_entrance`, `fence`, `gate`, `well`, `pump`, `generator` - with condition, due day and failure stamps; automation assets with install state and power load; sensor noise and outage state; energy sites; compliance standing.
- **Name the limit**: due-day cycles per kind, `AUTOMATION_POWER_KW` per control, generator backup capacity, sensor noise multipliers, maximum outage days.
- **Feel the first effect**: blocked drainage, a field that becomes uninteractable, a fence gap, a pump down, a generator that will not transfer, a drifted soil-moisture reading.
- **Watch it compound**: condition decay, overdue debt, flood loss, escape and predation risk, trafficability loss, cascading outage cost, drift error and energy shortfall.
- **See the spread**: a blocked culvert floods fields and structures, a pump failure stops irrigation and milking, an overloaded backup sheds automation, drift corrupts irrigation and advice.
- **Find it after the year boundary**: condition, failed and overdue stamps, blockage, escape liability, drift, outage debt.
- **Act on the first warning**: due notice, failed asset, drainage alert, predation alert, automation condition alert, low generator reserve - cause, ids, deadline, action.
- **Recover at a real cost**: inspect, repair, clear the outlet, service the generator, service a control, replace a sensor, build or retire an energy site - once and bounded.
- **Face the buyer**: failed assets and unsafe dependent output are discounted or refused; no caller label launders them.
- **Reconcile**: repairs, annual maintenance, energy settlement, liabilities and NAV once.

## Where it appears

- **Guided Farm:** the Infrastructure desk (asset list by kind with condition and due day), the drainage status card, the fence and predation card, the Automation panel (controls, power load, condition, service), the Sensors panel (installed sensors, last reading, noise band), the Power and energy panel, and the alert inbox.
- **Manual:** the infrastructure, automation and advanced-systems tool groups - asset picker, kind, sensor picker, automation picker.
- **AI cockpit:** the job view with the asset or automation call, condition and state deltas, and any refused action with its code.

## Core loop

1. **Notice** the desk: a due notice, a blocked ditch, a fence alert, a sensor reading outside its band, an automation past due.
2. **Choose** to inspect, repair, clear, service, replace, or adjust the power plan.
3. **Confirm** with cost, parts, downtime, expected condition gain and what dependent work resumes.
4. **See** the asset condition change, the field or livestock state update, the power panel settle, and the journal.
5. **Review**: is the failure gone, or did the repair merely restore the asset while the crop loss stands?

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect asset | Infrastructure desk | Asset | Reports condition, failure code, due day |
| Repair asset | Infrastructure desk | Asset, parts | Posts cost and restores bounded condition |
| Clear drainage | Drainage card | Ditch, culvert | Restores flow; lowers flood exposure |
| Repair fence / gate | Fence card | Asset | Restores enclosure; lowers predation risk |
| Service generator | Power panel | Generator | Restores usable state and reserve |
| Service automation | Automation panel | Control | Posts cost; clears condition alert |
| Buy or replace sensor | Sensors panel | Sensor kind, field | Posts cost; installs a fresh noise band |
| Recalibrate sensor | Sensors panel | Sensor | Posts cost; resets drift |
| Report outage | Power panel | Cause | Starts the outage and the load check |
| Build energy site | Energy panel | Kind, field | Posts cost and generation profile |
| Retire energy site | Energy panel | Site | Posts decommission liability |

- **Control specificity:** assets, sensor kinds, automation controls and energy sites are pickers (each asset shows kind, condition and due day; each control its job and power draw), and the kind filter is a select rather than a typed string.
- **Bounds, units and defaults:** sensor kind defaults to the field's existing sensor, the outage cause is a select of known causes, and the energy site kind is chosen from what the field can host; every figure shows %, kW, mm or days.

## Screens and panels

- **Infrastructure list:** grouped by kind, with condition bars, due days, failed flags and the field or asset they gate.
- **Drainage status:** ditch and culvert flow, blocked flag, retained water, and the fields and structures downstream.
- **Fence and predation card:** enclosure capacity, condition, predation-risk band, guardian or control installed.
- **Automation panel:** each control with the job it runs, power draw, condition against the service threshold, and what it does when power is short.
- **Sensors panel:** installed sensors, last reading with its noise band, drift since calibration, and the decisions that used it.
- **Power panel:** generation, load, automation load, backup capacity, outage banner and reserve.
- **Energy panel:** sites by kind, generation profile, contract status, decommission liability.
- **Empty state:** "No infrastructure registered yet. Add a ditch, lane or fence from the Infrastructure desk; each asset has a due-day service cycle."

## Feedback and consequences

- **Before commitment:** cost, parts, downtime, expected condition gain, and the dependent fields, livestock or automation that resume - estimates labelled.
- **After commitment:** settled condition, failure stamp cleared or kept, field or livestock state, power state, journal.
- **Warnings:** due notice, failed asset, blocked drainage, escape risk, automation overdue, generator reserve low, sensor drift, outage active.
- **Never hide:** a failure that was repaired but whose crop or livestock loss persists, an overdue asset that still blocks field work, or a sensor decision made on drifted data.
- **Deal before commitment:** the repair, clear and service dialogs show cost, parts, downtime, expected condition gain, what dependent work resumes, the round cost and cash before → after in one block before Confirm; an unknown figure says "not published", never 0.
- **In-dialog receipt:** the repair, clear, service and sensor dialogs keep a receipt - settled condition, failure stamp cleared or kept, field or livestock state, power state - with "Do another" until dismissed.

## Progression and unlocks

- **New player:** one ditch and one lane; inspect, see a due day, clear a blocked outlet.
- **Mid game:** fence and predation, a pump and generator, a first automation control with a power budget.
- **Later:** sensor networks and drift, multi-day outages, energy sites and decommission, year-boundary failure history.

## Failure and recovery

- "The culvert is blocked and a storm is coming. Two fields are at flood risk." -> Clear the outlet.
- "The lane failed inspection. Field work at F-003 is blocked until repaired." -> Repair.
- "The fence is at 20% and livestock are present. Escape risk is high." -> Repair or install predator control.
- "The pump is down. Irrigation, stock water and milking are affected." -> Repair or bring the generator online.
- "The generator auto-transfer failed. Automation is running on grid power only." -> Service the transfer.
- "This irrigation decision used a drifted sensor reading. The advice may be wrong." -> Recalibrate.
- "The grid is out and load exceeds backup. Non-critical automation has been shed." -> The power panel lists what stopped.
- Every refusal keeps the asset selected and names the next valid action.

## Workers and automation

- Automation runs at night as named jobs; the panel shows what ran, what failed and what was skipped for lack of power.
- Crew bindings show the inspector or repairer; an electrical or confined-space exposure card warns first.
- The plan queue can stage: inspect -> clear -> repair -> service generator -> test transfer.

## Accessibility and comfort

- Keyboard path: Infrastructure desk -> kind -> asset -> action -> confirm.
- Due, failed, blocked, drifted and shed are icon plus text with numbers.
- Condition in %, power in kW, sensor error in mm, days and $ with tabular figures.
- Reduced motion: the asset list updates in place; an outage banner does not pulse.
- Drainage, retention, drift, load shedding and decommission have plain-language tooltips.
- The infrastructure list and automation panel fit 360 px with no horizontal overflow; the asset rows, kind filter and Confirm are 44 px targets; axe reports no serious or critical violations in the repair dialog.
- Due, failed, blocked, drifted and shed states are icon plus words with numbers ("overdue 12 days", "drift 8 mm"), so a condition bar's fill is never the only signal.

## Player mental model and learnability

- **Prerequisites:** infrastructure needs upkeep; a failure can spread; automation depends on power; sensors can be wrong.
- **Likely misconception:** "if the asset is repaired, the problem is over." The desk must keep the downstream loss visible and separate from the asset condition, so repair does not read as full recovery.
- **First success:** clearing a blocked ditch before a storm and seeing the field flood risk fall.
- **Teaching order:** inspect and due day -> clear and repair -> spread to fields and livestock -> power and automation -> sensors and drift -> energy and decommission.
- **Safe practice:** practice mode; inspections are free; repairs are quoted; a load-shed plan can be rehearsed.

## Usability risks

- **A due notice is dismissed because nothing has failed yet** - prevention: the list shows overdue days and the consequence that would follow, not just a badge; recovery: inspect and repair.
- **A sensor is trusted because it reports a number** - prevention: each reading carries its noise band and drift age, and advice marks when it used a sensor; recovery: recalibrate.
- **An automation is believed covered during an outage** - prevention: the power panel compares load to backup before the outage; recovery: shed load in a stated order.
- **A repair is believed to restore the crop or livestock loss** - prevention: the journal shows asset recovery separately from output loss; recovery: the loss stays in the record for the year.
- **An asset row is disabled (failed, blocked, no parts) with no reason a player can act on** - prevention: the row states the reason in text ("failed - inspect" or "no parts - 2 days") beside the action; recovery: the asset stays selected so the next step is one click.
- **A sensor reading with no value is read as a real number** - prevention: a missing reading shows "not published - sensor down" with its last reading and age, never 0 mm; recovery: the decision cards that used it are marked and recalibration replaces it.

## Emotional experience and pacing

- **Before:** the calm of a maintained farm, with a faint awareness of many clocks.
- **During:** competent, methodical work - inspect, clear, repair, service.
- **After:** relief when a cascade is prevented; a sober check when it was not.
- **Peak and ending:** the peak is a storm survived because a ditch was cleared and a generator transferred; the ending is the year-boundary infrastructure record. Remove overwhelm: show one priority per day, not every clock at once.

## Juice and feedback moments

- **Drainage cleared** (level 2): the flow indicator opens and the flood-risk chips drop field by field; reduced motion: final chips; sound: a water rush, opt-in.
- **Generator transfers** (level 3): the power panel flips to backup and the automation chips relight in order; reduced motion: final chips; sound: a relay thunk and engine catch, opt-in.
- **Sensor recalibrated** (level 2): the noise band narrows and the drift age resets; reduced motion: final band; sound: a soft beep, opt-in.

## Open questions

- How many infrastructure assets can a student track before the desk becomes noise?
- Should automation be a power budget the player tunes, or a set of on/off switches?
- How honest should a sensor be about its own error - always, or only after drift is discovered?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Due-day and failure state per asset kind are visible with the field or livestock work they gate.
- [ ] Drainage blockage is shown with the downstream fields and structures.
- [ ] Fence failure reaches livestock escape and predation through the asset state.
- [ ] Power load versus backup capacity is shown before and during an outage.
- [ ] Sensor readings carry a noise band and drift age, and any decision made on them says so.
- [ ] Automation service and annual maintenance post once and clear only the condition alert.
- [ ] Repairs, maintenance, energy and liability entries reconcile once in the ledger.
- [ ] No raw asset kind, automation id or JSON appears on a player surface; each asset is named by kind in words with its id only in a disclosure.
- [ ] Sensor kind, outage cause and energy site kind come from bounded pickers with defaults; an unpublished value reads "not published", not 0.
- [ ] The repair dialog shows the deal (cost, condition gain, dependent work resumed, cash before → after) before Confirm and ends in a receipt with "Do another".
- [ ] The repair dialog is 360 px overflow-free and axe serious/critical clean, and due, failed and drifted states read without the condition bar.

## Core dependencies (out of scope)

- Condition decay, service factors, drainage effects, predation, power, automation effects, sensor drift and energy generation are engine models; the UI displays them.
- Due days, asset kinds, maintenance charges, decommission liability and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
