# Stage 1 — Orientation

## Question

Before committing, does the agent see zone coverage and the current whole-field multiplier?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage encoding and zone commits` (lines 19–23) says coverage masks track which cells or zones are done, progress is acres-exact (`doneAcres / acres * 100`), and `zoneFactor` composes every zone into the legacy whole-field multiplier. `lat.md/tools.md#Observations` (lines 19–24) promises a compact view of fields and work orders, and `lat.md/tool-catalog.md#Observation and memory` (lines 7–11) lists `get_zone_detail` / `get_zone_alerts` as the zone read surface. `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) says generated schemas expose the real handler arguments so a native tool caller can send zone keys.

## What works

- `buildObservation` is live and reachable: `invokeTool(session,'get_observation',{})` returned a full 35-key view including `fields`, `workOrders`, `capacity`, `opportunities`, and `alerts` (probe `orientation.ts`).
- The work-order creation schema does expose zone keys: `fallbackArgKeysFor('start_work_order')` includes `zones`, `zoneId`, `zoneIds`, `machineId`, `operator`, and the tool's schema is closed (`additionalProperties: false`) (probe `schema2.ts`). This matches `lat.md/tool-domains.md#Schema fallbacks`.
- `get_zone_detail` is reachable and returns real zone truth (`acres`, `yieldPotentialPct`, `pestLevel`, `diseaseLevel`, grid geometry) (probe `final.ts`).
- Phase gating is correct: `start_work_order`, `activate_work_order` and `end_phase` are available in M/A/E through the registry; `invokeTool` returned `ok:true` for each in probe `dispatcher.ts`.

## What is broken or missing for an AI agent

- **No coverage or multiplier in the observation.** `obsMentionsCoverage: false`, `obsMentionsMultiplier: false`; none of the 35 observation keys is `coverage`, `committedZones`, `zoneProgress`, or `fieldMultiplier`. The field view (`src/farmbench/engine/observe.ts:1139`) surfaces `residueKgHa` only *after* a commit (probe: `obsBeforeResidue: null`), so the agent cannot see the baseline multiplier it is about to change.
- **`get_zone_detail` is not a coverage view.** Its `progress` field is `{}` and it publishes no `zoneProgress`, no `doneAcres`, no `committedZones`, and no composed multiplier (probe `final.ts`). The agent can read zone soil/crop truth but not the commit state.
- **The seed-1 realism field has a single zone.** `createRun({seed:'1',rulesetId:'realism_v1'})` yields one field with `zones: [{id:'Z-01', acres:40}]` equal to the whole 40-acre field (probe `orientation.ts`). There is no public tool to split a field into multiple zones (only `get_zone_detail`, `get_zone_alerts`, `get_management_zones` exist), so the default persona cannot even stage a multi-zone composition.
- **Post-commit state disappears from the view.** After the zoned till order completes, `buildObservation().workOrderCount` is `0` because terminal work orders are filtered (probe `dispatcher.ts`). The agent cannot watch `committedZones` or `zoneProgress` after the commit.

## Fix

1. Add `coverage`, `committedZones`, `zoneProgress`, and a documented `fieldMultiplier` (defined as the composed product of committed zone factors) to the `fields[]` and `workOrders[]` projections in `src/farmbench/engine/observe.ts#buildObservation:895`, and keep terminal work orders in a bounded `recentWorkOrders` view so commit state survives completion.
2. Extend `get_zone_detail` in `src/farmbench/tools/registry/observability.ts`/`observe.ts` to return the order-scoped `zoneProgress`, `doneAcres`, and `committedZones` for the field's active work orders.
3. Add or expose a staging tool that creates genuinely multi-zone fields under `realism_v1`, so a seeded audit can observe composition of more than one zone.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:895`, field view `:1139`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `src/farmbench/tools/registry/scheduler.ts#start_work_order:244`; `--seed 1` probe fields `obsMentionsCoverage`, `obsMentionsMultiplier`, `obsBeforeResidue`, `fieldZones`, `zoneDetail.progress`, `obsWorkOrderCount`.
