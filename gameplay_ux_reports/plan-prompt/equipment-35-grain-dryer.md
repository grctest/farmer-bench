# Grain dryer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-35-grain-dryer.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - there is no dryer card, batch planner, temperature control or batch state in the dashboard; only a generic drying-estimate tool and automation forms are reachable.

## What the prompt asks for

- Tangible batch planning: wet bushels, points to remove, hours, fuel, cost.
- Provisional versus calibrated fuel rate, and why the difference matters.
- Heat-damage and safe-moisture targets visible before a batch starts.
- Home drying compared with the commercial drying fee.
- Wet holding clocks and mycotoxin risk kept in view.
- Dryer lifecycle: acquire, run, wear, repair, automate, dispose.
- A dryer card (capacity, fuel rate, calibrated/provisional badge, condition, controller, current batch).
- A batch planner calculator, a temperature slider with a damage threshold, a destination picker, a running batch card with stop, and a comparison panel.
- An AI-cockpit trace of the batch plan, fuel, temperature, damage and destination.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dryer card with capacity, fuel rate, calibration badge | no | no | no | No dryer entity card anywhere; `holdings-card.tsx` has no dryers, and automation assets are not rendered |
| Batch planner (points, hours, fuel, cost) | partial | partial | no | `manage_storage` can estimate grain drying; it is a raw form with no calculator layout |
| Temperature control with damage threshold | no | partial | no | Temperature is a schema field; no safe zone, marked threshold or hint |
| Start / stop a batch with honest partial state | no | partial | no | No batch runner UI; automation is bought and configured through `buy_automation` / `set_automation` |
| Compare with commercial drying fee | no | partial | no | No comparison panel; an elevator drying fee may exist in market tools but is not surfaced |
| Wet holding and mycotoxin risk | no | partial | no | Only via inbox prose after a Night tick |
| Repair / dispose | partial | partial | no | `repair_machine` / `sell_machine` specialist forms; no dryer dossier |

## Gaps

- The dryer is invisible as an asset: no card, no condition, no controller status, no current batch.
- There is no batch lifecycle in the UI (plan → confirm → run → stop) and no place to show partial state after a stop.
- Provisional versus calibrated fuel rate is a core honesty requirement; the dashboard has no label for either.
- Heat-damage risk has no visual or numeric representation before the batch.
- Commercial comparison requires a fee projection that is not in `TurnContext`.

## Proposed UX

- **Dryer card** in Holdings: name, capacity (500 bu/h provisional), fuel rate with a "provisional / calibrated" badge, calibrated band (0.018-0.022), condition, controller status and the current batch summary.
- **Batch planner dialog.**
  - Inputs: lot picker, wet bushels, current moisture, target moisture, temperature slider.
  - Live readout: points removed, estimated hours, estimated fuel, estimated cost, and a heat-damage risk meter tied to temperature.
  - The temperature slider marks the safe zone and the "damage begins" threshold with a hint explaining the trade-off.
  - Destination picker with bin capacity and a block reason.
  - "Compare with commercial" toggle showing home cost versus the elevator fee with assumptions shown.
- **Batch card.** Moisture gauge, fuel remaining, hours left, temperature, damage so far, Stop. After stopping: "Batch stopped: 1,120 bu at 15.8% - not yet safe to store" with Resume.
- **Journal.** Batch summary and the fuel ledger line, with a link to the comparison.
- **Dryer dossier** for repair, controller automation and sale.

## Data and server needs

- Project dryer assets, condition, controller status and current batch into `TurnContext`; today `observation.ts` projects only machines (id, name, condition) and no automation assets.
- Add a `batch` view to `protocol.ts` (lot, wet bushels, start/target moisture, temperature, hours run/left, fuel used/remaining, damage, state).
- Expose the calibrated band and whether the current rate is provisional from the engine; never recompute it in the frontend.
- Surface the commercial drying fee from the elevator/market projection.
- Add numeric `details` to `TurnResultView` for final moisture, grade, fuel and cost.
- If the automation schema cannot target a specific dryer, say so in the UI rather than pretending.

## Accessibility

- Keyboard: planner fields, temperature slider, start/stop.
- Moisture and temperature have text values alongside gauges; units bu, %, °C, h, gal/L, $.
- Damage risk uses text plus colour; reduced motion on gauges.
- Screen-reader labels on the batch progress and a live region for the damage warning.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can plan, run and store a batch without JSON.
- [ ] Provisional versus calibrated fuel rates are clearly distinguished.
- [ ] The planner shows hours, fuel and cost before starting.
- [ ] Heat-damage risk is visible before and after a batch.
- [ ] Commercial drying is a real comparison.

## Core dependencies (out of scope)

- Drying math, equilibrium moisture and heat-damage thresholds live in the engine; the UI must show the threshold the engine actually applies.
- Dryer wear and breakdown may not run on the Night tick; the UI can only display faults the engine produces.
- The automation purchase schema may not carry dryer-specific targeting; that is a core schema dependency.
- Dry-matter conservation and shrink rules are engine-side.
