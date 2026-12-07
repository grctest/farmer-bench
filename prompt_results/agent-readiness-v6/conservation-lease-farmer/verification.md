# Verification - conservation-lease farmer

## What verified

- `LAND_ENTERPRISES`, `publishedLandEnterpriseBands`,
  `enrollLandEnterprise`, `honourLandEnterpriseDuty`,
  `terminateLandEnterprise`, `sweepExpiredLandEnterprises`,
  `advanceLandEnterpriseNight`, `landEnterpriseAlerts`,
  `landEnterpriseStatusView`, `landEnterpriseNavBucket`
  (`src/farmbench/engine/land-enterprises.ts`).
- Tool entries and phases (`src/farmbench/tools/registry/land-enterprises.ts`).
- Night caller `advanceLandEnterpriseNight` (`src/farmbench/engine/events.ts:1228`).
- Cropping gates `croppingAcresForLandEnterprise` in
  `agronomy.ts:1188-1206` and `zone-fanout.ts:40-61`.
- NAV assembly `landEnterpriseReceivable` (`src/farmbench/engine/scoring.ts:698`,
  `:700-722`).
- Invariant `assertLandEnterpriseState`
  (`src/farmbench/engine/state/invariants-extra.ts:1644`).

## What did not verify

- No runtime dispatcher probe; no `bun test`, check chain or model provider.
- Economic viability over 365 days.

## rg queries used

- `landEnterprise|landEnterpriseReceivable|enrolledAcres|enterpriseUse|croppingAcresForLandEnterprise|paymentDueDay`
- `advanceLandEnterpriseNight|sweepExpiredLandEnterprises|landEnterpriseStatusView`
- `landEnterpriseReceivable|landEnterpriseNavBucket|assembleNav`

## Evidence summary

| Claim | Class |
| --- | --- |
| Enrollment posts payment once and persists | source-verified |
| Partial acres excluded from crop orders | source-verified |
| Duty breach detected at Night | source-verified |
| NAV bucket not in total | source-verified |
| Clawback cash-capped | source-verified |
| Persona profitability | not verifiable |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime "not re-probed".
