# Stage 6 — Wear, service and breakdown

**Entity:** `greenhouse` field seam · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=service` (`registry/greenhouse.ts:72-86`) | source-verified |
| Handler | `serviceGreenhouseClimate` (`greenhouse-climate.ts`) | source-verified |
| Engine mutation | clears `climate.fault`, posts cost (`:79-85`) | source-verified |
| Observation | `fault` + `nextTool: manage_greenhouse action=service` (`:205,214-219`) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Faulted control removed from setpoint | `setGreenhouseClimate` fault gate | source-verified | Effective | PASS |
| Night drives climate off-target after fault | `advanceGreenhouseNight:313` | source-verified | Effective | PASS |
| Fault reported with specific code + next tool | `registry/greenhouse.ts:205,214-219` | source-verified | Observable | PASS |
| Service is reachable work order with cost/time | `:72-86` | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
