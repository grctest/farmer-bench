# Stage 8 — Winter, cold and storm exposure

**Entity:** `greenhouse` seam / protected structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Night cold load | `advanceGreenhouseNight:313`, `greenhouseSettlementDiseaseFactor:246` | source-verified |
| Storm / flood | `infrastructure-assets.ts#applyStructureWeatherDamage:1001`, `#protectAssetsFromFlood:1320` | source-verified |
| Live caller | `events.ts:820` weather damage | source-verified |
| Observation | `registry/greenhouse.ts:186-233`, alerts | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Cold nights raise energy/disease load | `greenhouse-climate.ts:246`, `advanceGreenhouseNight` | source-verified | Effective | PASS |
| Heat failure can freeze crop | night temperature progression | source-verified | Effective | PASS |
| Storm/flood reach protected structures | `infrastructure-assets.ts:1001,1320` | source-verified | Executed | PASS |
| Recoverable path (protect/repair/reheat) | tools reachable | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
