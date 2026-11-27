# Hunting lease / easement farmer — agentic readiness audit

Audit of one narrow sales lens: annual conservation easements and hunting leases pay into named ledger accounts, remove acres from cropping, enforce duty days and claw back on early exit. Out of scope: home life and other tech trees.

## Scope and method

- Grounded in `lat.md/land-water#Reconsidered land enterprises`, `lat.md/land-water#Leases`, `lat.md/crops#Crop development`, `lat.md/finance#Ledger`, `lat.md/tool-catalog#Crop and animal expansion`, `lat.md/simulation#Phase clock`, and root `README.md`.
- Caller chains source-verified over 601 TS files. The `--seed 1` CLI probe was attempted five times and blocked each time by injected `EIO`; no ledger delta observed or claimed.

## Verdict

**Works, with a lens-premise nuance.** Enrollment, named-account cash, easement acre removal, duty breach clawback, alerts and 0.2 early-exit clawback are all live. The premise "hunting leases remove acres from cropping" is false by design: only conservation easements set `enterpriseUse`/`enrolledAcres`; hunting leases leave acres croppable. There is also a real (non-proxy) registered counterfactual for land-enterprise enrollment.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Status publishes both bands, committed acres and day-90/120 duties. |
| 2. Enrollment | [stage-2-enrollment.md](stage-2-enrollment.md) | Cash posts to one named account per kind; duplicate/expired guards live. |
| 3. Acre removal | [stage-3-acre-removal.md](stage-3-acre-removal.md) | Easement only; hunting lease intentionally keeps acres croppable. |
| 4. Termination | [stage-4-termination.md](stage-4-termination.md) | 0.2 clawback, field cleared, missed duty observable and clawed back at Night. |
| 5. Outcome | [stage-5-outcome.md](stage-5-outcome.md) | Cash/NAV real in code; non-proxy lens registered; CLI probe blocked. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-04. |

## Cross-cutting facts

- `LAND_ENTERPRISES` (`engine/land-enterprises.ts:33-50`): `conservation_easement` 6,500c/acre, `restrictsCropping: true`, `gov_payments`, day-120 duty; `hunting_lease` 2,500c/acre, `restrictsCropping: false`, `other_income`, day-90 duty.
- `EARLY_EXIT_CLAWBACK_SHARE = 0.2` (`:77`); `croppingAcresForLandEnterprise` (`:24-29`); `advanceLandEnterpriseNight` (`:421-~505`) claws back an unhonoured duty.
- Callers: `enrollLandEnterprise` (`:132`; tool `tools/registry/land-enterprises.ts:44`), `terminateLandEnterprise` (`:289`; tool `:79`), `croppingAcresForLandEnterprise` (`engine/agronomy.ts:760,770`), `landEnterpriseAlerts` (`engine/observe-views.ts:2883`).
- Tools registered via `landEnterpriseToolEntries` (`tools/registry/land-enterprises.ts:19`; `tools/registry.ts:60,154`).
- Registered non-proxy lens: `lensSpec('v6-land-enterprise-enrollment-farmer', 'sales', 'landEnterprises.enrollments + cash (published hunting-lease payment)', ..., 'nav', [{tool:'enroll_land_enterprise', args: ... kind:'hunting_lease'...}])` at `runner/lifecycle-drivers-environmental.ts:1609-1626` — notably **not** wrapped in `proxyLens`.
