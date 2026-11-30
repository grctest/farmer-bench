# Stage 2 — Eligibility and enrolment (CRP)

**Bottom line: PASS with CR-03.**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | Single `enroll_crp` entry (`leases.ts:1634-1637`), schema accepts `parcelId`/`parcel_id` and optional `leaseId`/`lease_id` via `stringArgAny` (`:1642-1646`). |
| Reachable | PASS | `phase: 'M/A/E'`; requires a held parcel and, for leased tenure, an active non-terminated lease on the same parcel (`:1643-1652`). |
| Executed | PASS | Mutations: `programsState.applications` append (`:1707-1713`) and `conservationRestriction` stamp on the signed lease (`:1714-1732`). `crpEnrollmentEffects` is called at `:1739` (now-fixed). |
| Effective | PASS | Uses `program_eligible` catalog feature and `crp` conflict rules: `programStackingConflict(entry, key)` plus `programStackingAllowed` (`:1688-1706`); `crp_planting` violations are reflected in ARC/PLC conservation gating (`programs.ts:671-674`). |
| Observable | PASS | Specific codes: `PARCEL_NOT_PROGRAM_ELIGIBLE`, `VALIDATION_ERROR`, `ALREADY_ENROLLED`, `PROGRAM_CONFLICT` (`:1664-1706`), all non-destructive. |
| Settled | PASS | See stage 5. |
| Repeatable | NOT PROBED | Duplicate enrollment returns `ALREADY_ENROLLED` by source inspection (`:1681-1687`). |

**Defect CR-03 (source-verified).** `catalogParcel === undefined || features.includes('program_eligible')` (`:1656-1658`) makes a missing catalog row pass the gate. Fix and regressions in `findings-and-fixes.md`.

**Verified-correct boundary.** The AGI ceiling and per-person payment limit are not applied to CRP; `fsaEligibility` is invoked only on ARC/PLC (`programs.ts:663`) and `get_programs` (`:1292`). `crp_ready_strip_35` carries `features: ["program_eligible"]` in `catalog/data/parcels.json:52-56`.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **eligibility enrolment**, the current source is partially functional: `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`. The open item on this stage is CR-01 (Enrollment quote uses a provisional rate, not the calibrated Night rate) CR-02 (No FSA-style acreage/deadline gates on CRP enrollment) CR-03 (Unknown catalog parcel passes the eligibility feature gate) CR-04 (CRP read-out is conditional and omits the once-guard). No runtime provider or full test suite was run.
