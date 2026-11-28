# Stage 8 — Winter, cold and storm exposure

**Entity:** greenhouse seam / protected structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=climate/service`, `protect_assets` | source-verified |
| Handler / Night | `greenhouseEnergyFactorForDay:275+`; `advanceGreenhouseNight:313`; `events.ts:623` | source-verified |
| Engine mutation | `infrastructure-assets.ts#applyStructureWeatherDamage:751`, `#protectAssetsFromFlood:1070` (`registry/infrastructure.ts:802`) reach protected structures | source-verified |
| Observation / ledger | `observe-views.ts:1931`; `observe-alerts.ts`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Cold nights raise energy use | `greenhouseEnergyFactorForDay:275+`; `ledger.ts:141` | source-verified | Effective | PASS |
| Night can freeze crop when heat fails | `advanceGreenhouseNight:313` + fault path | source-verified | Effective | PASS |
| Storm/flood damage reach protected structures | `infrastructure-assets.ts:751,1070` | source-verified | Effective | PASS |
| Flood protection reachable | `registry/infrastructure.ts:802` | source-verified | Executed | PASS |
| Event observable + recoverable (protect/repair/reheat) | `observe-alerts.ts`; repair/service | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
