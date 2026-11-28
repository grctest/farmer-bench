# Stage 6 — Live path versus advisory

Checks helper callers and doc drift.

| Claim | Evidence | Class |
|---|---|---|
| `crpEnrollmentEffects` live | `tools/registry/leases.ts#enroll_crp:1719` — prompt premise false | source-verified |
| Effects are disclosed, not applied to land state | helper returns plantable/insurance/rent acres in `data` (`:1715-1725`); enforcement is via compliance `crp_planting` + Night breach check | source-verified |
| `allocateExtendedPrograms` not CRP's authority | `engine/programs.ts:463` exported; CRP uses dedicated enrollment + Night sweep | source-verified |

**Trace:** `enroll_crp` → effects disclosure → `crp:*` application → Night sweep/compliance. No dead advertised helper remains.
**Verdict:** PASS — both prompt premises resolved.
