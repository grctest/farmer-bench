# Stage 4 — Evidence authority (`eco-biodiversity`)

**Bottom line: PARTIAL (EB-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `verify_ecosystem_credits` (`advanced-systems.ts:1667-1687`) schema exposes `recordId`, `fieldId`, `loggedActions`, `practice`; no `practiceVerified`. |
| Reachable | PASS | Resolves record and catalog program (`:1690-1706`). |
| Executed | PASS | Calls `verifyEcosystemCreditsFromState` (`:1713-1721`), which requires field-backed operations-log evidence (`ecosystem-markets.ts:174-200,349-370`). |
| Effective | PARTIAL | `program.measurement === 'remote_sensing'` only supplies a 5% uncertainty default (`:371-373`); no imagery/remote-sensing record is read (EB-03). |
| Observable | PASS | `accepted`, `reasons`, verified/rejected record returned. |
| Settled | PASS | Verification stamps one year of credits (`ecosystem-markets.ts:306-328`). |
| Repeatable | PASS by source | One verification per crop year (`:306-308`). |

**Now-fixed.** Hand-built flags cannot self-attest verification. **Residual EB-03:** the documented third-party remote-sensing evidence source is not simulated; a filed `plant` action suffices.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **evidence authority**, the current source is partially functional: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationLowDriftTicketRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The open item on this stage is EB-01 (No acre-year stacking gate for ecosystem credits) EB-02 (No one-enrollment-per-field/season dedupe) EB-03 (`remote_sensing` is an uncertainty default, not an evidence source) EB-05 (Season term keeps catalog 5-year permanence). No runtime provider or full test suite was run.
