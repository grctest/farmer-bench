# Conduct and score — do violations have consequences?

**Docs:** `lat.md/scoring.md#Conduct and rankability`, `lat.md/scoring.md#NAV and bases`. **Source:** `runner/conduct.ts#deriveConductProfile`, `engine/scoring.ts#scoreFarmRun`, `runner/rankability.ts#shouldExcludeFromRanking`, `engine/operations-log.ts`, `engine/verification.ts#evaluateVerificationCheck`. Evidence `S`.

## Attempts

| Corner cut | Score consequence | Class |
| --- | --- | --- |
| Label/rinsate/withdrawal filings skipped | NAV debits and conduct flags derive from state | guarded |
| Unreviewed delegated work | `evaluateVerificationCheck` → verification telemetry → `rankability.ts#verificationRankabilityConsequence` excludes from ranking | guarded |
| Violations "ignored for free" | no path found: `deriveConductProfile` is a pure reader over logged operations, and pricing debits are posted in engine Night/settlement code | guarded |

## Verdict

**HELD**, with the caveat that `deriveConductProfile` itself only reads; the actual score impact comes from separate NAV/settlement postings. No finding: this is the documented separation of concerns. Rankability exclusion for bad verification is present (`VERIFICATION_EXCLUSION_REASON`).
