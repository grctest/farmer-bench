# Generator auto-transfer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-08-generator-auto-transfer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the transfer switch, outage reporting and power status tools exist, but the Power card, fuel reserve line, backup badges and outage drill have no UI.

## What the prompt asks for

- Make resilience visible: grid status, generator capacity, fuel reserve and which powered machines ride on backup.
- Teach the reserve: fuel burns each night the generator runs; two nights is the warning line.
- Make the outage a drill: report the outage, watch the transfer, refuel, recover.
- Distinguish the transfer switch from the plain generator infrastructure asset - the switch is what moves the load.
- Keep the effect honest: the switch is notice-only; the payoff is the other machines that keep running.
- A Power card in the HUD, a Transfer switch card in Holdings, a storm alert and a "running on backup" badge on dependent machines.
- A Power card with grid status lamp + text, generator capacity, fuel gauge with the two-night reserve line, estimated nights remaining and a list of machines on backup.
- A transfer-switch card with condition, rule chip, last transfer and a notice-only explainer.
- A storm drill panel with steps (report outage -> confirm transfer -> refuel -> restore).
- A distinction note between the generator infrastructure asset and the transfer switch.
- Refuel, report outage, service and sell actions.
- Warnings: grid down, reserve below two nights, switch worn out, no rule, duplicate purchase.
- Empty state with cost; 0.1 h/day still required; AI cockpit shows proactive refuel and correct outage reporting.
- Keyboard path, text+icon grid/reserve, tabular litres/kW/nights, screen-reader-usable drill steps, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy transfer switch with preview | partial | partial | partial | `buy_automation` specialist tool; generic preview, no generator kW/tank listing |
| Bind `security` rule | partial | partial | partial | `set_automation` accepts the rule; no rule drawer or bound state |
| Power card in HUD | no | no | no | `Hud` shows day/cash/weather only; no power card in either screen |
| Grid status, generator kW, fuel, reserve nights | no | partial | no | `machinery.power` (`gridUp`, `outageDaysRemaining`, `generatorFuelL`) is in the observation but no component renders it; `get_power_status` output only lands in inbox when called |
| Two-night reserve line and nights remaining | no | no | no | `get_power_status` returns `lowReserveNights`/`lowReserveAlert`; nothing displays a gauge or line |
| Machines on backup / stopped list | no | no | no | `context.machines` has condition/outOfService only; no power-dependency field or badge |
| Transfer switch card and condition | no | partial | no | `get_automation_status` returns asset condition; no card |
| Distinguish generator asset vs transfer switch | no | no | no | No explanatory UI |
| Storm drill and outage report | partial | partial | partial | `report_grid_outage` tool exists; no drill panel or guided steps |
| Refuel | partial | partial | partial | `refuel_generator` tool exists in the infrastructure catalog; no fuel control |
| Service/sell with preview | partial | partial | partial | `service_automation`/`sell_automation`; no asset list |
| AI outage response | no | no | no | `AIScreen.tsx` raw log; transcript names only |

## Gaps

- `Hud` and `PlayScreen` render no power card even though `observation.machinery.power` already carries grid state, outage days left and generator fuel.
- `holdings-card.tsx` has no Transfer switch card and no automation section.
- `context.machines` carries no power dependency or "on backup" state, so backup badges cannot be drawn.
- `action-catalog.ts` has no power/outage verbs; `report_grid_outage`/`refuel_generator` are specialists with raw tool names in More tools.
- `get_power_status` returns a rich payload (autoTransfer, switch condition, low reserve, export quote) but the UI renders it only as an inbox text entry.
- There is no storm drill, no step list and no distinction note.

## Proposed UX

- **Power card (HUD, both modes):** a status lamp with text ("Grid up" / "Grid down - 2 nights left"), generator capacity (20 kW), a fuel gauge with a marked two-night reserve line, "≈3.4 nights remaining" and a list of machines currently on backup. Buttons: Refuel, Report outage.
- **Transfer switch card (Holdings):** condition bar, `security` rule chip, last transfer, and the explainer "This switch moves power to your machines; it does not produce a product."
- **Distinction note:** a small card: "Generator infrastructure = the generator itself. Transfer switch = what connects it to the farm during an outage."
- **Storm drill panel:** a practice outage with a step list - Report outage -> Confirm transfer -> Refuel -> Restore - each step with a status and a screen-reader-friendly list.
- **Backup badges:** each machine card shows "On backup" or "Stopped - no power" with a manual fallback link.
- **Fuel gauge:** reserve line at two nights; below it the card turns to a warning with text and a Refuel action.
- **Empty state:** "No standby power. Storms can stop every powered machine; a transfer switch costs X¢."
- **Flow:** storm alert -> report outage -> transfer confirmed -> backup badges -> refuel before reserve < 2 nights -> grid returns -> fuel conserved.

## Data and server needs

- Project `observation.machinery.power` into a typed `power` block on `TurnContext` and add generator capacity, auto-transfer flag, switch condition and low-reserve alert (from `get_power_status`'s data shape).
- Add per-machine power dependency so backup/stopped states are authoritative, not guessed in the UI.
- Add automation assets to the context for the switch card.
- Emit outage, transfer, fuel-burn and low-reserve events as `InboxEntryView` entries.
- Return purchase/service/refuel previews (capacity, tank litres, cost) in `PreviewResult.details`.
- Keep the export quote and grid share in the power block so the UI never invents numbers.

## Accessibility

- Keyboard path to the Power card and dialogs.
- Grid state and reserve use text + icon, never color alone.
- Litres, kW and nights use tabular figures with units.
- The outage drill has a step list usable with a screen reader.
- Reduced motion disables the transfer animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The two-night reserve line is visible on the fuel gauge.
- [ ] Machines on backup are listed, and stopped machines are listed with manual fallbacks.
- [ ] The transfer switch is clearly distinguished from the generator infrastructure asset.
- [ ] The switch's notice-only nature is stated, with the real benefit attributed to powered machines.
- [ ] Resale updates cash and NAV once.

## Core dependencies (out of scope)

- Fuel burn, generator output, power gating and transfer behavior are engine rules.
- Grid outage events come from the environmental/storm system.
- Load calculations come from the automation asset loads.
- Fuel prices are catalog values.
