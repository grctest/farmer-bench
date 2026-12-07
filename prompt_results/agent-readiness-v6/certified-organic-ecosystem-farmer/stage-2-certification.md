# Stage 2 - Certification

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | single `apply_certification` entry, `certification.ts:81` | source-verified |
| Reachable | Pass with caveat | state-gated on acreage/practice (`certifications.ts:376-453`); multi-year organic returns `CONFIRM_REQUIRED` (`certification.ts:157-177`) | source-verified |
| Executed | Pass | `createCertificationApplication` + fee ledger posting (`certification.ts:151-225`) | source-verified |
| Effective | Partial | `certificationStatus`/`certificationPremiumPct` consume persisted state (`certifications.ts:69-95,223-266`) | source-verified |
| Observable/recoverable | Pass | `get_certifications` days remaining, unreachable flag, audit schedule | source-verified |
| Settled/durable | Pass | application persisted under `extendedSystems.certifications`; fee posted to `marketing`/`cash` | source-verified |
| Repeatable | Partial | only `organic_transitional` (0-year) can pay in one season | source-verified |

## Trace

- **Tool/schema:** `apply_certification` accepts `certification|certificationId|certification_id|program`, `acres`, `confirm`, `answers`, `notes` (`certification.ts:87-100`).
- **Registration/availability:** phase `M/A/E`; `ALREADY_ENROLLED` guard for a non-expired application (`certification.ts:120-134`).
- **Handler:** `certificationToolEntries[0]`.
- **Engine mutation:** `createCertificationApplication` (`certifications.ts:778-815`) computes `certifiedAt` from `transition_years * 365`; fee charged through `postLedgerEntry`.
- **Scheduler/Night:** `auditCertificationsNight` (`certifications.ts:674`) is called by `settlementSweepsNight` (`engine/finance/lending-night.ts:147`), itself invoked from `finance-system.ts:195`.
- **Persisted state/invariants:** `CertificationApplicationState` with records, suspension fields; read by `certificationStatusFromState`.
- **Observation/alert:** `CERTIFICATION_PREMIUM_WITHHELD` notice (`certifications.ts:1095-1110`); audit suspension visible in `get_certifications`.
- **Ledger/NAV:** fee debit `marketing`, credit `cash` (`certification.ts:193-209`).
- **Source symbols:** `src/farmbench/engine/certifications.ts#createCertificationApplication`, `#certificationDaysRemaining`, `#certificationUnreachableThisRun`, `#auditCertificationsNight`.
- **Evidence class:** source-verified.

## Arithmetic

- `organic` catalog `transition_years: 3` (`catalog/data/certifications/certifications.json:8`); `certificationUnreachableThisRun` is true because `3*365 > 365 - day` for every day (`certifications.ts:180`). The 18% premium is carryover-only within one run.
- `organic_transitional` has `transition_years: 0`, `premium_pct: 9`, `annual_record_requirement: 2` (`certifications.json:37-41`), so it is certified on enrolment.

The certification stage is **partially functional**: the one-season profile works, the multi-year organic profile cannot pay inside this horizon (F09-01).
