# Verification record: `eco-water-quality`

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/catalog/data/ecosystem-markets/programs.json:22-38`
- `src/farmbench/engine/ecosystem-markets.ts` (`ecosystemShortTermProgram` `:68`; `ecosystemPracticeEligible` `:107`; `ecosystemCreditUnits` `:129`; `ecosystemEnrollmentRecord` `:152`; `ecosystemStackingConflict` `:288`; `ecosystemEnrollmentDuplicate` `:302`; `ecosystemEnrollmentRecordForSeason` `:465`; `verifyEcosystemCreditsForYear` `:478`; `verifyEcosystemCreditsFromState` `:557`; `expireEcosystemRecordsForState` `:723`; `ecosystemCreditPaymentCents` `:810`; `ecosystemNavCents` `:821`; `ecosystemPermanenceClawback` `:833`)
- `src/farmbench/tools/registry/advanced-systems.ts` (`enroll_ecosystem_market` `:1992`; `verify_ecosystem_credits` `:2124`; `settle_ecosystem_credits` `:2206`)
- `src/farmbench/tools/registry/programs.ts` (`enroll_ecosystem_market_season` `:1512`; `cancel_ecosystem_enrollment` `:1692`)
- `src/farmbench/engine/state/invariants-advanced-systems.ts:910-965`
- `src/farmbench/engine/scoring.ts:279-300`

## Limits

- No 365-day run proves repeatability; economics are a projection from published rates.
- The dispatcher path was traced by symbol, not exercised.
