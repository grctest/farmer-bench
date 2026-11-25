# Stage 1 — Orientation

## Intent

`lat.md/livestock.md#Herds`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Observation-and-memory`, and `lat.md/agent-readiness.md#Final-remediation-pass` describe an agent that can inspect herd condition, care-due reasons, poultry lifecycle state, actionable alerts, and profit levers before acting.

## Surface trace

- `get_herd_status` is registered in `src/farmbench/tools/registry/foundation.ts:95-103` and dispatched through `invokeE2` at `:660-704`.
- `get_observation` is registered in the observe tool group; `buildObservation` publishes `opportunities`, `alerts`, `readiness.herdCare`, and herd projections at `src/farmbench/engine/observe.ts:1179-1335`.
- `get_profit_levers` is registered at `src/farmbench/tools/registry/profit-levers.ts:13-42`; the poultry lever is defined at `src/farmbench/engine/profit-opportunities.ts:156-161`.
- `manage_poultry` is registered at `src/farmbench/tools/registry/poultry.ts:23-143` and has no state prerequisite, so it is visible even before registration.
- Poultry alerts originate in `src/farmbench/engine/poultry.ts#poultryAlerts` (`:474-554`) and are merged by `src/farmbench/engine/observe-views.ts:1756-1809`.

## What works — runtime-probed

On seed 1, before any mutation:

- `manage_poultry`, `buy_livestock`, `manage_livestock`, `sell_product`, `husbandry_task`, species chores, predation, herd-work, shop, and `advance_one_day` were all present in `availableToolsForState`.
- `get_profit_levers({focus:'poultry'})` returned `manage_poultry` with the prerequisite “a poultry flock.”
- The observation opportunity slice placed `poultry` second, behind only `send_to_processing`.
- `get_herd_status` reported empty feed/water reserves and care reasons `feed_reserve_empty` / `water_reserve_empty`.
- The observation `readiness.herdCare` view exposed the same due work and `housingHeadroom: null`.
- `manage_poultry status` returned an empty list before registration, accurately indicating that no cycle existed.

## Broken or misleading

### CF-40 — actionable poultry alerts lack enabling tools

**Runtime-probed.** After a 20-egg batch hatched, the observation contained a high-severity alert:

```text
poultry:place:BATCH-H-001-0-1-1
Chicks ... need placement (manage_poultry action:place)
```

The alert had no `enablingTool`. `HATCH_COMPLETE` also appeared as a notice without an enabling tool. Source confirms that only the housing alert sets `enablingTool` (`poultry.ts:493-499`); place/light/shell alerts do not (`:509-548`), and `NOTICE_TOOL_BY_CODE` has no hatch entry (`src/farmbench/engine/observe-alerts.ts:1407-1436`).

A correct agent can still read the message and act, but the benchmark's standardized actionable-alert contract is incomplete.

### CF-41 — lifecycle status is split and pre-registration discovery is weak

`manage_poultry status` lists only herds that already carry `poultryCycle` (`registry/poultry.ts:108-135`). `HerdObservation` has no poultry-cycle summary (`src/farmbench/engine/observe.ts:193-262`). The agent must infer that registration exists from the profit lever or tool description, then call `status` again after registration.

### Housing orientation is incomplete

The initial herd reported `housingId: null`, `capacityHead: null`, and `housingHeadroom: null`. `get_herd_guide` publishes housing economics, but those economics are not fully live; see CF-39.

## Exact fixes

1. In `src/farmbench/engine/poultry.ts#poultryAlerts`, add `enablingTool: 'manage_poultry'` to hatch/place/light/molt/shell alerts and include action/argument detail.
2. In `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`, map `HATCH_COMPLETE` to `manage_poultry`.
3. Add a compact `poultryCycle` projection to `HerdObservation` in `src/farmbench/engine/observe.ts`, populated beside `productUnits` in `buildObservation`.
4. Include eligible unregistered layer/broiler herds in `manage_poultry status` with `registered:false` and an enabling hint.

## Verdict

**Exposed: yes. Reachable: yes. Functional: mostly. Discoverability: partial.** The poultry lever and core herd/care views work, but high-severity lifecycle actions are not consistently machine-actionable.
