# Stage 3 — Acre removal

Intent: `croppingAcresForLandEnterprise` must fully commit fields so agronomy skips crop development (`lat.md/crops#Crop development`, `lat.md/land-water#Reconsidered land enterprises`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `croppingAcresForLandEnterprise` (`engine/land-enterprises.ts:24-29`), `cropFullyCommittedForField` (`engine/agronomy.ts:770`), agronomy skip (`:760`), `LAND_ENTERPRISES.restrictsCropping` (`:37,45`), `lat.md/land-water.md:83-85`.

- `croppingAcresForLandEnterprise(field) = max(0, field.acres − field.enrolledAcres)` (`:24-29`); `agronomy.ts:760,770` uses it to skip a fully committed field. Enrollment sets `enrolledAcres` only for `restrictsCropping: true` kinds (`:206-218`).
- Therefore a **conservation easement** removes acres from cropping (and sets `enterpriseUse: 'conservation_easement'` when all acres are committed), while a **hunting lease** deliberately does not (`restrictsCropping: false` at `:45`). `lat.md/land-water#Reconsidered land enterprises` states this explicitly (`:83-85`): the easement takes acres out of crop development; the lease pays into `other_income` with a day-90 safety duty.
- Expired enrollments are swept and fields freed (`sweepExpiredLandEnterprises`, `:250-286`).

**Verdict:** `works` for easements; the prompt's acre-removal expectation for hunting leases is a **false premise**, not an engine defect (F-02, Low documentation mismatch).

**Findings:** F-02.
