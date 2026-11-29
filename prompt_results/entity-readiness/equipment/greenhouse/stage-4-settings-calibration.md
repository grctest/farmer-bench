# Stage 4 — Settings and calibration

**Entity:** `greenhouse` field seam · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=climate` (`registry/greenhouse.ts:87-109`) | source-verified |
| Handler | `setGreenhouseClimate` writes `field.greenhouseClimate` | source-verified |
| Engine mutation | stored `setpointC`, `targetHumidityPct`, `mode` drive night/disease | source-verified |
| Observation | status reports current setpoints (`:198-201`) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Setpoints persisted, not caller labels | `greenhouse-climate.ts` `withClimate` | source-verified | Effective | PASS |
| Stored values drive night + disease | `advanceGreenhouseNight:313`, `ForDay:215` | source-verified | Effective | PASS |
| Out-of-range setpoints fail safely | mode union + numeric bounds in handler | source-verified | Reachable | PASS |
| Energy cost observable | `registry/greenhouse.ts:198-207` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
