# Stage 7 — Observation and alerts

Verifies `get_programs` and observations disclose CRP state and next tool.

| Claim | Evidence | Class |
|---|---|---|
| `get_programs` fields | applications, funds, FSA eligibility/payment, deadlines (`tools/registry/observe.ts:1217-1315`) | source-verified |
| CRP disclosure gap | no CRP due-day or `crp_paid:` flag in readout — CR-03 | source-verified |
| Breach notice | `NOTICE-CRP-BREACH-<parcel>-<year>` (`transfers-night.ts:342-353`) | source-verified |
| Enrollment rejection | `PARCEL_NOT_PROGRAM_ELIGIBLE` / lease reason (`leases.ts:1639-1656`) | source-verified |
| Payment notice | ledger memo `CRP rental <parcel>`; no dedicated settlement notice beyond ledger state | source-verified |

**Trace:** `get_programs` → `enroll_crp` → Night ledger → observability. Alerts are durable and non-destructive.
**Verdict:** PARTIAL — CR-03.
