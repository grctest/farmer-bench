# Stage 1 - Orientation

**Verdict: Fully functional**

Question: can the agent discover the poultry seam, care-due reasons, housing limits and the next enabling tool before buying birds?

Yes. The poultry tool is unconditionally advertised in the working phases, the opening farm already carries a layer herd, and every foundation read is decorated with state-derived poultry next actions. Two readout defects are recorded (CHK-08, CHK-12) but they do not block discovery of the seam.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `manage_poultry` is registered exactly once and is provider-visible with no herd prerequisite | source-verified | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` (order 94.93, domain `livestock`, phase `M/A/E`, no `available`/`prerequisite`, no `inputSchema`) |
| `get_herd_status` is a live read, phase `*`, and publishes care status, housing grade/occupancy, reserves and bunk space | source-verified | `src/farmbench/tools/registry/foundation.ts#PLACEHOLDER_TOOLS` (order 130), `#herdStatus`, `src/farmbench/engine/care.ts#careStatus` |
| Every foundation result appends `poultryNextActions`, including `get_herd_status` | source-verified | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (line 1335) |
| `get_observation` publishes `poultryNextActions` and per-herd `eggLay`/`flock` when relevant | source-verified | `src/farmbench/engine/observe.ts#buildObservation` (line 4481), `#observationPoultryNextActions`; `src/farmbench/engine/observe-alerts.ts` (lines 4240-4261) |
| `get_profit_levers` is always available and includes a poultry lever once a flock exists | source-verified | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` (order 151.5, phase `*`); `src/farmbench/engine/profit-opportunities.ts` (`id: 'poultry'`, requires "a poultry flock") |
| The poultry seam is discoverable **before** owning birds | source-verified (negative) | `poultryNextActions` iterates poultry herds only (`src/farmbench/engine/poultry.ts#poultryNextActions`), and the poultry profit lever requires a flock; on an empty farm `manage_poultry action=status` returns `{herds: [], alerts: []}` |

## Trace

| Trace element | Detail |
|---|---|
| Public tool / action / schema | `manage_poultry` - actions `register, set_eggs, place, light, molt, status`; no hand-written `inputSchema`, so dispatch is permissive (`validateToolArgs` returns ok when `tool.inputSchema` is undefined). `get_herd_status` - `herd_id`, `detail (herd/cohort/individual)`, `cursor`, `limit 1..25`. `get_observation` - no required args. `get_profit_levers` - optional `focus`. |
| Registration / availability predicate | `manage_poultry`: `M/A/E`, no predicate. `get_herd_status`, `get_observation`, `get_profit_levers`: phase `*`, no predicate. None is in `LIVESTOCK_ONLY_TOOLS`. |
| Handler | `poultryToolEntries[0].tool.invoke`; `foundation.ts#invokeE2` (`get_herd_status`); `profit-levers.ts#get_profit_levers` invoke. |
| Engine mutation | Read-only stage: `poultryNextActions`, `poultryFlockObservation`, `layerProductionFactor`, `careStatus`, `housingOccupancy`, `reserveQualityReport`, `visibleValidatedProfitOpportunities`. No state mutation. |
| Scheduler / Night caller | None needed for reads. (The Night poultry passes are traced in stage 3.) |
| Persisted state and invariants | Reads `HerdState.poultryCycle`, `HerdState.care`, `HerdState.productUnits`, housing seams. `assertPoultryState`/`assertPredationState` validate the same seams after mutation (`src/farmbench/engine/state/invariants.ts` lines 162-164). |
| Observation / alert | `poultryNextActions` merged into the alert fan-in by `src/farmbench/engine/observe-views.ts#buildObservationTail` (line 5064); `get_herd_status` appends it to `data`. `eggLay.enablingTool` and `flock.enablingTool` are published on the herd projection. |
| Ledger / NAV settlement | None (read-only). |
| Evidence class for a 365-day run | Orientation is **source-verified**; no runtime run was made. |

## Poultry next actions available at orientation (opening farm, no cycle)

From `poultryNextActions` with herd `H-001` (layer, unregistered):

1. `register` - "H-001 has no poultry lifecycle: register to unlock incubation and layer programs" → `manage_poultry action=register`.
2. Once eggs have accrued: `collect` → `manage_livestock action=collect` (argument incomplete, see CHK-08).
3. Once egg inventory exists: `sell` → `manage_livestock action=sell` (wrong outlet, see CHK-08).

The observation also adds `flock.enablingAction` from `poultryFlockObservation`; on an unregistered herd it is `manage_poultry action=register`, and after registration it becomes `light`, `molt` or `status` (the molt suggestion is flagged in CHK-15).

## Findings touching this stage

- **CHK-08 (Medium)** - egg sale/collect hints name the wrong or incomplete tool arguments.
- **CHK-12 (Medium)** - duplicate poultry alerts in the observation fan-in; `poultryAlerts` place alert has no `enablingTool`.
- **CHK-15 (Low)** - `poultryFlockObservation` recommends `molt` on any laying flock.

No Critical or High findings at orientation.
