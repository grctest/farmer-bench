# 06 — Enabling tools

## Contract

`lat.md/tools.md#Tool contracts and perception` says every published hint must
resolve to a live registered tool: `noticeEnablingTool` normalises alerts,
notices and opportunity hints so a text-only agent never follows a phantom
tool; `parseToolReference` splits an embedded `tool action: foo` hint and
`validateRegisteredToolReference` rejects unknown tools.
`lat.md/tools.md#Observations` says "each observation entry carries `tool`,
`label` and `requires`" for opportunities, and `WorkOrderObservation` / field
/ herd views are expected to name the next action.

## What works

- All **136** tool hints emitted in the seed-1 observation were collected by
  probe 06. **129** resolve directly via `findTool(value)`.
- The opportunity slice is fully actionable: every row carries `tool`, `label`
  and `requires`; the resolved hints include `plant_field`, `send_to_processing`,
  `manage_livestock`, `sell_spot`, `refuel`, `repair_machine`, `manage_storage`,
  etc.
- Alerts and deadlines carry hints that resolve (e.g. `get_field_status`,
  `get_upcoming_obligations`, `repair_structure`, `file_lender_package`,
  `manage_water_ops`), and `resolveEnablingTool` maps legacy aliases to live ids.
- `herdCare` rows name `husbandry_task`; `speciesChoreView` rows name
  `perform_species_chore`; `speciesChoreView` is fully hinted.

## What is broken or missing for an AI agent

### F-06 (Medium) — seven published hints are argument-embedded strings, not tool ids

Probe 06 flags 7 unresolved hints because they carry arguments in the string:

- `fields[0].tileInstallPreview.enablingTool = "install_tile field_id=F-001"`
- `herds[0].eggLay.enablingTool = "perform_species_chore action=collect_eggs"`
- `herds[0].flock.enablingTool = "manage_poultry action=register"`
- plus the same values on `herds[0].detail.*`, `poultryNextActions[0]`,
  and `alerts[13]`.

`parseToolReference` only splits `action[:=]...`; it does **not** split
`field_id=F-001`, so the tile hint cannot be parsed into a valid tool reference
at all. The other two parse only if the consumer explicitly runs
`parseToolReference`, which the observation does not do for field/herd rows.
A text-only agent that calls the published string verbatim hits `UNKNOWN_TOOL`.

### F-04 (Medium, repeated) — actionable slices with no enabling tool

Probe 06's slice scan found no hint anywhere in the subtree for:

`pendingInputs`, `cashFlow`, `domains`, `workOrders`, `capacity`, `finance`,
`notices`, and (conditional) `ponds`, `apiary`, and `readiness.crew`.

For `workOrders`, the tool hint exists only in a separate alert for proposed
orders (`activate_work_order`), not on the work-order row itself. For
`pendingInputs`/`cashFlow`, the right tools are only discoverable from the
prose docs. This fails the requirement that "each actionable slice names the
tool that can act on it before the agent decides."

### F-02 (repeated) — the herd-care hint has no action argument

`HerdCareObservation.enablingTool` is the bare `'husbandry_task'`, while the
reason (`feed_reserve_empty`, etc.) is not a valid task (`F-02`). Even when
resolved, the agent must infer which of `CARE_TASKS` to pass.

## How to fix

- Normalise every published hint through `parseToolReference` (or a stronger
  parser that also splits `key=value` pairs) at observation build time, and
  emit structured `tool`, `action`, `args` fields instead of embedding
  arguments in one string. At minimum change:
  - `src/farmbench/engine/observe-views.ts:5645` (`install_tile field_id=...`)
    to `{ enablingTool: 'install_tile', enablingArgs: { fieldId: field.id } }`;
  - `src/farmbench/engine/observe-alerts.ts:5226` and
    `src/farmbench/engine/poultry.ts:220,1085,1128` to `enablingTool:
    'perform_species_chore'`/`'manage_poultry'` with an `action` field.
- Add per-row `enablingTool` to `pendingInputs`, `cashFlow`, `workOrders`,
  `capacity`, `ponds`, `apiary`, and `readiness.crew` as described in
  02/03/04/05.
- Add an automated check in the observation test suite that walks every
  `enablingTool` string and asserts `findTool(hint) !== undefined` (or that
  `parseToolReference` yields a tool + structured args).

## Evidence

| Claim | Evidence |
|---|---|
| 136 hints, 129 resolve, 7 argument-embedded | `probes/probe-06-enabling-tool-resolve.seed1.out` |
| Slice-level tool coverage map | `probes/probe-06-enabling-tool-resolve.seed1.out` (`sliceToolHint`) |
| Parser only splits `action[:=]` | `src/farmbench/engine/enabling-tool-integrity.ts#parseToolReference` |
| Field tile hint source | `src/farmbench/engine/observe-views.ts:5645` |

Evidence class: `runtime-probed` + `source-verified`.

