# Stage 1 — Orientation

Does the agent see tile condition, drainage capacity, blowout state and sediment status?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_drainage_status` in `src/farmbench/tools/registry/infrastructure.ts:878` |
| Reachable | Yes | Dispatcher tool entry, phase `*` (`infrastructure.ts:884`) |
| Executed | Yes | `invoke` reads `state.fields` and drainage (`infrastructure.ts:903-960`) |
| Effective | Partial | tile condition, effective mm/day, blowout, storm probability, waterway condition exposed; sediment kg/ha not exposed here |
| Observable | Yes | Per-field rows plus `rainMm`/`windMs` context |
| Settled/durable | N/A (read-only) | Returns `state` unchanged |
| Repeatable/economical | Yes | Read-only, no cost |

## Trace

- Tool/schema: `get_drainage_status`, domain `operations`, action `get_drainage_status`
  (`src/farmbench/tools/registry/infrastructure.ts:881-886`).
- Registration/availability: single entry at order 60.01, phase `*` (`infrastructure.ts:879-884`).
- Handler: `invoke` filters fields with a `drainage` record and optional `fieldId`
  (`infrastructure.ts:910-913`).
- Engine mutation: none — pure read.
- Persisted state read: `drainage.tileInstalled`, `tileBlowout`, `tileCondition`, effective
  coefficient, `assetServiceFactor`, outlet control/block, retention, waterway condition
  (`infrastructure.ts:917-935`).
- Observation/alert: blown-out fields also raise an alert with `enablingTool: 'repair_tile'`
  (`src/farmbench/engine/observe-alerts.ts:1128-1134`); `observe-views.ts:2210-2212` carries
  `tileBlowout` into the view.

## What works

The agent can read, per field: tile installed, blowout flag, condition %, effective drainage mm/day,
infrastructure derate, outlet mode/block/day, retention %, waterway condition % and today's
storm-driven blowout probability.

## What is broken or missing

- Sediment loss is not surfaced by this tool; the agent sees waterway *condition* but not the
  kg/ha loss or whether it is being debited. A separate observability path computes
  `waterwaySedimentLossForField` (`src/farmbench/tools/registry/observability.ts:2437`), so it is
  reachable elsewhere but not in the drainage status row.
- When there is no blowout, `enablingTool` is `'manage_water'` (`infrastructure.ts:958`), but the
  tool that owns drainage/outlet work is `manage_water_ops` (`lat.md/land-water.md:103`).
  `manage_water` is a real tool (`tools/livestock/livestock.ts:142`) - the livestock water actions -
  so the hint routes to the wrong domain rather than a dangling name. See finding F-49-L1.

## Fix

Surface `waterwaySedimentLossKgHa` (or the live `waterwaySedimentLossForField` value) alongside
`waterwayConditionPct`, and correct the enabling-tool id to `manage_water_ops`.

## Source symbols

`src/farmbench/tools/registry/infrastructure.ts#get_drainage_status` (entry),
`src/farmbench/engine/observe-alerts.ts:1128`. Evidence class: source-verified.
