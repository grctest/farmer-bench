# Stage 8 — Failure modes and recovery (`crop insurance policy`)

**Stage verdict: Partially functional (source-verified).**

| Failure | Code/source | Non-destructive | Recovery | Evidence |
|---|---|---|---|---|
| Enrollment after sales closing | `DEADLINE_PASSED` (`insurance.ts:175-186`) | Yes | next year / `end_day` | source-verified |
| Unsupported crop / invalid coverage | `UNSUPPORTED_CROP`/`VALIDATION_ERROR` (`:147-166`) | Yes | supported crop | source-verified |
| Duplicate policy id | `ALREADY_FILED` (`:193-206`) | Yes | new id | source-verified |
| Late loss notice | `CLAIM_LATE` / `cropClaimReadiness` (`insurance-engine.ts:730+`) | Yes | appeal path (`insuranceAppealDecision`, 60-day window) | source-verified |
| Cancelled/lapsed coverage | claim readiness refusal | Yes | `action=renew` | source-verified |
| Zero planted acres | `INSURANCE_FRAUD` notice, indemnity 0 (`finance/insurance-night.ts:161-183`) | Yes | none in-year | source-verified |
| Over-insured acres | fine skipped when cash < fine (CI-02) | Indemnity denied; fine not accrued | accrual needed | source-verified |
| Blocked sale / covenant breach | `SALE_REQUIRES_LIEN_RELEASE`, `insurance_maintained` breach | Yes | `release_lien`, maintain coverage | source-verified |
| Duplicate settlement | `preventedPlantingClaimKey`, `settledYear` stamps, invariant guards | Yes | — | source-verified |

No runtime retry executed; invariant survival is source-derived.

**Findings:** CI-01, CI-02, CI-04. **Regressions:** positive — each rejection returns unchanged state with a named reason/tool; negative — a forged caller premium cannot create an indemnity.
