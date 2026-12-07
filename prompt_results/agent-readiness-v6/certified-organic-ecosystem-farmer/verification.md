# Verification - certified-organic + ecosystem-services farmer

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime behaviour: **not re-probed**. Evidence is source-derived only.

## What was verified

- `createCertificationApplication`, `certificationDaysRemaining`, `certificationUnreachableThisRun`, `certificationRecordsComplete`, `auditCertificationsNight`, `resolveCertificationSale` exist and are wired (`src/farmbench/engine/certifications.ts`).
- `auditCertificationsNight` is called from `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:147`), which is called from `finance-system.ts:195`.
- `recordCompletedWorkOrder` is called from `src/farmbench/engine/scheduler/index.ts:2345`; `withAutoRecordedWorkOrders` from `src/farmbench/tools/registry/scheduler.ts:1118`.
- All six `resolveCertificationSale` call sites pass `saleUnits`.
- Ecosystem verify is state-bound (`ecosystem-markets.ts:498-578`); Night expiry/settlement is called from `compliance.ts:321`.
- `postFsaArcPlc` is called from `settlementSweepsNight` (`lending-night.ts:142`); `crpRentalNight` from `finance-system.ts:189`.
- The `organic` catalog transition is 3 years, so the 18% premium is arithmetically unreachable in 365 days; `organic_transitional` is 0 years / 9%.

## What was not verified

- No fixed-seed 365-day run, dispatcher probe, `bun test`, check chain, model provider or lat CLI was run.
- Runtime success of any handler, actual seeded audit outcomes, and persona profitability were not observed.
- CRP/FSA actual payment amounts depend on opening state and market prices, which were not re-probed.

## rg queries used

- `export function (verifyEcosystemCreditsFromState|ecosystemCreditPaymentCents|...|ecosystemNavCents)`
- `export function (postFsaArcPlc|fsaEligibility|programStackingConflict|allocateExtendedPrograms|crpEnrollmentEffects|fsaElectionDayFor|settlementSweepsNight|crpRentalNight)`
- `auditCertificationsNight|recordCompletedWorkOrder`
- `withAutoRecordedWorkOrders|autoLoggedEntries|loggedActionsFor|recordsDue|operationsLogCoverage`
- `resolveCertificationSale` and `saleUnits` in `src/farmbench/tools`

## Evidence summary

| Claim | Class |
|-------|-------|
| Organic 3-year transition exceeds horizon | source-verified (arithmetic) |
| Certification tools/records/audit are wired | source-verified |
| Sale premium parity across outlets | source-verified |
| Ecosystem evidence is state-bound | source-verified |
| FSA/CRP Night settlement is wired | source-verified |
| Persona profitability | not established |
