# Stage 4 — Verification

**Verdict: Works.** Verification is evidence-backed, year-scoped and state-derived; paper-only enrollment is rejected.

**Design intent.** `lat.md/validity.md` expects claims checked against practice; the prompt asks whether credits require real stewardship.

**Source-verified trace (S).**
- `engine/ecosystem-markets.ts#verifyEcosystemCredits` (`:247-284`): requires `practiceVerified` and `ecosystemEvidenceValid(evidence, record)`, otherwise sets `status:'rejected', creditsIssued:0`.
- `#verifyEcosystemCreditsForYear` (`:300-329`): evidence mandatory, one verification per crop year (`lastVerificationYearIndex` guard at `:306-308`), issues only that year's credits.
- `#verifyEcosystemCreditsFromState` (`:336-...`): `ecosystemEvidenceValid(evidence, record, state)` resolves a real field and matches agent-filed operations (`loggedActions`) via `ecosystemFieldPracticeEligible`; returns `accepted`/`reasons`. Live caller `tools/registry/advanced-systems.ts#verify_ecosystem_credits:1557-1588` writes the returned verified/rejected record.
- Shared evidence helpers come from `engine/verification.ts#evaluatePracticeEvidence` / `#verificationEvidenceForState` (`:8-10`), so verification is not a private scoring rule.

**Runtime probe (R).** Not run (stateful); evidence-gating chain source-verified.

**What works / gaps.** Real anti-greenwashing: a bare enrollment with no logged practice is rejected. Gap: `loggedActions` are supplied as strings by the agent (`advanced-systems.ts:1552-1556`); validity depends on the engine matching them to persisted field operations, so a plausible-sounding fake label is rejected only if the matcher is strict.

**Fix.** Publish the accepted action-label vocabulary in the verification tool result when rejected (Low: `tools/registry/advanced-systems.ts:1557`, `engine/ecosystem-markets.ts#ecosystemEvidenceValid`).
