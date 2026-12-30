# 08 — Winter, cold and storm exposure

## Scope

Ambient temperature/humidity reaching aeration equilibrium and drying, storm
damage and flood protection reaching the dryer, freeze/storm observability and a
recoverable path, and whether a winter batch differs from a summer batch.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Cold/humid air → equilibrium | `manage_storage action=aerate` | `storageToolEntries` 25 | `aerateStorage` | `weatherForStateRead` → `aerationEquilibriumMoisturePct`; rewetting guarded | `aerationEquilibriumStamp` | `storage:aeration:<lot>` alert; equilibrium readout | fan utilities/cash | `src/farmbench/engine/drying.ts#aerateGrainLot` | `source-verified` |
| Cold/humid air → drying | `dry_batch` | same | `dryBatch` | `estimateDrying` takes no weather; batch identical in winter and summer | none | none | none | `src/farmbench/engine/drying.ts#estimateDrying` | `source-verified` |
| Storm damage → dryer | event system | `events.ts` | `applyStructureWeatherDamage` | iterates `state.structures` + infrastructure assets; never `state.dryer` | `StructureState` only | `damagedIds` omits dryer | write-down on structures only | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | `source-verified` |
| Flood protection → dryer | `respond_to_incident`/protect action | `infrastructure.ts` | `protectAssetsFromFlood` | iterates machines, structures, infrastructure assets; never `state.dryer` | no `floodProtected` on dryer | — | — | `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` | `source-verified` |
| Winter batch behaviour | `dry_batch` | same | `dryBatch` | no seasonal factor | — | — | — | `src/farmbench/engine/drying.ts#planDryerBatch` | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | partial | aeration reacts to weather; drying/storm do not |
| Reachable | yes | aeration reachable |
| Executed | partial | weather reaches aeration equilibrium only |
| Effective | partial | cold/humid air raises equilibrium and rewetting risk; does not change dryer time/fuel |
| Observable | yes | aeration alert names today's equilibrium |
| Settled / durable | partial | aeration stamp persisted; no storm write to dryer |
| Repeatable | partial | — |

## Status

- Outcome: **Partially functional**. Finding GD-05.
