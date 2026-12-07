# Stage 7 - Publication attempt

Publish with the untagged constant through the public tool surface; is it rejected?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `farmbench publish --evidence <file>` -> `evaluatePublicationGate` (`validity/publish-gate.ts:47`). |
| Registration/availability | Registered in the release sequence as `validity-publish` (`release.ts:158-169`). |
| Handler | `validityReleaseReport(evidence, verifiers)` plus `validityEvidenceComplete`. |
| Engine mutation | None at publish; it reads supplied evidence. |
| Scheduler/Night caller | Release workflow. |
| Persisted state/invariants | Report is only written when every gate passes (`reports.ts:321-330`). |
| Observation/alert | Non-zero exit when not allowed. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`, `src/farmbench/season/reports.ts#writeSeasonReport` |
| Evidence class | source-verified |

## Trace

The publish gate evaluates V1-V13 evidence only. It never receives the catalog bundle or
its provenance hash, so an untagged constant cannot surface as a gate failure. Separately,
the season-report writer *does* compare `catalogProvenance`, but the season CLI calls
`writeSeasonReport(reportPath, report)` with no validity and the report's provenance is
computed from the unchanged register (`season/cli.ts:245-275`, `reports.ts:198`, `:331`),
so the untagged constant passes that check too.

## Result

Partially functional: publication is gated on validity evidence, not on constant tagging.
Finding CPR-04 (Medium).
