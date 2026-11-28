# Stage 2 — Eligibility and enrolment

Verifies parcel/lease/conflict gates and rejection behavior.

| Claim | Evidence | Class |
|---|---|---|
| Eligible parcel flag | `leases.ts:1629-1657`: catalog `program_eligible` + held parcel + owned or leased with active lease | source-verified |
| `crp_planting` violations | compliance kind with 25,000¢ fine (`engine/compliance.ts:738,763`); blocks ARC/PLC conservation (`programs.ts:671-674`) | source-verified |
| Conflict rules | `programStackingConflict`/`programStackingAllowed` (`:1668-1686`) | source-verified |
| Idempotence | `ALREADY_ENROLLED` (`:1661-1667`) | source-verified |
| No AGI/limit applied | CRP path never reads `fsaEligibility` | source-verified |

**Trace:** `enroll_crp` → catalog feature gate → tenure/lease → conflicts → `crp:<parcel>` key + lease conservation restriction. Rejects return unchanged state.
**Verdict:** PASS.
