# Stage 4 — Verification

**Verdict: works.** Verification is evidence-backed, year-scoped and state-derived; paper-only enrollment is rejected. **[source-verified]**

**Design intent.** `lat.md/validity.md` expects claims checked against practice; the prompt asks whether credits require real stewardship.

**Current source trace.**
- `ecosystem-markets.ts#verifyEcosystemCredits:247-284` requires `practiceVerified` and `ecosystemEvidenceValid(evidence, record)`, otherwise sets `status:'rejected', creditsIssued:0`.
- `#verifyEcosystemCreditsForYear:300-329` requires evidence, allows one verification per crop year (`lastVerificationYearIndex` guard at 306-308) and issues only that year's credits.
- `#verifyEcosystemCreditsFromState:336-388` resolves a real field and matches agent-filed `loggedActions` via `ecosystemFieldPracticeEligible`, returning `accepted`/`reasons`. Live caller: `tools/registry/advanced-systems.ts:1557`, which writes the returned record. The season single-year base is used at :374-382. **[source-verified]**

**Runtime probe.** Not run (stateful); evidence-gating chain source-verified.

**What works / gaps.** Real anti-greenwashing: a bare enrollment with no logged practice is rejected. Gap: `loggedActions` are agent-supplied strings (`advanced-systems.ts` ~1552-1556); on rejection the result carries `reasons:['invalid_evidence']` but not the accepted vocabulary. **[source-verified]**

**Fix (Low).** Echo accepted action labels from `ecosystemEvidenceValid` in the verification tool result.
