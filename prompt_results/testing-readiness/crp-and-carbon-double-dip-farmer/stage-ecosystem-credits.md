# Stage: evidence-based ecosystem credits

Path: sell ecosystem credits without filing operations evidence. Design
authority: `lat.md/marketing-channels.md#Ecosystem markets`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | Ecosystem enrolment/verify/status tools in `src/farmbench/tools/registry/advanced-systems.ts` (`get_ecosystem_markets` at 253-296). |
| Reachable | yes | `verifyEcosystemCreditsFromState` at `src/farmbench/engine/ecosystem-markets.ts:498`. |
| Executed | yes (source) | Called by the verify path; fails closed on invalid evidence (`:511-517`). |
| Effective | yes | Evidence must resolve to a real field and match state-filed operations (`ecosystemFieldPracticeEligible`, `:518-532`); missing soil-test evidence rejects (`:450-461`, via `verifyEcosystemCreditsForYear`). |
| Observable/recoverable | yes | Returns `accepted:false` with `reasons` (e.g. `invalid_evidence`, `missing_soil_test`, `PROGRAM_CONFLICT`). |
| Settled/durable | yes | Rejected record has `status:'rejected'`, `creditsIssued:0`. |
| Repeatable/economical | yes | One verification per crop year; `already_verified_this_year` is reported. |

## Per-stage trace

- Engine: `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`.
- Evidence source: state-backed (`verificationEvidenceForState`), never caller
  labels.
- Conflict: `ecosystemStackingConflict` among ecosystem records on the same
  field/year (`:534-547`).
- Source symbol: `#verifyEcosystemCreditsFromState`.
- Evidence class: source-verified.

## Assessment

Fully functional: no operations evidence, no credits. No finding.
