# Ventilation controller - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-04-ventilation-controller.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the controller is purchasable and bindable through generic automation forms, but there is no barn-climate widget, frost-night card, rule state or nightly health-support log.

## What the prompt asks for

- Make barn climate visible on one card: temperature, humidity, heat index and the frost forecast.
- Show the controller's effect as herd-health support on frost nights, not a mystery buff.
- Teach power dependence: 4 kW, and a grid outage without backup means no climate control.
- Teach upkeep: condition wear, a 120,000¢ service and a 10% service-due alert.
- Bind the `frost_heater` rule explicitly and show when it is unbound.
- A Machinery card, a Barn climate widget, a frost-night alert and a herd health chip.
- A nightly log with ran/not-run, health effect and miss reason; a power card with 4 kW draw and backup reserve.
- Warnings: heat or frost incoming, no power, worn out, rule unbound, no barn assigned.
- 40-head minimum; crew panel 0.75 h saved / 0.25 h required; manual ventilation remains available and supplements the controller.
- AI cockpit view of rule binding and frost response.
- Keyboard path, text+icon temperature/status, tabular °C/humidity/kW, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy controller with preview | partial | partial | partial | `buy_automation` specialist tool; generic preview, no capital/upkeep/health-support explanation |
| Bind `frost_heater` to barn/herd | partial | partial | partial | `set_automation` accepts ruleType/herdId; no rule drawer or unbound state |
| Barn climate widget | no | partial | no | `PlayScreen` renders `WeatherCard` with 7-day temperature/humidity; no barn-level climate |
| Herd climate state (heat/frost) | no | no | no | `HerdObservation` carries `thi`, `windChillC`, `heatDanger`, `coldDanger`, but `view-model.ts` drops them |
| Controller card, 4 kW, condition | no | partial | no | `get_automation_status` only, as an inbox entry |
| Nightly log with health effect | no | no | no | No nightly log projection; the health effect is invisible |
| Service with cost confirm | partial | partial | partial | `service_automation` exists; fee not shown first |
| Power card and outage | partial | partial | partial | `get_power_status` and `report_grid_outage` exist; no power card |
| Manual ventilation fallback | partial | partial | partial | Whatever housing/livestock action exists; no linked manual control |
| Crew labour saved/remaining | partial | partial | no | `workforce-panel.tsx` has no automation hours |
| AI frost response | no | no | no | `AIScreen.tsx` raw log; transcript names only |

## Gaps

- `view-model.ts` discards `thi`, `windChillC`, `heatDanger`, `coldDanger` and `thermalThreshold` from the herd observation, so the UI cannot even show which animals are at risk.
- `TurnContext` has no automation or barn-climate block; `holdings-card.tsx` has no controller card.
- `action-catalog.ts` has no ventilation verbs; the tools are specialists with raw names in More tools.
- `weather-card.tsx` (Manual) is farm-level weather, not barn climate; `Hud` (Guided) shows only high/low/rain.
- `schema-form.tsx` shows `ruleType` without a rule explainer; `preview-results.tsx` shows no expected health support.
- `journal-panel.tsx` has no frost-night result or persistent "rule unbound" state.

## Proposed UX

- **Barn climate widget (Herd screen and HUD):** a compact card with barn °C, humidity, heat index, a "frost tonight" chip and ventilation status ("controller on / manual / off"). Values come from the herd observation plus the controller state.
- **Controller card:** condition bar with 10% marker, 4 kW chip, `frost_heater` rule chip, target barn/herd, last run and labour saved.
- **Rule drawer:** frost heater selected; a barn/herd picker; unbound state reads "No frost_heater rule - the controller will not run" with "Bind rule".
- **Nightly log:** "Ventilation controller ran - herd health supported (+0.5)" or "did not run: no power", each with a next action.
- **Power card:** 4 kW draw, grid status, backup reserve.
- **Flow:** heat/frost event -> buy -> bind -> frost night -> log + herd health meter -> service -> outage recovery.
- **Manual path:** a "Ventilation" control on the barn card stays available and is labelled "manual, costs labour".

## Data and server needs

- Add `automationAssets` (kind, condition, rule, target, last run) and a `power` block to `TurnContext`.
- Project herd thermal fields (`thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold`) into a typed climate view instead of dropping them.
- Add a nightly log / inbox entries with the health effect and miss reason.
- Return purchase/service details in `PreviewResult.details`.
- Expose the 40-head minimum and the +0.5 health effect as protocol/catalog fields rather than UI literals.

## Accessibility

- Keyboard path to the card and dialogs.
- Temperature and status use text + icon, not color alone.
- °C, humidity and kW use tabular figures with units.
- Reduced motion disables fan animation.
- Frost warnings are text, never a flash.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The rule-bound state is visible and an unbound controller does nothing.
- [ ] Power loss stops it and names the next action.
- [ ] Condition decay and the service alert are visible.
- [ ] The 40-head minimum and cap are enforced clearly.

## Core dependencies (out of scope)

- The +0.5 health effect, condition decay and power gating are engine rules.
- Barn temperature, humidity and frost come from the weather system.
- Herd health and welfare are livestock engine state.
- Power and generator behavior come from the power system.
