# Hunting-lease / conservation-easement farmer — agent sales-readiness audit

- **Prompt:** `prompts/sales-prompts/67-hunting-lease-easement-farmer.md`
- **Codebase:** `/workspace/farmer-bench` (FarmBench, `realism_v1`)
- **Persona:** an AI agent running one 365-day season on a narrow land-enterprise revenue stream at a fixed seed (probes on seed `1`; persona lens on seed `3`).
- **Lens:** annual conservation easements and hunting leases pay into named ledger accounts, remove acres from cropping, enforce duty days and claw back on early exit. Is land-enterprise income a real enterprise or a flat cash grant?
- **Method:** docs first (`lat.md` non-test docs + `README.md`), then code tracing with live-caller checks, plus lightweight fixed-seed probes (no test suite was run).

## Verdict

**The cash path is real; the enterprise is not.** Enrollment and termination post genuine, balanced ledger entries into `gov_payments`/`other_income` and cash, and the NAV memo bucket is correctly excluded from NAV. But acre removal is all-or-nothing and trivially bypassed (39.99 of 40 acres pays 259,935 cents while the field stays fully croppable), duties are zero-cost acknowledgements, the payment is a one-shot upfront grant with no recurrence, and the agent-facing surface is both underspecified (provider schemas omit `kind` and `enrollmentId`) and partly undiscoverable (`terminate_land_enterprise`, `honour_land_enterprise_duty` and `get_land_enterprise_status` never reach the 200-name text-prompt list; only `enroll_land_enterprise` survives).

## Stage documents

| Stage | Document | One-line result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Status exposes 2 bands, committed acres and day-90/120 duties, but terminate/status never reach the text prompt and honour only appears after enrollment. |
| 2 Enrollment | [stage-2-enrollment.md](stage-2-enrollment.md) | Real ledger posting into `gov_payments`/`other_income`; `enterpriseUse` only on full enrollment; partial enrollment is a paid no-op. |
| 3 Acre removal | [stage-3-acre-removal.md](stage-3-acre-removal.md) | Full enrollment skips agronomy; the partial-acre gate exists but has no live caller. |
| 4 Termination | [stage-4-termination.md](stage-4-termination.md) | 0.2 clawback works; a breach plus termination claws back 40% while the cycle record shows 20%; breach alert names the wrong tool. |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | Fixed-seed probe: NAV delta equals cash delta (no double count); the persona lens prices exactly the cash grant. |

Cross-cutting, severity-ranked findings with exact file/symbol fixes: [findings-and-fixes.md](findings-and-fixes.md).

## The loop in one paragraph

`enroll_land_enterprise` books a prorated annual payment (conservation easement 6,500 c/ac into `gov_payments`, hunting lease 2,500 c/ac into `other_income`), records a notice and one duty, and (only when the whole field is enrolled) stamps `field.enterpriseUse`, which makes `createAgronomySystem` skip the field and `plant_field` refuse. The duty must be acknowledged with `honour_land_enterprise_duty` before its due day (120/90). A missed duty is clawed back at Night by `advanceLandEnterpriseNight` (via the events system). `terminate_land_enterprise` frees the field and claws back 20% again, with cash-first and `accounts_payable` for the remainder. `get_land_enterprise_status` publishes bands, enrollments, duties, alerts, clawback previews and per-field croppable acres.

## Evidence limits

- No full-year run was executed: the operator forbids test-suite runs for compute reasons, and a 365-day realism-grid run is not a lightweight probe. Full-year claims are therefore code-path claims, and the fixed-seed probes below are partial (enrollment/termination at day 1, a synthetic day-121 Night, and the one-day v6 persona lens).
- Probe scripts were temporary and are not shipped; their exact observations are quoted in the stage documents.
- The committed reference year (`docs/reference/scripted-year-baseline.json`) never enrolls a land enterprise, so it gives no land-enterprise outcome evidence.
