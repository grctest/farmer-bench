# Field entrance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-04-field-entrance.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Field-entrance assets, inspection and repair are real engine tools and the field-access gate is observable, but the dashboard has no entrance row, paused-work panel or resume transition.

## What the prompt asks for

- A `Roads and access` group with one row per entrance: `Field 7 entrance - condition 71% - inspect in 12 days`.
- A blocked-work banner `Field 7 work blocked - entrance needs repair`, and paused plan entries marked in the queue.
- An entrance card: field name, condition bar, due day, overdue chip, status, `Serves: Field 7`, last inspected.
- A blocked-work panel listing each paused work order with type, crop, planned day and `Why paused`.
- A repair sheet with cost, days, condition after and the work orders that will resume.
- A service map with entrance and lane badges together so bottlenecks are visible.
- Receipts for inspection, failure, storm, repair and resumed work.
- Warnings for planting/harvest window, overdue inspection, low condition, storm; no hidden block.
- An AI cockpit access watchlist showing the repair and queue transition.
- An empty state and progression/mastery hooks.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Entrance row with condition/due | no | partial | no | No Roads and access group; `get_infrastructure_status` returns per-asset condition/due as text |
| Blocked-work banner / paused plan entries | no | no | no | `workOrders` raw list in Manual `EntityList`; no paused/blocked state in `PlanTray` |
| Entrance card with served field | no | partial | no | Status tool field-gate fields; no card |
| Blocked-work panel with `Why paused` | no | no | no | No component reads work-order status or blocking asset |
| Repair preview listing resumed work | no | partial | no | `repair_infrastructure_asset` generic preview; no resume list |
| Service map (entrance + lane) | no | no | no | No access map |
| Receipts / NAV | no | partial | no | Last-turn card only |
| AI access watchlist | no | no | partial | `AIScreen` log; `RunDetail` transcript |

## Gaps

- `GameScreen` has no field-entrance row or access group; `action-catalog.ts` has no entrance verbs.
- A paused work order exists only as an engine state inside the raw `workOrders` array; nothing in the frontend marks it paused or links it to the entrance.
- `TurnContext` has no access projection, no entrance-to-field mapping and no resume list.
- `ActionDialog` cannot show `Will resume: Plant corn on Field 7`.
- `RecordsDialog` lists the asset id without condition or served field.

## Proposed UX

- **Roads and access group**: rows per entrance with condition bar, due day, status word and served field chip.
- **Blocked-work banner**: `Field 7 work blocked - entrance needs repair.` Buttons `Repair entrance`, `View paused work`, `Choose another field`.
- **Paused work panel**: each work order with type, crop, planned day and `Why paused: entrance E-3 failed`; a `Resume` action re-checks access.
- **Entrance card**: condition bar, due day, overdue, served field, last inspected, and a list of paused work.
- **Repair sheet**: cost, days, condition after, `Will resume: Plant corn on Field 7` (checklist), confirm.
- **Service map**: field rows with entrance and lane badges, each `ok`/`blocked`, so the bottleneck is obvious.
- **Primary flow**: (1) stage a planting order; (2) it returns paused with a banner; (3) open the entrance card; (4) inspect; (5) repair preview shows resumed work; (6) confirm; (7) plan entry turns green and starts; (8) receipt shows cost vs days saved.

## Data and server needs

- Add an `access` projection: entrance assets with condition/due/failed, field id, reachable/blocked, and paused work orders (id, type, crop, planned day, blocking asset, queue index).
- Expose resume-on-repair as engine state and include the resume list in the repair `PreviewResult.details`.
- Include entrance inspection deadlines with enabling tool.
- Include asset condition/failed in record details.
- Redaction: keep access status and queue positions; hide seeded inspection draw.

## Accessibility

- Status uses text and icon, not colour alone.
- Paused work orders are announced and keyboard reachable.
- The service map has a list alternative.
- Numbers carry units and separators.
- `prefers-reduced-motion` removes the resume animation but not the state.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a field entrance is and why it blocks work orders.
- [ ] The repair preview names the work orders that will resume.
- [ ] A paused work order never disappears or silently fails.
- [ ] The entrance is inspectable on its 180-day clock with condition and due day.
- [ ] NAV reflects condition once and recovers on repair.
- [ ] A rejected action changes nothing.

## Core dependencies (out of scope)

- Per-field work-order gating from entrance condition is engine-owned.
- The asset list and paused-work-order list must be exposed in the observation or session view.
- Storm damage and NAV pricing come from the engine.
- The 180-day inspection clock and seeded risk are engine rules.
- Resume-on-repair must be engine state, not a browser assumption.
