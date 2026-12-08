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

## Enhancement pass

Re-verified against current `src/farmbench` (read/grep only; no bash, no test run, no dispatcher, no model provider, no lat CLI):

- F09-01 **confirmed**: `organic` is still 3 years / 18% (`certifications.json:8-10`), `certificationUnreachableThisRun` still `transition_years*365 > 365 - clock.day` (`certifications.ts:176-181`), `organic_transitional` still 0/9 (`certifications.json:37-40`).
- F09-02 **confirmed**: corroboration still compares `order.dueDay`/`dueYearIndex` to the evidence date (`certifications.ts:496-502`); `WorkOrderState` does carry optional completion fields (`state/advanced-systems-state.ts:111-114`), so the proposed fix is implementable.
- NEW-01 **added**: the cancel handler's `yearsHeld` (`programs.ts:1208-1211`) omits the `clock.day < startedDay` adjustment used by `ecosystemYearsHeld` (`ecosystem-markets.ts:825-833`), so the permanence clawback charged can differ from the one previewed.
- NEW-02 **added**: `cancel_ecosystem_enrollment` reports `cancelled: true` even when `ecosystemPermanenceClawback` returns `status: 'verified'` and the record is left verified (`programs.ts:1212-1284`, `ecosystem-markets.ts:600-620,807-810`).
- Resolved notes re-checked and unchanged: `auditCertificationsNight` caller (`lending-night.ts:147`), `recordCompletedWorkOrder` caller (`scheduler/index.ts:2345`), state-bound ecosystem evidence (`ecosystem-markets.ts:498-578`).
- The prompt's stale note about `pollinator_friendly` values does not affect this report; the current catalog has it at 0 years / 6% (`certifications.json:112-131`).

Grep/read queries used: `certificationUnreachableThisRun`; `certificationEvidenceCorroborated`;
`transition_years`; `resolveCertificationSale`; `ecosystemPendingClawbackCents`;
`cancelEcosystemEnrollmentRecord`; `permanenceYears`; `clampEcosystemPercentage`;
`auditCertificationsNight|recordCompletedWorkOrder`; direct reads of
`certifications.json`, `certifications.ts` (unreachable/evidence/records-complete),
`programs.ts` (cancel handler) and `ecosystem-markets.ts` (settlement/clawback).

Evidence classes: every enhancement-pass claim is **source-verified**; no runtime
evidence was produced. Counts: 2 confirmed / 0 corrected / 0 invalidated / 2 new.
