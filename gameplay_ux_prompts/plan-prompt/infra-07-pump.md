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

## Core dependencies (out of scope)

- Pump-dependent order gating before and after dispatch is engine-owned.
- Water service effects on irrigation and stock water must be exposed as structured status.
- Power availability and its interaction with the pump come from the power seam.
- Storm damage and NAV pricing come from the engine.
- The 110-day clock and inspection risk are engine rules.
