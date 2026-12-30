# Certifications and programs

## Scope

Certification transition clocks, annual audit draws, per-year record completeness, FSA acreage-report / payment timing, and related compliance deadlines across crop years.

Docs: `lat.md/compliance-trade.md#Compliance and trade integrity#Certifications`, `lat.md/compliance-trade.md#Compliance and trade integrity#Finance, certification and program authority`, `lat.md/land-water.md#Land, leases, and water#Leases`.

Source: `src/farmbench/engine/certifications.ts#certificationStatus`, `src/farmbench/engine/certifications.ts#certificationStatusFromState`, `src/farmbench/engine/certifications.ts#certificationDaysRemaining`, `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun`, `src/farmbench/engine/certifications.ts#certificationRecordsComplete`, `src/farmbench/engine/certifications.ts#auditCertificationsNight`, `src/farmbench/tools/registry/certification.ts`, `src/farmbench/engine/programs.ts#fsaProgramYearIndexFor`, `src/farmbench/engine/programs.ts#postFsaArcPlc`, `src/farmbench/engine/programs.ts#fsaReceivableValuation`, `src/farmbench/engine/compliance.ts#sweepComplianceFilings`, `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`.

## What persisted / what reset

| Behaviour | Result | Evidence |
|---|---|---|
| Certification clock | `certificationOrdinal` = `yearIndex*365 + day`; `certificationStatus` uses `startedAt` + `transition_years*365` | `source-verified`, `runtime-probed` |
| Transition completion | 1-year transition started `0/100` was `applying` with `daysRemaining = 365`; at `1/100` status was `certified` | `runtime-probed` |
| Per-year record requirement | `certificationRecordsComplete` loops `application.startedAt.yearIndex` through `clock.yearIndex`, so each certified year needs its own records | `source-verified` |
| Audit draws | `certificationAuditDecision` / `auditCertificationsNight` stamp year-scoped markers (`certification_audited:<id>:<yearIndex>`) so a decision cannot re-roll across years | `source-verified` |
| FSA filing keys | `acreage_report:<yearIndex>:<crop>:<acres>[:<filedDay>]`; `fsaProgramYearIndexFor` opens signup for `yearIndex + 1` during the signup window | `source-verified` |
| FSA payment | `postFsaArcPlc` fires on day 215 and is keyed by `fsa_paid:<yearIndex>:<crop>`; eligibility and acreage evidence are year-indexed | `source-verified` |
| FSA receivable valuation | `fsaReceivableValuation` uses `paymentYearIndex` and the current year/day | `source-verified` |
| Certification reachability gate | `certificationUnreachableThisRun` returns `transition_years*365 > 365 - clock.day` and never reads the run horizon; a 1-year transition starting `0/100` is reported unreachable in a 2-year run | `source-verified`, `runtime-probed` |
| Compliance filing lateness | `sweepComplianceFilings` skips a missing obligation when `clock.day <= dueDay`; an unfiled year-0 obligation stops accruing at the year boundary | `source-verified` |
| Labour filing lateness | `fileLabourFiling` and `advanceLabourComplianceNight` compute `lateDays = max(0, clock.day - dueDay)` with no year term | `source-verified` |

## Findings for this area

- **High — certification reachability is hard-coded to a 365-day run.** The tool returns `CONFIRM_REQUIRED` and reports `unreachableThisRun`/`premiumCarryoverOnly` against the current year remainder, even when `--days 730` or `runScriptedFarmYears(seed, 2+)` can complete the transition. Fix is F2 in [findings-and-fixes.md](findings-and-fixes.md).
- **Medium — annual compliance penalties reset at the crop-year boundary.** `sweepComplianceFilings` and `labour-compliance.ts` use day-of-year rather than an absolute due day; a missed year-0 filing stops accruing/alerting in year 1 until re-filed. Fix is F8 in [findings-and-fixes.md](findings-and-fixes.md).
- **Status itself is sound:** the stored/derived certification status, audit markers, record requirements, and FSA payment keys carry correctly across years.

## Runtime status

- `bun test tests/unit/engine/wave-i-certifications-programs.test.ts` — 10 pass, 2 fail; both failures are unrelated to multi-year continuity (ARC/PLC stacking conflict expectation, EQIP practice-before-approval expectation). See [verification.md](verification.md).
- `bun /tmp/multiyear_probe.ts` — certification status and reachability output recorded in [verification.md](verification.md).
