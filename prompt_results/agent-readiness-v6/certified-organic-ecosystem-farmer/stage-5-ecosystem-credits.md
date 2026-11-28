# Stage 5 — Ecosystem credits

**Verdict:** Fully functional at the settlement layer. Enrollment, state-backed verification, one-time payment, clawback, expiry and NAV carry are wired; evidence-authority defects are tracked under the narrower ecosystem-credit prompt (F101).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Enroll/verify/settle tools | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries:1385,1514,1596`; `programs.ts#programsToolEntries` (`enroll_ecosystem_market_season` :776) | source-verified | pass |
| State-backed verification | `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState:336`, `#ecosystemEvidenceValid:174` | source-verified | pass |
| Payment / NAV / clawback | `ecosystem-markets.ts#ecosystemCreditPaymentCents:563`, `#ecosystemNavCents:574`, `#ecosystemPendingClawbackCents:638`, `#expireEcosystemRecordsForState:477` | source-verified | pass |
| Enrollment eligibility | `ecosystem-markets.ts#ecosystemPracticeEligible:89`, `#ecosystemEnrollmentRecord:134` | source-verified | pass |

## Complete trace

- **Exposed:** annual and season enrollment names both registered; no shadowing found by direct grep.
- **Reachable:** enrollment requires eligible crop/practice, acres and registry fee; verification requires a real field and agent-filed evidence.
- **Executed:** live verify tool calls `verifyEcosystemCreditsFromState`; `verifyEcosystemCreditsForYear` dedupes per program-year; settlement posts through `advanced-systems.ts:1627`.
- **Effective:** `ecosystemCreditPaymentCents` derives payment from state credits, not caller price; clawback debits reversals; `ecosystemCreditsNavCents` books unsettled verified value once.
- **Observable/recoverable:** market status and alerts expose deadlines; cancellations are non-destructive with a priced clawback.
- **Settled/durable:** unique records; expiry sweep avoids double credit; invariants bound advanced-systems state (`assertAdvancedSystemsState:212`).
- **Repeatable/economical:** a second season re-enrolls without carrying payment forward. Evidence-recency and cross-program distinctness remain open in F101-01/F101-02 (cross-lens, source-verified).
- No prompt-specific finding added here.
