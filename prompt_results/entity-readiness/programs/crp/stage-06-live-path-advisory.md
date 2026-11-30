# Stage 6 — Live path versus advisory (CRP)

**Bottom line: PASS with CR-05 (doc drift only).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `crpEnrollmentEffects` (`engine/programs.ts:513-536`) and `allocateExtendedPrograms` (`:463-495`) are exported through `public/engine.ts:277,428` and `public/engine-finance.ts:206,208`. |
| Reachable | PARTIAL | `crpEnrollmentEffects` has one production caller: `leases.ts:1739`, inside `enroll_crp`. `allocateExtendedPrograms` has **no** dispatcher/tool caller; grep finds only definitions, re-exports and internal use of `evaluateExtendedProgram`. |
| Executed | PASS | `enroll_crp` persists the effects in its response data (`:1739-1744`); no separate effect is posted by the helper. |
| Effective | PARTIAL | The helper returns `plantableAcres`, `cropInsuranceAcres`, `rentObligationAcres`, `landlordStandingDelta` (`programs.ts:529-535`), but only as response data; the actual cover restriction is stamped on the lease (`leases.ts:1714-1732`). |
| Observable | PASS | Effects echoed in the enrollment response. |
| Settled | PASS | Rental posting owned by `crpRentalNight`, not by the helper. |
| Repeatable | NOT PROBED | — |

**Doc reconciliation.**
- `lat.md/information-programs.md:31` (committed-artifact) correctly calls `allocateExtendedPrograms` and `crpEnrollmentEffects` “published advisory helpers” while naming `enroll_crp`/`crpRentalNight` as the live path — agrees with source.
- `lat.md/plan-prompts.md:63` (committed-artifact) still instructs auditors to flag “`crpEnrollmentEffects` has no production caller” — **stale**, tracked as CR-05.
- No document found that claims `allocateExtendedPrograms` routes through `crpEnrollmentEffects`; that prompt premise does not reproduce.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **live path advisory**, the current source is fully functional at the source-wiring level: `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`. The entity-level caveat (CR-01 (Enrollment quote uses a provisional rate, not the calibrated Night rate) CR-02 (No FSA-style acreage/deadline gates on CRP enrollment) CR-03 (Unknown catalog parcel passes the eligibility feature gate) CR-04 (CRP read-out is conditional and omits the once-guard)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
