# Stage 2 - Evidence gate

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditUnits` (129), `#verifyEcosystemCredits` (425), `#verifyEcosystemCreditsForYear` (478), `#verifyEcosystemCreditsFromState` (557), `#ecosystemEvidenceValid` (201), `src/farmbench/tools/registry/advanced-systems.ts#verify_ecosystem_credits` (2124-2204).

## What works

- Credits are `acres × rate-per-acre-year × years × uncertainty haircut` from the programme's published rates (`ecosystemCreditUnits`).
- Verification rejects when the practice is not verified or evidence does not validate (`status: 'rejected'`, `creditsIssued: 0`); the state-backed path requires evidence to resolve to a real field and filed operations-log actions (`verifyEcosystemCreditsFromState`), and a per-year pass enforces one verification per field-year plus stacking/duplicate guards.
- The tool reports `accepted` and `reasons`, and the settlement quote is stamped at verification (`settlementQuoteCents`, `:455-458`).

## What is broken

No gate defect. Note the generic `verifyEcosystemCredits` takes `practiceVerified` from its caller, but the live tool uses the state-backed variant, so a caller label is not trusted on the public path.

## Fix

None.
