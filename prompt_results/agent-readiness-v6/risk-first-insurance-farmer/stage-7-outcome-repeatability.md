# Stage 7 - Outcome and repeatability

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Check | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- |
| Denied claim path | Pass (source) | denial is persisted as a notice and is appealable only inside the window (INS-03 limits it late in the year) | `insurance-engine.ts:883-1028` | see stage 5 | source-verified |
| Late claim path | Pass (source) | late notice is recorded (`claimNoticeMet: false`) and blocks settlement with a named reason | `insurance-engine.ts#cropClaimReadiness` | - | source-verified |
| Unmitigated incident | Pass (source) | losses post once per deadline up to four, then stop; a late response is still possible at 1.5x | `emergency-response.ts:607-731` | - | source-verified |
| Invariant durability | Pass | Night-close invariants cover insurance, incidents, program records and structures | `state/invariants.ts#assertStateInvariants`; `facade.ts:333-340` | - | source-verified |
| Result-code reachability | Pass | refusal codes used by the insurance/incident handlers are registered tool codes (`TOOL_RESULT_CODES`) | `tools/tool-codes.ts#TOOL_RESULT_CODES` | - | source-verified |
| Second policy/claim cycle | Pass (mechanically) | a policy cancels or renews, a claim settles per year, a second claim is blocked only for the settled year; non-crop policies re-enroll after lapse | `insurance.ts:208-290`; `insurance-night.ts:145-155`; `non-crop-insurance.ts:166-237` | - | source-verified |
| Terminal run | Not verified | no fixed-seed 365-day run | - | - | runtime not re-probed |
| Solvency / small profit | Not established | shock frequency, premiums, indemnities and aid under one seed are unproven | - | - | not executed |

## Assessment

Technically **Partially functional**: the defensive loop is broad and mostly
settled once, but the coverage calendar (INS-01), the loss-day evidence
(INS-02) and the appeal window (INS-03) have real gaps, and the incident
alert under-reports recurrence (F16-02).

Economically **not established**: nothing here proves the persona ends solvent
or profitable. The one economic statement source supports is that INS-01 can
charge a premium for coverage that settles at zero.
