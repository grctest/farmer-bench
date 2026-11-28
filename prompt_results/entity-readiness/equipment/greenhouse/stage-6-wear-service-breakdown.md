# Stage 6 — Wear, service and breakdown

**Entity:** greenhouse seam / protected structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=service/status` | source-verified |
| Handler / Night | `greenhouse.ts:206+` fault + `service` nextTool; `advanceGreenhouseNight:313` | source-verified |
| Fault path | `field.greenhouseClimate.fault` removes control; `greenhouseSettlementDiseaseFactor:246` rises | source-verified |
| Observation | `observe-views.ts:1946-1950` fault + enabling tool | source-verified |
| Ledger / invariant | `ledger.ts:141`; `invariants-extra.ts:1008` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Fault removes affected control from setpoint | `setGreenhouseClimate:148` + fault guard | source-verified | Effective | PASS |
| Night drives climate off-target + disease up | `advanceGreenhouseNight:313`; settlement `:246` | source-verified | Effective | PASS |
| Observation reports fault with specific code | `observe-views.ts:1946-1950`; `greenhouse.ts:206+` | source-verified | Observable | PASS |
| Service is reachable work order with cost/time | `greenhouse.ts` service handler | source-verified | Executed | PASS |
| Broken controller cannot report ideal conditions | status reads fault | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
