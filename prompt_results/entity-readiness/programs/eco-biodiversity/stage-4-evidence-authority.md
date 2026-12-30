# Stage 4 — Evidence authority

`verifyEcosystemCreditsFromState` must derive verification from persisted
remote-sensing evidence and reject hand-built `practiceVerified` or
`loggedActions` flags.

## Evidence matrix

| Item | Source symbol / location | Behaviour | Evidence class |
|---|---|---|---|
| Live verify handler | `src/farmbench/tools/registry/advanced-systems.ts` `verify_ecosystem_credits` (order 124, line 2299) | looks up the record; calls `verifyEcosystemCreditsFromState`; writes the returned record | source-verified |
| State-backed verifier | `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` (line 758) | gates on status, `ecosystemEvidenceValid(..., state)`, `ecosystemFieldPracticeEligible`, stacking, CRP conflict and ledger once-key, then calls `verifyEcosystemCreditsForYear` | source-verified |
| Evidence shape + field binding | `#ecosystemEvidenceValid` (line 280) | requires non-empty `fieldId`, non-empty `loggedActions`, `evidence.practice === record.practice`, `evidence.fieldId === record.fieldId`, `record.acres <= field.acres`, and each action corroborated by a completed operation on that field (same year via `corroboratedPracticeAction`) | source-verified |
| Proof of practice | `#ecosystemFieldPracticeEligible` (line 325) → `verification.ts#evaluatePracticeEvidence` (line 599) | corroborated actions are re-filtered by `filedByAgent === true`; `plant` is recordable and auto-filed with `filedByAgent:false`, so this always fails (EB-13) | source-verified |
| `practiceVerified` flag | `verifyEcosystemCreditsForYear` receives `practiceVerified: true` internally only (`ecosystem-markets.ts:849`) | caller cannot set it: the verify input schema (line 2306) is closed and has no `practiceVerified` property | source-verified |
| `loggedActions` flag | verify handler (line 2352) | caller value is only used to shape evidence; each action must be corroborated by a completed work order on the field, and then re-fed through the agent-filed gate; a hand-built action never verifies | source-verified |
| Measurement evidence | `#ecosystemEvidenceKind` (line 476), `#ecosystemImageryEvidence` (line 498) | `remote_sensing` maps to `imagery`; a fresh current-year imagery order on the field removes the advisory penalty — **missing imagery does not reject**, it only raises uncertainty to at least 5% and sets `measurementAdvisory` (EB-02) | source-verified |
| Third-party verification | `EcosystemProgramSchema` literal `third_party` (`catalog/schemas.ts:1334`) | no engine code reads `program.verification`; third-party attestation is not enforced (EB-02) | source-verified |
| Uncertainty | `verifyEcosystemCreditsFromState` passes `record.measurementUncertaintyPct ?? 0`; enrollment writes caller `measurementUncertaintyPct` (`advanced-systems.ts:2207`, `programs.ts:1619`) | caller can enroll with 0% and verification accepts it; no state-derived measurement exists (EB-05) | source-verified |
| One-year rule | `#verifyEcosystemCreditsForYear` (line 651) | returns the same record when `lastVerificationYearIndex === yearIndex`; otherwise verifies and re-issues one year of credits | source-verified |
| Rejection persistence | `verifyEcosystemCreditsFromState` (lines 785-800, 818-840) | invalid evidence / claim failure writes `status: 'rejected'`, `creditsIssued: 0`, and `lastVerificationYearIndex = clock.yearIndex` | source-verified |
| Invariants | `assertEcosystemRecord` (`invariants-advanced-systems.ts:1116`) | bounds `creditsIssued`, uncertainty, settled markers, rejection reason | source-verified |

## End-to-end trace

- **Public tool / action**: `verify_ecosystem_credits` (`domain: ecosystem_markets`, `phase: '*'`, required `recordId`; optional `fieldId`/`field_id`, `loggedActions`, `practice`).
- **Registration / availability**: provider-visible (one registry entry); no `available`/`prerequisite`; callable in every phase.
- **Handler**: `advanced-systems.ts:2304-2385` resolves the record and catalog program, refuses a CRP conflict, builds `{fieldId, loggedActions, practice}`, calls `verifyEcosystemCreditsFromState`, and maps the result to `OK` or `REJECTED`.
- **Engine mutation**: `verifyEcosystemCreditsFromState` → `verifyEcosystemCreditsForYear` → `verifyEcosystemCredits`; on success sets `status: 'verified'`, `creditsIssued` (one year), `creditUnit`, `settlementQuoteCents`, `lastVerificationYearIndex/Day`; on failure writes a `rejected` record with zero credits.
- **Scheduler / Night caller**: none — verification is tool-only; no Night job performs it.
- **Persisted state / invariants**: `ecosystemMarkets.records`; `assertEcosystemRecord` validates credits and mark fields but not that `creditsIssued` matches the recalculation or that `measurementUncertaintyPct` is evidence-derived.
- **Observation / alert**: `buildSalesObservationSlices` reports status, `settlementQuoteCents`, `evidenceLogged` (counts only `filedByAgent` entries) and `measurementAdvisory`; no alert announces a failed verification; the contract-end deadline always names settle (EB-08).
- **Ledger / NAV settlement**: verification posts no ledger entry; a verified record enters `ecosystemCreditsNavCents` at the price of `creditsIssued`. No cash is paid at verification.
- **Exact source symbols**: `verifyEcosystemCreditsFromState`, `verifyEcosystemCreditsForYear`, `ecosystemEvidenceValid`, `corroboratedPracticeAction`, `ecosystemEvidenceKind`, `ecosystemImageryEvidence`, `ecosystemFieldPracticeEligible`, `evaluatePracticeEvidence`.

## Stage verdict

**Not functional.** The state-bound verification entry point exists and
correctly refuses caller-forged `practiceVerified`, but the live practice gate
is unsatisfiable (EB-13): a real completed `habitat_strip` planting produces an
auto-filed entry with `filedByAgent:false`, which `evaluatePracticeEvidence`
discards, so every verification ends `rejected` with `no_filed_practice`.
Separately, the advertised `remote_sensing`/`third_party` evidence authority is
not enforced (EB-02) and measurement uncertainty is caller-declared (EB-05).

