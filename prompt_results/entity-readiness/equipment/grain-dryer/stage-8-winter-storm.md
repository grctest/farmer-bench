# Stage 8 — Winter, cold and storm exposure

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `protect_assets`, `manage_storage action=dry_batch` | source-verified |
| Handler / Night | `events.ts:623` structure damage; `drying.ts:1268` ambient equilibrium | source-verified |
| Engine mutation | `drying.ts#aerationEquilibriumMoisturePct:642`, `#estimateDrying:132`; `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070` (`registry/infrastructure.ts:802`) | source-verified |
| Observation / ledger | `observe.ts:2377`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Ambient temp/humidity reach equilibrium + estimate | `drying.ts:642,1268` | source-verified | Effective | PASS |
| Storm/flood damage reaches dryer site | `infrastructure-assets.ts:751,1070` | source-verified | Effective | PASS |
| Flood protection reachable | `registry/infrastructure.ts:802` | source-verified | Executed | PASS |
| Winter batch not silently summer batch | `drying.ts:1268` weather input | source-verified | Effective | PASS |
| Event observable + recoverable | `observe-alerts.ts`; repair/protect | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
