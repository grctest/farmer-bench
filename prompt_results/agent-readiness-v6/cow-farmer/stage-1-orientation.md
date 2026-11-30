# Orientation — cow farmer

**Verdict: Fully functional for technical discovery — economics unproven (COW-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `manage_forage status`, `get_profit_levers`, `get_observation` | registries live | source-verified |
| Reachable | herd/domain predicates | status tools reachable | source-verified |
| Observation | `buildObservation` (`observe.ts`) publishes calving/lactation/care-due | live | source-verified |
| Manure view | `manureReadiness` block (`observe.ts:2875`) | MMP/storage/applications merged (COW-03 fix) | source-verified |
| Economics | no cattle-only band | COW-01 | committed-artifact |

## Trace

The agent can see calving dates, lactation stage, care-due reasons, feed cover and manure standing in one observation surface. The only gap is persona economics (COW-01).

## How to fix

Publish dairy/beef margin bands in `profit-levers.ts#profitLeversToolEntries`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — COW-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`. Historical stage analysis above is retained; no runtime probe was run.
