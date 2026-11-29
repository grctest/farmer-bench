# Stage 6 — Wear, service and breakdown

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `repair_structure`, `manage_water_ops` | source-verified |
| Handler | `infrastructure-assets.ts#applyStructureWeatherDamage:1001` | source-verified |
| Scheduler / Night caller | `events.ts:820` weather damage | source-verified |
| Engine mutation | condition decay; failed water stops supply | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Condition decays from use/weather | `infrastructure-assets.ts:1001` | source-verified | Effective | PASS |
| Weather damage reaches tank/water through live caller | `events.ts:820` | source-verified | Executed | PASS |
| Failed water system stops stock water | `water-operations.ts:228-234`; `livestock-tick.ts:402` | source-verified | Effective | PASS |
| Failure observable with specific code | `livestock-tick.ts:402` notice | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
