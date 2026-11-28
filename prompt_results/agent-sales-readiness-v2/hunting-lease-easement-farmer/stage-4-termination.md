# Stage 4 — Termination

**Stage verdict: works; cash-capped clawback.** **Evidence: source-verified.**

Intent: `lat.md/land-water.md#Leases`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` terminating early and missing a duty; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). `terminateLandEnterprise` (`:289-354`) applies the 0.2 clawback and clears the field; Night breach clawback is `min(cashCents, ...)` (`:440-448`) with alerts (`:459-545`).
- Source symbols inspected: `engine/land-enterprises.ts#terminateLandEnterprise` (`:289`), `#advanceLandEnterpriseNight` (`:422-545`), `#landEnterpriseAlerts` (`:513`), `EARLY_EXIT_CLAWBACK_SHARE` (published in bands at `:68`).

Termination and duty breach are real mutations; the clawback can be short when cash is insufficient (F-03).
