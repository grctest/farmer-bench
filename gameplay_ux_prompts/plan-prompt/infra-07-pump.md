# Pump - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-07-pump.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

On a hot week the pump is the heartbeat of the farm: it moves water to the crops and fills the stock tank. You want to hear it running, see the pressure and the fields it serves, and know the moment it is in trouble - because a failed pump is not a broken machine, it is a thirsty field and thirsty animals.

## Goals

- Show pump condition, the 110-day inspection clock and the water services it provides.
- Connect the pump to irrigation feasibility and stock water, so the consequence is physical, not cosmetic.
- Warn early when a pump-dependent order cannot deliver, including after dispatch.
- Make repair a real work order and make the water come back visibly.
- Keep power interaction understandable: a pump with no power is a pump that does nothing.

## Where it appears

- **Guided Farm:** `Buildings & works`, `Water` group. Pump rows show condition, due day and `Irrigation` / `Stock water` chips. A blocked irrigation order shows a banner naming the pump. `Water` status appears on the field card and the herd card.
- **Manual:** `More tools` -> `Infrastructure` / `Water`; inspect, repair, construct; a water service panel with fields, herds and active orders.
- **AI cockpit:** a `Water systems` panel with pump condition, due day, service headroom, blocked orders and the model's calls.

## Core loop

1. The player schedules irrigation and sees `Order blocked - pump P-1 cannot deliver`.
2. They open the pump card and find low condition or a failed state.
3. They inspect, see the risk, and decide to repair before the peak water window.
4. The repair work order is previewed with crew, machine, days and cost, and the orders it will unblock.
5. After the job, `Water system normal` returns, the irrigation runs and the stock tank fills; the receipt shows the recovered service.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect pump | Asset card | Asset, crew | Reveals condition and risk |
| Repair pump | Card or banner | Work order, machine, crew | Restores water service |
| Construct improve | Asset card | Job type, crew | Adds condition |
| View water service | Asset card | None | Fields, herds, active and queued orders |
| Service pivot | Water card | Pivot, confirm | Improves uniformity at a price |
| Check stock water | Herd card | Herd | Reports freeze or failure exposure and a heater option |
| Schedule inspection | Asset card | Day, crew | Queues it |

- Refuel and heater quantities are bounded whole numbers with the unit named (`L`, `hours`), defaulted to a safe amount and clamped at cash on hand.
- Pump, field, herd, pivot and crew fields are pickers from the farm's own records; a herd option shows its freeze exposure so the choice is legible.

## Screens and panels

- **Pump card:** id, condition, due day, status, `Serves: Field 2, Field 3, Herd 1`, power state, last inspected.
- **Pressure gauge:** a simple meter with `normal`, `low` or `off` and a plain sentence.
- **Blocked-order banner:** order, field, pump, `Why blocked`, and `Repair pump` / `Cancel order` / `Queue`.
- **Water service panel:** each field and herd with `served`, `derated` or `blocked`, plus active orders.
- **Stock-water card:** trough level, freeze exposure, heater option and cost.
- **Repair sheet:** cost, days, condition after, orders resumed.
- **Receipts:** inspection, failure, night blocked-order notice, repair, NAV.
- **Empty state:** "No pump yet. Pumps move water for crops and animals."

## Feedback and consequences

- **Before repair:** service restored, orders unblocked, cost and days.
- **On failure:** notice, banner, and a blocked order that is paused rather than silently skipped.
- **At night:** an active irrigation order on a failed pump emits a clear blocked notice once, not a silent no-water day.
- **On repair:** water returns, orders resume, stock water recovers, cost once.
- **Power outage:** the pump card shows `No power - pump idle` and links to the generator or grid status.
- **Warnings:** drought window, low condition, overdue, power outage, stock tank low.
- **In-dialog receipt:** repair keeps pressure before → after, orders resumed and stock-water level on screen; the blocked-order notice stays in the Inbox until dismissed.
- **Deal visible before commitment:** the repair sheet shows cost, days, condition after and the orders it will unblock above the confirm; refuel shows litres, cost and cash after.

## Progression and unlocks

- Unlocks with the first irrigation or livestock water tutorial.
- Later: multiple pumps, variable irrigation, frost protection, and a `Water readiness` objective.
- Mastery badge: "No irrigation day lost to a pump failure" and "Kept stock water through a heat wave".

## Failure and recovery

- `Pump failed - irrigation paused.` Offers repair, another pump or cancel.
- `No power.` Links to generator or grid status.
- `Insufficient cash.` Gap and alternatives.
- `Overdue inspection.` Risk explanation.
- `Pledged asset.` Lien and release path.
- `Order already blocked today.` One notice per field per day; no spam.
- A rejected action changes no water, cash or order.

## Workers and automation

- Crew and machine appear in the work order; an `irrigation tech` can service pivots.
- Automation can stop irrigation on a failed pump and alert; repair needs confirmation.
- The AI cockpit shows the model's pump decision and the water outcome.

## Accessibility and comfort

- Pressure is a word and a number, not only a colour.
- Blocked orders are announced and keyboard reachable.
- Water service lists are text alternatives to chips.
- Amounts, depths and volumes carry units.
- Reduced motion keeps the gauge update instant.
- At 360 px the pump card and the water service panel stack without horizontal scroll; `Repair`, `Refuel` and `Shed load` keep 44 px targets.
- Axe is clean (no serious/critical) on the pump card and the blocked-order banner; the gauge's value and word are in its accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation delivers water to a field and that animals drink from a stock tank.
- **Likely misconception:** a pump that runs delivers water everywhere. The pump card must show the service list and the pressure state (`normal`, `low`, `off`) so a derated or blocked field is visible.
- **First success:** repair pump P-1 and see the blocked irrigation order resume and `Water system normal` return.
- **Teaching order:** read the pressure gauge, what a pump serves, blocked orders, power dependency, stock water and freeze exposure.
- **Safe practice:** a low-condition pump that warns before it fails, so the first repair is done under no time pressure.

## Usability risks

- **Scheduling irrigation without noticing the pump is failed or unpowered** - prevention: the order preview checks the pump and the power state; recovery: the blocked-order banner offers `Repair pump`, `Cancel order` and `Queue`.
- **Assuming a dispatched order delivered water** - prevention: a post-dispatch blocked notice, emitted once; recovery: the notice links to the pump and pauses the order instead of skipping the day.
- **Panicking at the pressure gauge** - prevention: `low` and `off` carry a plain sentence, not just a colour; recovery: the card links to repair, or to the generator when power is out.
- **A missing pressure reading read as `off`** - prevention: `unknown` is a fourth state with `Not published`, distinct from `off`; recovery: the card links to the generator or grid status to disambiguate.
- **Confirming a repair with no machine assigned** - prevention: `Confirm` is disabled with `No machine assigned` on its face; recovery: `Queue the work order` stays available.

## Emotional experience and pacing

- **Before:** a hot week and a field or herd that needs water - a low hum of urgency.
- **During:** diagnostic focus on the pump card, the pressure and the service list.
- **After:** relief as the tank fills and the irrigation runs again.
- **Peak and ending:** water returning after the repair is the peak; the recovered-service receipt is the ending, showing exactly what came back.

## Juice and feedback moments

- **Pressure gauge recovers** (level 2): the meter eases from `low` to `normal` and the field card chip clears; reduced motion: instant value with the word; sound: a soft pump hum, opt-in.
- **Blocked order banner** (level 1): a compact strip naming the field, the pump and the reason; reduced motion: same; sound: none.
- **Stock tank refills** (level 2): the trough level rises and the freeze-exposure chip fades; reduced motion: final level shown; sound: none.

## Open questions

- Should a failed pump block new irrigation orders, or let them queue with a clear pause?
- Is stock water more urgent than irrigation to a student, and should the herd card rank it first?
- What pressure vocabulary (`low`, `derated`, `off`) is clearest without teaching hydraulics?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a pump failure stops.
- [ ] A blocked irrigation order names the pump and offers a fix.
- [ ] Repair restores irrigation and stock water visibly.
- [ ] A post-dispatch failure is reported rather than silently delivering no water.
- [ ] The 110-day inspection clock and condition are visible.
- [ ] A rejected action changes nothing.
- [ ] The repair sheet shows cost, days, condition after and the orders it will unblock before confirm.
- [ ] The blocked-order banner names the pump and the field and offers `Repair pump`, `Cancel order` and `Queue`.
- [ ] Pressure is a word and a number, with `unknown` distinct from `off`; a missing value is never shown as `off`.
- [ ] A post-dispatch blocked notice is emitted once and pauses the order instead of skipping the day.
- [ ] A test names the behaviour: a failed pump pauses an active irrigation order and the repair resumes it.

## Core dependencies (out of scope)

- Pump-dependent order gating before and after dispatch is engine-owned.
- Water service effects on irrigation and stock water must be exposed as structured status.
- Power availability and its interaction with the pump come from the power seam.
- Storm damage and NAV pricing come from the engine.
- The 110-day clock and inspection risk are engine rules.
