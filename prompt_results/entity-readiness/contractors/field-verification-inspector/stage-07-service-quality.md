# Stage 7 - Service quality and gates

Verdict: **Partially functional.** Bounds comparisons are real and the ecosystem-credit evidence gate is real, but one check kind is a no-op.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Combine bounds compared in loss check/bin probe | `verification.ts:435-454`, `:560-579`; `COMBINE_BOUNDS` from `state/foundation-seams.ts` | source-verified |
| Sprayer bounds compared in coverage/spray card | `:367-395`, `:529-552`; `SPRAYER_BOUNDS` | source-verified |
| Planter depth and skill compared in dig/stand | `:327-332`, `:483-485`, `:350-352`, `:519-521` | source-verified |
| All eight kinds reach a live branch | switch cases `:318-582` | source-verified |
| `calibration_check` detects nothing | `calibrationKindForCheck` returns null (VER-01) | source-verified |
| Ecosystem credit verification requires agent-filed operations-log evidence | `ecosystem-markets.ts#ecosystemEvidenceValid:201-227`; `verifyEcosystemCreditsFromState:501-579` | source-verified |
| Evidence must name the inspected field and match the practice | `:206-226` | source-verified |
| Invalid evidence rejects and zeroes credits | `:514-520` | source-verified |
| Practice eligibility and stacking conflicts are checked | `:521-550` | source-verified |

## Trace

`verify_field` -> evidence -> switch -> outcome. `verify_ecosystem_credits` -> evidence validation against operations log -> field practice eligibility -> stacking conflict -> `verifyEcosystemCreditsForYear` -> record status/credits.

## Notes

- The ecosystem evidence gate is exactly the "real records" gate the prompt asks for: logs must be agent-filed with the field as target.
- VER-01 is the significant check-quality defect.
