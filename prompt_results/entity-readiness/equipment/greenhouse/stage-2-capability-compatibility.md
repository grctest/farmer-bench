# Stage 2 — Capability and compatibility

**Entity:** `greenhouse` field seam · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=climate` (`registry/greenhouse.ts:87-109`) | source-verified |
| Handler | `setGreenhouseClimate` (`greenhouse-climate.ts`) | source-verified |
| Beneficial compatibility | `isBeneficialId`, `cropRelevantPestIds`, `BENEFICIAL_PROFILES` (`:134-161`) | source-verified |
| Observation | `buildObservation` distinguishes seam from structure | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Setpoints limited to supported modes | `mode: vent/heat/closed` (`:89-92`) | source-verified | Effective | PASS |
| Beneficial species valid for active crop | `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL` (`:131-161`) | source-verified | Reachable | PASS |
| Caller cannot forge climate state | state-only writes in `withClimate` | source-verified | Effective | PASS |
| Seam distinct from structure in observation | `registry/greenhouse.ts:186-233` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
