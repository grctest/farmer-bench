# Generator - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-08-generator.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Generator assets, refuel, power status and outage alerts exist, but there is no fuel gauge, outage banner, critical-load list or load-shedding control in the dashboard.

## What the prompt asks for

- A `Power` group with generator rows showing condition, fuel gauge, due day and `Standby` / `Running` / `Failed`; a grid-outage banner with loads on backup and fuel reserve.
- A generator card: id, condition, due day, capacity, fuel gauge (litres and `nights at current load`), status, last inspected.
- A critical-load list (milker, cooler, wells, barn fans, house) with priority, draw and `on backup` state.
- An outage banner with grid status, backup status, fuel nights, paused automation and `Refuel` / `Shed load` / `Repair`.
- A refuel sheet (litres, cost, nights added, cash after), a test-run receipt and a repair sheet.
- Low-reserve warnings at two nights (amber) and one night (red); on exhaustion a list of stopped systems and next actions, never a silent blackout.
- A grid-return receipt listing which automation resumed.
- Clear distinction between the generator asset and the `generator_auto_transfer` automation.
- An AI cockpit power-resilience panel with outage timeline, fuel burn and loads served.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Generator row with fuel/status | no | partial | no | No Power group; `get_infrastructure_status` text; `get_power_status` tool |
| Outage banner with loads/fuel nights | partial | partial | no | `GRID_OUTAGE_REPORTED` / `POWER_UNAVAILABLE` alerts with `get_power_status`; journal shows text only |
| Critical-load list | no | no | no | Power seam observation has load kW; no per-load projection or UI |
| Refuel sheet with nights added | no | partial | no | `refuel_generator` generic form with explicit schema |
| Shed load | no | no | no | No tool or UI control |
| Test run | no | partial | no | Generic tool if present; no receipt |
| Grid-return receipt / resumed automation | no | no | no | No UI state for resumed automation |
| Distinct from auto-transfer | no | partial | no | Tools are separate but no cross-link or explanation card |
| Records > Infrastructure | no | partial | no | `RecordsDialog` asset id + kind + dueDay |
| AI power resilience panel | no | no | partial | `AIScreen` log; `RunDetail` transcript |

## Gaps

- `GameScreen` has no Power group or outage banner; `action-catalog.ts` has no power verbs.
- `TurnContext` does not project the power seam (`gridUp`, cause, outage days, fuel, load), so the outage is only an alert string.
- There is no critical-load list, no reserve estimate and no shed-load action.
- Fuel level, nights remaining and low-reserve bands are never shown.
- The generator and the auto-transfer automation are not cross-linked in the UI.

## Proposed UX

- **Power group**: generator row with condition, fuel bar, due day, status pill.
- **Outage banner** (pinned): `Power out - generator running - 34 L - 2 nights at current load`, loads served count, `Refuel`, `Shed load`, `Repair`. Updates once per day, not per tick.
- **Generator card**: condition, capacity, fuel gauge with litres and nights, status, load list table (load, priority, kW, on backup), last inspected.
- **Refuel sheet**: litres, cost, nights added, cash after, confirm.
- **Shed-load sheet**: load picker with priority and kW, new reserve estimate, confirm.
- **Grid-return receipt**: `Grid restored - automation resumed` with the list.
- **Exhaustion state**: red card listing stopped systems and the three next actions.
- **Primary flow**: (1) outage alert; (2) read the banner; (3) refuel or shed load with a preview; (4) confirm; (5) reserve updates; (6) grid returns and the receipt lists resumed automation.

## Data and server needs

- Add a `power` projection: grid status/cause, outage days remaining, generator fuel litres, capacity kW, reserve nights, per-load list with priority/draw/state, paused automation ids, and `enablingTool`.
- Expose fuel burn and reserve estimates from the engine rather than computing them in the browser.
- Expose load-shedding as an engine action or mark it unavailable; the UI must not fake it.
- Include the generator asset condition/due in the projection.
- Redaction: keep fuel, loads and outage dates; hide seeded outage draw internals.

## Accessibility

- Fuel is a number in litres, a gauge and a word (`full`, `low`, `empty`).
- Outage status is text and icon, not only colour.
- The load list is a table with priorities.
- Alarm sounds are optional with a visual equivalent.
- Keyboard path to refuel and shed load; focus returns to the banner.
- `prefers-reduced-motion` removes flicker effects; the outage state stays clear.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the difference between the generator and the auto-transfer automation.
- [ ] The fuel gauge and night reserve are visible during an outage.
- [ ] A low reserve warns before exhaustion, and exhaustion lists the systems that stopped.
- [ ] Refuelling and load shedding visibly change the reserve estimate.
- [ ] Grid return shows which automation resumed.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- The bridge between the generator infrastructure asset and power availability is engine-owned.
- Registered capacity, fuel burn and low-reserve calculations are engine rules.
- Grid outage events and automation pausing must be exposed in state.
- The auto-transfer automation is a separate engine asset; the UI can explain but not merge them.
- Storm damage and NAV pricing come from the engine.
