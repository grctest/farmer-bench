# Stage 7 — Safety/compliance analogue: conservation restrictions and clawbacks

**Verdict: Partial (Medium LL-08).** A CRP restriction written onto a leased parcel is a real constraint with a ledger clawback and published consequences; a tenant can, however, clear the restriction via `unenroll_crp` without paying the clawback or losing standing.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `enroll_crp` / `unenroll_crp` (`leases.ts:2119-2303`), `get_programs`, `get_lease_status`, `get_land_enterprise_status` (separate enterprise seam). |
| Reachable | Pass | `enroll_crp` requires an owned parcel or a leased parcel with an active lease and a timely acreage report; otherwise `VALIDATION_ERROR`/`MISSING_ACREAGE_REPORT`. |
| Executed | Pass | `crpRentalNight` detects a non-conforming stand and calls `applyLeaseClawback` (`transfers-night.ts:338-382`); `recordViolation` flags planting on CRP ground (`registry-work-order-planting.ts:897-909`). |
| Effective | Pass | Clawback posts `fines` debit with `cash`/`accounts_payable` credit once per lease-year; CRP rental is withheld and the parcel unenrolled. |
| Observable and recoverable | Pass | `LEASE_CLARITY_BREACH` notice with enabling tool, `crp_rental` deadline, `get_program_status`; late notice carries a concrete consequence. |
| Settled and durable | Partial | Clawback marker `lease_clawback:<id>:<year>` persists; but `unenroll_crp` clears the restriction before the sweep with no charge (LL-08). |
| Repeatable and economical | Pass | Once key prevents a second charge in the same year; bounded $250 clawback; no cash mint. |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Restriction is real on field operations | `enroll_crp` writes `conservationRestriction {code:'CRP_COVER', noticeDay:185, clawbackCents:25000}` (`leases.ts:2224-2242`); planting on a CRP parcel is recorded as `crp_planting` violation (`registry-work-order-planting.ts:901-909`) | source-verified |
| Breach triggers ledger clawback, not just a notice | `applyLeaseClawback` posts balanced `postLedgerEntry` (`lease-engine.ts:1751-1780`) | source-verified |
| Notice and renewal dates published | `lease_notice` / `lease_renewal` deadlines (`observe-alerts.ts:783-800`), `get_lease_status` notice status (`leases.ts:1928-1949`) | source-verified |
| Missed notice has consequence | `MISSED_NOTICE_RENT_UPLIFT_PCT = 5` applied to renewed rent (`lease-engine.ts:1630-1636`) with a named recovery tool in the notice | source-verified |
| Obligations persist across ticks/year | `lease_clawback` marker + `programsState.applications`, checked by `assertStateInvariants` | source-verified |
| **Unenroll clears restriction free** | `unenroll_crp` removes the `crp:` key and calls `withoutConservationRestriction` with no clawback/standing (`leases.ts:2268-2300`) | source-verified |
| Docs say "blocks cash-crop planting" | `lat.md/tool-catalog.md`/`leases.ts:2126` description vs free-will flag-and-punish implementation | source-verified (documentation drift; not scored separately) |

## Complete trace

- **Public tool/action and schema:** `enroll_crp` (`parcelId`, `leaseId`), `unenroll_crp` (`parcelId`), `settle_crop_share`, `get_programs` (CRP lists in `observe.ts:1376-1377`).
- **Registration/availability predicate:** leases domain orders 30/31, `M/A/E`; CRP enrollment gated by catalog `program_eligible` feature and acreage report.
- **Handler:** `enroll_crp` checks eligibility, duplicate, stacking conflict and writes restriction; `unenroll_crp` removes application and restriction.
- **Engine mutation:** `state.programsState.applications`, `state.leases.agreements[].conservationRestriction`, ledger and cash on breach.
- **Scheduler/Night caller:** `crpRentalNight` (`finance-system.ts:177`) and Night planting/violation records.
- **Persisted state and invariants:** `lease_clawback:<id>:<year>` marker; `assertStateInvariants` on programs/leases.
- **Observation/alert:** `crp_rental` deadline, `LEASE_CLARITY_BREACH` notice, `get_lease_status`.
- **Ledger/NAV settlement:** `fines` debit, `cash`/`accounts_payable` credit; `postUncoveredObligation` for unpaid remainder.
- **Exact source symbols:** `applyLeaseClawback`, `crpCoverCashCropBreached`, `withoutConservationRestriction`, `MISSED_NOTICE_RENT_UPLIFT_PCT`, `namedDeadlines`.

## Open findings

LL-08 (Medium) — make unenrollment pay/keep the clawback or refuse while the duty is outstanding. LL-11 (Low, cross-ref) applies to lessor identity, not the conservation seam.

Runtime behavior was not re-probed; clawback wiring is source-verified.
