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

## Enhancement pass

Re-verified every finding against current `src/farmbench`:

- Confirmed: L1 (`scoring.ts:616,698,748`, total `:700-722`), L2
  (`land-enterprises.ts:220-227,426-429,483-489`), L3 (`:492-500`), L4
  (`:71,80,104,218`, no reader), L5 (`:247-263` plus the four
  `enterpriseUse`-only gates), L6 (`invariants-extra.ts:1644-1673`), L7
  (`:15-28,274-279`).
- Corrected: none.
- Invalidated: none.
- New: NEW-01 (unprorated annual payment for a late enrollment, High),
  NEW-02 (hunting-lease acres reported as uncroppable in status, Medium).
- Stage document corrected: stage 3 pointed the residual at L6 instead of L5.

What could not be re-verified: runtime behaviour (no dispatcher probe
authorized), persona economics (no 365-day run), and whether the NAV
reconciliation is consumed by any downstream score card beyond
`registry/observability.ts:1379,1389`.

Queries used (grep over `src/farmbench`): `landEnterprise|LAND_ENTERPRISE`,
`paymentDueDay|paymentAuthority`, `enterpriseUse`,
`croppingFractionForField|croppingAcresForLandEnterprise|croppingAcresZoneIds`,
plus direct reads of `engine/land-enterprises.ts`, `engine/scoring.ts`,
`engine/agronomy.ts`, `engine/zone-fanout.ts`, `engine/animal-enterprises.ts`,
`engine/perennial-blocks.ts`, `tools/registry-work-order-planting.ts`,
`tools/registry/land-enterprises.ts`, `engine/state/invariants-extra.ts`.

Evidence classes: all enhancement claims are source-verified; no
committed-artifact, runtime-probed or historical claim was added.
Setup for any future probe: seed 42, current ruleset, "standard diversified
farm", 365 days (runtime not re-probed here).
