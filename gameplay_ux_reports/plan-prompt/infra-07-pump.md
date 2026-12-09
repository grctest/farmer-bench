# Pump - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-07-pump.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Pump assets, water-service factors, irrigation tools and power alerts exist, but there is no pump card, pressure gauge, blocked-irrigation banner or stock-water panel.

## What the prompt asks for

- A `Water` group with pump rows showing condition, due day and `Irrigation` / `Stock water` chips; a blocked irrigation order banner naming the pump.
- Water status on the field card and herd card.
- A pump card: id, condition, due day, status, `Serves: Field 2, Field 3, Herd 1`, power state, last inspected.
- A pressure gauge with `normal` / `low` / `off` and a plain sentence.
- A blocked-order banner with `Why blocked`, `Repair pump`, `Cancel order`, `Queue`.
- A water service panel: each field/herd `served`, `derated` or `blocked`, plus active orders.
- A stock-water card: trough level, freeze exposure, heater option and cost.
- A repair sheet with cost, days, condition after and orders resumed.
- A power-outage state `No power - pump idle` linking to generator/grid status.
- Receipts for inspection, failure, blocked notice, repair and NAV; one notice per field per day.
- An AI cockpit water-systems panel.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pump row with condition/due/service chips | no | partial | no | No Water group; `get_infrastructure_status` includes water-service fields for pump/well as text |
| Blocked irrigation banner | no | partial | no | `irrigate_field` is a guided chore; a failure returns generic error text, no banner |
| Pump card / pressure gauge | no | partial | no | Status tool returns service factor; no gauge |
| Water service panel | no | no | no | Per-field service factor not projected into `TurnContext` |
| Stock-water card | no | no | no | `manage_livestock` water action exists; no trough/freeze UI |
| Power state on pump | no | partial | no | `POWER_UNAVAILABLE` alert links to `get_power_status` in Manual; no pump link |
| Repair preview | no | partial | no | `repair_infrastructure_asset` generic form |
| Records > Infrastructure | no | partial | no | Asset id + kind + dueDay |
| AI water systems panel | no | no | partial | `AIScreen` log; `RunDetail` transcript |

## Gaps

- `GameScreen` has no Water group, pressure gauge or blocked-order banner; `action-catalog.ts` has no pump verbs.
- `TurnContext` does not project infrastructure water service, stock-water status or the power seam.
- An irrigation order that fails after dispatch returns only a tool code; no paused-order card or one-per-day notice.
- The power interaction is only an alert chip in Manual, not a pump state.
- Herd water status is not linked to pump service.

## Proposed UX

- **Water group**: pump rows with condition bar, due day, service chips (`Irrigation`, `Stock water`) and power state.
- **Pump card**: condition, due day, status, served list, power state (`grid`, `generator`, `off`), last inspected, pressure gauge with a sentence.
- **Blocked-order banner**: `Irrigation blocked - pump P-1 cannot deliver.` Buttons `Repair pump`, `Cancel order`, `Queue`. Queued orders appear in the plan tray as `Waiting on water`.
- **Water service panel**: fields and herds with `served` / `derated` / `blocked` and active/queued orders.
- **Stock-water card** on the herd view: trough level, freeze exposure, `Add heater` with cost.
- **Power chip**: `No power - pump idle` opens the generator/grid status card.
- **Primary flow**: (1) schedule irrigation; (2) order comes back blocked; (3) open pump card; (4) inspect; (5) repair preview; (6) confirm; (7) `Water system normal`; (8) irrigation resumes and the tank fills; (9) receipt.

## Data and server needs

- Add a `water` projection: pumps/wells with condition/due/failed, service factor per field/herd, active and queued orders with blocked reason, power state, pressure band and stock-water status.
- Expose a post-dispatch blocked-order result as structured state (paused order id, field, pump, reason, enabling tool).
- Link power availability to pump status in the same projection.
- Include water-service fields in record details.
- Redaction: keep service factors and dates; hide seeded freeze/draw internals.

## Accessibility

- Pressure is a word and a number, not only colour.
- Blocked orders are announced and keyboard reachable.
- Water service lists are text alternatives to chips.
- Amounts, depths and volumes carry units.
- `prefers-reduced-motion` keeps the gauge update instant.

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
