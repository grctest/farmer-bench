# Generator - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-08-generator.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The storm takes the grid down at night. You want the lights to flicker, the generator to catch, and the critical systems - cooler, milker, wells, barn fans - to keep running while you watch the fuel gauge. A generator is insurance you can see and hear, and the drama is in the reserve, not in a spreadsheet.

## Goals

- Make the generator a visible backup-power asset with condition, a 100-day inspection clock, capacity and fuel.
- Show what it powers and what stops when it fails: a prioritized critical-load list.
- Make fuel a real resource: burn during an outage, a low-reserve warning and a refuel action.
- Keep it distinct from the auto-transfer automation: the generator is the machine, the transfer switch is the automation that decides when it runs.
- Let the player repair and verify that automation resumes after the outage.

## Where it appears

- **Guided Farm:** `Buildings & works`, `Power` group. Generator rows show condition, fuel gauge, due day and `Standby` / `Running` / `Failed`. A grid-outage banner shows the loads on backup and the fuel reserve. The `Power` card links here.
- **Manual:** `More tools` -> `Infrastructure` / `Energy`; inspect, repair, refuel, test; a power panel with grid status, generator status and critical loads.
- **AI cockpit:** a `Power resilience` panel with outage timeline, fuel burn, loads served, automation paused and the model's calls.

## Core loop

1. A grid outage notice appears: `Power out - generator running - 34 L fuel - 2 nights at current load`.
2. The player opens the generator card and sees the load list and the fuel gauge.
3. They choose `Refuel` and preview the litres, cost and nights added, or `Shed load` to drop a non-critical system.
4. They confirm; the gauge rises and the outage banner updates.
5. When the grid returns, the transfer switches back and a receipt says which automation resumed. If the generator failed, the card explains the repair and the paused systems.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect generator | Asset card | Asset, crew | Reveals condition and risk |
| Repair generator | Card or banner | Work order, machine, crew | Restores standby power after the job |
| Refuel | Generator card | Litres, confirm | Adds fuel and shows nights gained |
| Test run | Generator card | Minutes, confirm | Runs a short test and reports result |
| View loads | Generator card | None | Critical-load list with priority and power draw |
| Shed load | Outage banner | Load | Reduces draw and extends reserve |
| Schedule inspection | Asset card | Day, crew | Queues it |
| Protect from flood | Storm warning | Asset id | Records protection |

- Refuel litres are bounded to the tank capacity, step 10 L, defaulting to a full tank; test-run minutes are bounded 1-30 with a default of 10.
- Load shedding is a multi-select from the critical-load list, never a typed name; the generator and the auto-transfer automation are separate pickers so a student cannot confuse them.

## Screens and panels

- **Generator card:** id, condition, due day, capacity, fuel gauge with litres and `nights at current load`, status, last inspected.
- **Load list:** milker, cooler, wells, barn fans, house, each with priority, draw and `on backup` state.
- **Outage banner:** grid status, backup status, fuel nights, paused automation, and `Refuel` / `Shed load` / `Repair`.
- **Refuel sheet:** litres, cost, nights added, cash after.
- **Test receipt:** start, load, fuel used, result and any fault found.
- **Repair sheet:** cost, days, condition after, systems restored.
- **Receipts:** outage start, outage end, fuel exhaustion, repair, NAV.
- **Empty state:** "No generator yet. A generator keeps critical systems running when the grid goes down. The auto-transfer switch is a separate automation."

## Feedback and consequences

- **Before refuel or test:** cost, fuel, nights and what it protects.
- **During an outage:** a persistent, compact banner with fuel and loads; updates once per day, not per tick.
- **Low reserve:** amber at the two-night line and red at one night, with a plain warning.
- **On exhaustion:** the generator stops, a list of stopped systems appears, and the next actions are refuel, shed load or repair. Never a silent blackout.
- **On grid return:** `Grid restored - automation resumed`, with the list of systems that came back.
- **On failure:** condition and failed state, repair path, and the paused automation list.
- **Warnings:** storm coming, fuel low, overdue inspection, overload.
- **In-dialog receipt:** refuel and test run keep fuel before → after, cost and nights added on screen; the outage-end receipt lists which automation resumed.
- **Deal visible before commitment:** the refuel sheet shows litres, cost, cash after and nights added at the current load above the confirm; shed load shows the reserve gained before it is applied.

## Progression and unlocks

- Unlocks with the first powered automation or the `Storm readiness` objective.
- Tutorial 1: read the fuel gauge. Tutorial 2: survive an outage. Tutorial 3: refuel and shed load.
- Later: larger generators, automatic load shedding, a transfer-switch upgrade and a `Resilience score` objective.
- Mastery badge: "Survived a three-night outage" and "No automation lost to an empty tank".

## Failure and recovery

- `Fuel exhausted - backup stopped.` Lists stopped systems and offers `Refuel` / `Shed load`.
- `Generator failed - backup unavailable.` Offers repair, alternate power or safe shutdown.
- `Overload - generator tripped.` Offers shed load and restart.
- `Insufficient cash to refuel.` Gap and alternatives.
- `Pledged asset.` Lien and release path.
- A rejected action changes no fuel, power or cash.

## Workers and automation

- The `generator_auto_transfer` automation is a separate purchasable automation; the card cross-links it so a student understands which is which.
- An `electrician` role can repair and test; a `herd/facility` worker can prioritize loads.
- Automation can start the generator and shed load according to policy; the player can override with confirmation.
- The AI cockpit shows each automatic decision and the load it preserved or dropped.

## Accessibility and comfort

- Fuel is a number in litres, a gauge and a word (`full`, `low`, `empty`).
- Outage status is text and icon, not only colour.
- The load list is a table with priorities.
- Alarm sounds are optional and have a visual equivalent.
- Keyboard path to refuel and shed load; focus returns to the banner.
- Reduced motion removes flicker effects; the outage state stays clear.
- At 360 px the outage banner and the load list stack without horizontal scroll; `Refuel`, `Shed load` and `Repair` keep 44 px targets.
- Axe is clean (no serious/critical) on the outage banner and the refuel sheet; the fuel gauge exposes litres, the word and the drawn level as one labelled value.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has powered systems (milker, cooler, wells, barn fans) and that the grid can go down.
- **Likely misconception:** the generator and the auto-transfer switch are one thing. The card must keep the machine (fuel, capacity, repair) separate from the automation that starts it.
- **First success:** refuel during an outage and watch `nights at current load` rise on the outage banner.
- **Teaching order:** read the fuel gauge, what is on backup, shed load, refuel, grid return, then the transfer-switch automation.
- **Safe practice:** a short test run before the first real outage, with the load list and fuel used in the test receipt.

## Usability risks

- **Running out of fuel mid-outage with no plan** - prevention: amber at the two-night line and red at one, with the stopped-systems list ready; recovery: the exhaustion card offers `Refuel` and `Shed load` together.
- **Blaming the generator for a load it cannot carry** - prevention: the load list shows priority and draw against capacity; recovery: the overload card offers shed load and restart.
- **Expecting refuel to buy more than it does** - prevention: the refuel sheet shows litres, cost and nights added at the current load; recovery: load can be shed from the same banner and the estimate updates.
- **`Nights at current load` read as settled** - prevention: it is labelled an estimate from the current draw and updates once per day; recovery: the load list shows the draw it assumed.
- **A missing fuel figure read as empty** - prevention: `Not published` with an `unknown` gauge state; recovery: a test run measures what the gauge cannot.

## Emotional experience and pacing

- **Before:** storm dread and the satisfaction of being prepared.
- **During:** a controlled emergency - watch the gauge, choose what stays on, keep the cooler running.
- **After:** relief when the grid returns and the resume receipt lists what came back.
- **Peak and ending:** the generator catching at the start of the outage is the peak; the grid-return receipt is the ending, and it should feel like a checklist closing.

## Juice and feedback moments

- **Generator catches during an outage** (level 3): the lights steady and the outage banner flips to `Running` with fuel nights; reduced motion: instant banner state, no flicker; sound: a short engine catch, opt-in.
- **Refuel** (level 2): the gauge climbs and the nights estimate ticks up once; reduced motion: final gauge; sound: none.
- **Low reserve** (level 1): amber at two nights, red at one, with a plain sentence; reduced motion: same; sound: one optional chime.

## Open questions

- Which loads should the generator shed first by default, and can the player reorder that list?
- Does a student learn more from a test run or from a scripted first outage?
- How much fuel uncertainty (litres vs nights) can be shown before the gauge stops feeling readable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the difference between the generator and the auto-transfer automation.
- [ ] The fuel gauge and the night reserve are visible during an outage.
- [ ] A low reserve warns before exhaustion, and exhaustion lists the systems that stopped.
- [ ] Refuelling and load shedding visibly change the reserve estimate.
- [ ] Grid return shows which automation resumed.
- [ ] A rejected action changes nothing.
- [ ] Refuel litres are bounded to the tank, unit-labelled, and show cost, cash after and nights added before confirm.
- [ ] The load list shows priority and draw against capacity, and shedding is a picker, not a typed name.
- [ ] `Nights at current load` is labelled an estimate; a missing fuel value is `unknown`, never `empty`.
- [ ] The outage-end receipt lists which automation resumed.
- [ ] A test names the behaviour: shedding one load raises the nights estimate and the total draw falls.

## Core dependencies (out of scope)

- The bridge between the generator infrastructure asset and power availability is engine-owned.
- Registered capacity, fuel burn and low-reserve calculations are engine rules.
- Grid outage events and automation pausing must be exposed in state.
- The auto-transfer automation is a separate engine asset; the UI can explain but not merge them.
- Storm damage and NAV pricing come from the engine.
