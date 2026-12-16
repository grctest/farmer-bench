# Findings and fixes - hunting lease and easement

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## High

### F67-1 - Repeatable enroll-then-terminate cash mint
- `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (`:200-260`) posts the whole prorated annual payment to cash immediately.
- `#terminateLandEnterprise` (`:342-430`) claws back only `annualPaymentCents × EARLY_EXIT_CLAWBACK_SHARE` (0.2, `:354-356`).
- The re-enroll guard (`:189-196`) checks only live enrollments, so the same field can be enrolled again right after termination; `expiresYearIndex` is the current year.
- Caller chain: `landEnterpriseToolEntries` -> `enroll_land_enterprise`/`terminate_land_enterprise`.
- Effect: each cycle keeps ~80% of the prorated payment; repeating it within one year mints cash without acres staying committed.
- Fix: claw back the unearned prorated amount plus the penalty, persist a per-field-year terminated marker that blocks re-enrollment, and pay the annual amount at `paymentDueDay` (or in installments) rather than up front.

## Low

### F67-2 - Partial enrollment only scales quality, not worked acres
- `agronomy.ts:1239` multiplies quality by `croppingAcres / field.acres`; whole-field operations still work the whole field, spending inputs and hours on enrolled acres. Only a fully committed field is skipped (`agronomy.ts:1250`).
- Fix: fan whole-field work out to the uncommitted zones (the zone ids already exist via `croppingAcresZoneIds`).

### F67-3 - Clawback preview not published in status
- `landEnterprisesToolEntries` `get_land_enterprise_status` (`:126`) omits `landEnterpriseClawbackPreviewCents` (`:643-702`).
- Fix: include it per enrollment.

## Passing checks (no finding)

- Enrollment posts real cash to named accounts and mutates the field (`:225-260`).
- Per-acre payment comes from the profile; no caller rate exists (`:200-203`).
- Acres are consumed by agronomy/zone helpers (`agronomy.ts:1239-1250`, `:2107`; `zone-fanout.ts:38-60`).
- Duties and alerts reach the agent with an enabling tool (`:604-641`).
- Termination posts clawback to cash/payable and clears the field (`:342-430`).
- NAV counts the enrollment once (`scoring.ts:822`).
