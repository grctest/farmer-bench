# Stage 2 - Evidence gate: do `ecosystemCreditUnits` and `verifyEcosystemCredits` actually gate issuance?

## Intended

Credits should issue only when the practice is verified and the evidence binds to the field and to filed operations.

## Source

- `ecosystemCreditUnits` (`ecosystem-markets.ts:129-149`) = acres x contract years x per-kind rate (0.35 carbon, 12 water-quality, 1 biodiversity, 8 nitrogen), reduced by measurement uncertainty, rounded to 0.001.
- `ecosystemEvidenceValid` (`:201-227`) requires a field id, non-empty logged actions, matching practice, a real field with enough acres, and each action present in `operationsLog` entries with `filedByAgent` and matching `targetId`.
- `verifyEcosystemCredits` (`:369-406`) rejects when `practiceVerified` is false or supplied evidence is invalid; otherwise issues credits and stores `settlementQuoteCents`.
- `verifyEcosystemCreditsForYear` (`:422-494`) adds one-verification-per-year, stacking-conflict, soil-test and imagery evidence (with a 5% advisory uncertainty when imagery is missing).
- `verifyEcosystemCreditsFromState` (`:501-579`) is the integrity path used by the live tool `verify_ecosystem_credits` (`advanced-systems.ts:2052-2130`): state-backed evidence, field/practice eligibility, stacking conflict, then the one-year helper.

## Assessment

Works. The live tool calls the state-backed path, so evidence genuinely gates issuance; a failed claim returns `REJECTED` with reasons and zero credits. No finding.

Runtime: not re-probed.
