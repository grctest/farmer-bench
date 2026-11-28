# Stage 1 — Identity and terms

Verifies `crp` identity and that terms are state/catalog-derived and exposed.

| Claim | Evidence | Class |
|---|---|---|
| Program id `crp` routed | `tools/registry/programs.ts#apply_grant:266-290` returns `UNSUPPORTED` + `enrollingTool: 'enroll_crp'` + eligible parcels | source-verified |
| Enrollment tool live | `tools/registry/leases.ts#enroll_crp:1614-1727` domain `leases`, phase M/A/E | source-verified |
| State/catalog terms | `program_eligible` feature (`leases.ts:270-275`), calibrated contract years/payment month (`get_programs` description, `calibrated-finance.ts:377-392`) | source-verified |

**Trace:** catalog parcels → `enroll_crp` → `crp:<parcelId>` applications → Night CRP sweep.
**Verdict:** PASS.
