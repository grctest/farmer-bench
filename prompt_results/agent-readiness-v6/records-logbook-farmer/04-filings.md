# Stage 4 - Filings

## Scope

`file_report`, `get_nmp_status`, `get_mmp_status` and `get_upcoming_obligations`:
requirement discovery, current-clock filing, lateness penalties, annual revisions,
MMP deadline sweeps and once-only Night charges.

## Trace

- **Requirement table.** `COMPLIANCE_FILING_REQUIREMENTS`
  (`engine/compliance-system.ts:53-125`) publishes eight obligations with due days,
  daily penalties, caps, reputation hits and missed outcomes.
  `evaluateComplianceFiling` (`:181-209`) computes `upcoming/on_time/late/missing`
  and `compliancePenaltyCents` (`:5-11`) is `min(cap, max(0, daysLate) * daily)`.
- **Filing.** `file_report` (`tools/registry/compliance.ts:463`) handles NMP,
  annual nitrogen records, MMP and named requirements. The named path records
  `filed:<id>:<day>` and optional `applied:<id>:<day>` from the clock, never a
  caller day (`:500-549`).
- **Night sweep.** `sweepComplianceFilings` (`engine/compliance.ts:247-380`) posts
  the penalty and reputation hit once per requirement/year marker, skips property
  tax installments (owned by the property-tax Night path), and waives under force
  majeure.
- **Annual audit.** `auditComplianceFilings` (`:409-493`) runs from day 330
  (`FILING_AUDIT_DAY`) and re-checks the annual nitrogen snapshot against history.
- **MMP.** `sweepMmpDeadlines` (`:559+`) charges 10% of the annual fee, capped at
  45,000c, once per overdue year after a 30-day grace
  (`MMP_ANNUAL_UPDATE_GRACE_DAYS`, `MMP_LATE_PENALTY_PCT`,
  `MMP_LATE_PENALTY_CAP_CENTS`), and flags construction review.
- **Readouts.** `get_nmp_status` (`compliance.ts:618`) and `get_mmp_status`
  (`:697`) are read-only; `get_upcoming_obligations` publishes deadlines.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `file_report` | compliance entry, `M/A/E` | compliance handler | records filed/applied markers, NMP/MMP/nitrogen records | penalty posted by Night sweep | `programsState.applications[]`, `extendedSystems.compliance` | evaluation returned in response | Night posts fines/cash | `src/farmbench/tools/registry/compliance.ts`; `src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling` | source-verified | Exposed pass; Effective partial |
| Night compliance sweep | finance Night path | `sweepComplianceFilings` | posts penalty + reputation once | Night | markers `missing:`/`compliance_penalized:` | `COMPLIANCE_PENALTY` notice | fines/cash | `src/farmbench/engine/compliance.ts#sweepComplianceFilings` | source-verified | Executed pass; Effective partial |
| annual filing audit | Night, day >= 330 | `auditComplianceFilings` | posts audit finding penalty + reputation | Night | `compliance_audited:<year>` | `COMPLIANCE_AUDIT_FINDING` | fines/cash | `src/farmbench/engine/compliance.ts#auditComplianceFilings` | source-verified | Executed pass |
| MMP sweep | Night | `sweepMmpDeadlines` | posts penalty once per due year | Night | `mmp_penalized:<year>` | `MMP_ANNUAL_UPDATE_LATE` | fines/cash | `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` | source-verified | Executed pass |

## Gate assessment

- **Exposed/Reachable:** pass - the filing and status tools are registered and the
  readouts expose applicability.
- **Executed:** pass for fixed-deadline requirements and MMP; the Night sweeps are
  live and once-keyed.
- **Effective:** partial:
  - **FS38-H1:** a `movement_records` filing that is never filed is never
    penalized. The requirement is dynamic (`dueDaysAfterApplication: 0`), and for a
    missing filing `sweepComplianceFilings` passes `filedDay = null` as the
    application day; `scheduledComplianceDueDay` throws, the sweep records a
    fallback warning and continues (`compliance.ts:270-295`). Filing late costs up
    to 150,000c; never filing costs nothing.
  - **FS38-M2:** `application_records` has neither `dueDay` nor
    `dueDaysAfterApplication`, so the sweep always skips it
    (`compliance.ts:272`). Its advertised 5,000c/day, 100,000c cap can never post
    from this schedule; the separate annual-snapshot audit at day 330 is the only
    enforcement.
  - **FS38-M3:** re-filing is not idempotent. `complianceFiledDay` returns the
    maximum filed day (`compliance.ts:179-198`), so filing an already-filed report
    again after the deadline turns an on-time filing into a late one and the sweep
    posts the late penalty.
- **Observable and recoverable:** pass - status tools and obligation deadlines are
  readable; force majeure is a waiver path.
- **Settled and durable:** pass - markers prevent duplicate penalties; property tax
  is deliberately delegated.
