# Stage 3 - Acreage, deadlines and records (`crp`)

Which deadline mechanics actually bind CRP. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Enrolment deadline (day 30) | **not applied to CRP**; no signup window check in `enroll_crp` | `leases.ts:2139-2274`; the day-30 deadline is ARC/PLC-only (`registry/programs.ts:1185-1205`) | source-verified |
| Acreage-report day 137 | enforced at enrolment (a timely current-year report must exist) and at filing | `leases.ts:2187-2203`; `registry/finance.ts#file_acreage_report` (`:1858-1875`) | source-verified |
| Payment day 215 | **not the CRP payment day**; CRP pays on the October sweep, day 275, with legacy day 200 | `calibrated-finance.ts#crpPaymentDay` (`:397-400`); `transfers-night.ts:328-330` | source-verified |
| Spot tolerance 5% | **not applied to CRP**; it is an ARC/PLC gate | `programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT` (`:896`), used only in `postFsaArcPlc`/`fsaPaymentReadout` | source-verified |
| Late/missing acreage compliance cost | 2,500c/day capped at 75,000c, reputation -2, outcome `coverage_reduced_or_voided` | `compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` (`:53-63`); `compliance.ts#sweepComplianceFilings` (`:316-441`) | source-verified |
| Non-destructive deadline rejection | `file_acreage_report` returns `DEADLINE_PASSED` with `reason: ACREAGE_REPORT_LATE`, state unchanged | `registry/finance.ts:1858-1875` | source-verified |
| Records written | `crp:<parcelId>`, `crp_paid:<year>` (funds), `CRP_COVER` lease restriction, `acreage_report:` keys | `leases.ts:2234-2265`; `transfers-night.ts:361-362`, `:500-510`; `programs.ts#crpPaidKey` (`:247-252`) | source-verified |
| Records cleared | `unenroll_crp` and land sale remove the CRP key and restriction | `leases.ts:2281-2330`, `:1204-1225` | source-verified |

## Trace

CRP has a much narrower deadline surface than ARC/PLC. There is no election
deadline and no signup window: an agent can enroll on any `M/A/E` day of the
year. The only deadline that binds is the acreage report: `enroll_crp` refuses
without a timely current-year report, and `file_acreage_report` refuses after
day 137 unless one already exists. A missed report therefore has a specific,
non-destructive tool path (`DEADLINE_PASSED` with `ACREAGE_REPORT_LATE`) plus a
sized Night compliance penalty.

The payment day is not the FSA day 215: CRP pays on day 275 (October, the
calibrated month) and still accepts legacy day 200. The 5% spot-check tolerance
is an ARC/PLC gate and has no CRP analogue - CRP has no filed-versus-planted
check at all, only the timely-report gate and the planted-cover breach at
payment.

Records are flat application strings plus, for leased parcels, a lease
conservation restriction. No contract id, start day or end day is recorded.

## Gate classification

- **Executed: pass** - the timely-report gate runs in the real handler.
- **Effective: pass for the acreage gate** - the report must exist and be timely.
- **Observable: pass with note** - the late path is specific; there is no CRP
  alert before enrolment.
