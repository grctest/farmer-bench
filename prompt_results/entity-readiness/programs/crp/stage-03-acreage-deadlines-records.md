# Stage 3 — Acreage, deadlines and records (CRP)

**Bottom line: PARTIAL (CR-02).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | FAIL for prompt expectation | `enroll_crp` exposes no `filedAcres`, report day or deadline argument (`leases.ts:1640-1646`); `apply_grant` redirect discloses eligible parcels only (`programs.ts:278-289`). |
| Reachable | N/A | No CRP acreage-report tool exists; the general `file_acreage_report` tool writes ARC/PLC keys consumed by `filedAcreageFor` (`programs.ts:814-831`). |
| Executed | FAIL | `enroll_crp` does not call `fsaEligibility`, `acreageReportTimely` or `acreageSpotCheck` (`leases.ts:1640-1747`). |
| Effective | PARTIAL | `crpRentalNight` checks planted-cover breach (`transfers-night.ts:317-320`) and enforces the calibrated cap (`:303,380-385`) — this is a cover-use gate, not an acreage-timeliness gate. |
| Observable | PARTIAL | `get_programs` publishes `paymentDay` for enrolled parcels (`observe.ts:1362-1369`) but no day-30/137 CRP deadline. |
| Settled | PASS | Once-guard at `transfers-night.ts:294-295`. |
| Repeatable | NOT PROBED | — |

**Constants are live but on a different entity** (source-verified): `FSA_ENROLMENT_DEADLINE_DAY=30`, `FSA_ACREAGE_REPORT_DEADLINE_DAY=137`, `FSA_PAYMENT_DAY=215` (`engine/programs.ts:118-123`), `FSA_ACREAGE_SPOT_TOLERANCE_PCT=5` (`:674`), `fsaEligibility` (`:168-200`), `acreageReportTimely` (`:802-811`), `acreageSpotCheck` (`:1399-1447`). Their live callers are `tools/registry/programs.ts:663` (ARC/PLC election), `engine/programs.ts:1241-1266` (ARC/PLC Night) and `observe.ts:1292` (read-out). None is reachable from CRP enrollment or `crpRentalNight`.

**Finding CR-02** records the exact fix and both regression scenarios. Do not claim a missed-deadline rejection path exists for CRP in current source.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **acreage deadlines records**, the current source is partially functional: `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`. The open item on this stage is CR-01 (Enrollment quote uses a provisional rate, not the calibrated Night rate) CR-02 (No FSA-style acreage/deadline gates on CRP enrollment) CR-03 (Unknown catalog parcel passes the eligibility feature gate) CR-04 (CRP read-out is conditional and omits the once-guard). No runtime provider or full test suite was run.
