# Stage 4 — Termination

Intent: termination must apply the 0.2 clawback and clear the field, and a missed duty must be observable (`lat.md/land-water#Reconsidered land enterprises`, `lat.md/finance#Ledger`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` with termination and missed-duty variants, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`); no clawback result fabricated. Source-verified below.

**Source symbols inspected:** `terminateLandEnterprise` (`engine/land-enterprises.ts:289-354`), `EARLY_EXIT_CLAWBACK_SHARE` (`:77`), `honourLandEnterpriseDuty` (`:357-419`), `advanceLandEnterpriseNight` (`:421-~505`), `landEnterpriseAlerts` (`:513-545`), `enroll_land_enterprise`/`terminate_land_enterprise` tools (`tools/registry/land-enterprises.ts:44,79`).

- Early exit posts `round(annualPayment × 0.2)` as `profile.accountId` debit / `cash` credit (`:301-323`), clears `enterpriseUse`/`enrolledAcres` for cropping-restricting kinds (`:324-336`), removes the enrollment (`:347-350`) and returns a negative `amountCents` (`:352`). A cash-short exit is refused before posting (`:304-306`).
- A duty left unacknowledged past its due day is marked `breached` at Night and clawed back at the same 0.2 share (`:431-449`), with notices (`:459-~497`) and `landEnterpriseAlerts` reporting severity (`:534-544`). `honourLandEnterpriseDuty` cannot be called late (`DUTY_OVERDUE`, `:374-377`) or twice (`ALREADY_RESOLVED`, `:371-373`).

**Verdict:** `works` — clawback, field clearing and missed-duty observability are live.

**Findings:** none functional.
