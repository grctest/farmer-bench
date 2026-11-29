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
