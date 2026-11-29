# Stage 8 — Winter, cold and storm exposure

**Entity:** `fuel_tank` / `water_system` · **Verdict: Partial (FW-03 carries)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_water_ops`, `protect_assets`, `repair_structure` | source-verified |
| Handler | `livestock-reserves.ts#waterFreezeFraction:100`; `water-operations.ts:217` | source-verified |
| Storm/flood | `infrastructure-assets.ts#applyStructureWeatherDamage:1001`, `#protectAssetsFromFlood:1320` | source-verified |
| Observation | freeze notice, flood alert | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Freeze rises from persisted cold | `livestock-reserves.ts:100` | source-verified | Effective | PASS |
| Heated trough/rotation avoids refusal | `water-operations.ts:213-220` | source-verified | Effective | PASS |
| Storm damage changes condition | `infrastructure-assets.ts:1001` | source-verified | Effective | PASS |
| Flood protection reachable | `infrastructure-assets.ts:1320` | source-verified | Reachable | PASS |
| Freeze authority module vs prompt | `livestock-reserves.ts:100` | source-verified | Documentation | PARTIAL (FW-03) |

**Gates:** functional gates PASS; documentation locus PARTIAL.

**Findings:** FW-03 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
