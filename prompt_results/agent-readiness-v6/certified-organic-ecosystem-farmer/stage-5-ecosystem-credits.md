# Stage 5 — Ecosystem credits

**Verdict:** Fully functional at the settlement layer. Enrollment, state-backed verification, one-time payment, clawback, expiry and NAV carry are wired; evidence-authority defects are tracked under the narrower ecosystem-credit prompt (F101).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Enroll/verify/settle tools | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`; `programs.ts#programsToolEntries` | source-verified | pass |
| State-backed verification | `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`, `#ecosystemEvidenceValid` (with state) | source-verified | pass |
| Payment / NAV / clawback | `ecosystem-markets.ts#ecosystemCreditPaymentCents`, `#ecosystemNavCents`, `#ecosystemPendingClawbackCents`, `#expireEcosystemRecordsForState` | source-verified | pass |
| Enrollment eligibility | `ecosystem-markets.ts#ecosystemPracticeEligible`, `#ecosystemEnrollmentRecord` | source-verified | pass |

## Complete trace

- **Exposed:** annual and season enrollment names both registered; no shadowing found.
- **Reachable:** enrollment requires eligible crop/practice, acres and registry fee; verification requires a real field and agent-filed evidence.
- **Executed:** live verify calls `verifyEcosystemCreditsFromState`; `verifyEcosystemCreditsForYear` dedupes per program-year; settlement posts through `advanced-systems.ts`.
- **Effective:** payment derives from state credits, not caller price; clawback debits reversals; unsettled verified value books once.
- **Observable/recoverable:** market status and alerts expose deadlines; cancellations non-destructive with priced clawback.
- **Settled/durable:** unique records; expiry sweep avoids double credit; invariants bound advanced-systems state.
- **Repeatable/economical:** a second season re-enrolls without carrying payment forward. Cross-program evidence distinctness and recency remain open under F101-01/F101-02 (cross-lens).
- No prompt-specific finding added here.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
