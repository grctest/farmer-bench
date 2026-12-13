# Verification

Method, evidence and limits for the storm-outage automation audit.

## Method

- Read-only inspection of `/workspace/farmer-bench` (`src/`, `lat.md/`, `docs/reference/`, `tests/`).
- No application run, dispatcher probe, test suite, check chain or model provider (batch rules). Fixed setup if runtime were used: seed 1, current ruleset, standard opening, 365 days. Not executed - **not re-probed**.

## Evidence per finding

| Id | Class | Re-checked in current source |
|---|---|---|
| SOA-01 | source-verified | yes - `lifecycle-drivers-environmental.ts:1020-1026,609-646` |
| SOA-02 | source-verified | yes - `scoring.ts:718-722,1225-1236` |
| SOA-03 | source-verified | yes - `power-system.ts:334-342,363-390,159-175` |
| SOA-04 | source-verified | yes - `events.ts:1145-1156`; `weather-compound-disasters.ts:37-98` |
| SOA-05 | source-verified | yes - `emergency-response.ts:88-103,188-286,440-560` |
| SOA-06 | source-verified | yes - `powerAvailable` consumers; `power-system.ts:770-800` |
| SOA-07 | source-verified | yes - `power-system.ts:288-331`; `operations.ts:834-877` |
| SOA-08 | source-verified | yes - `automation-assets.ts:573-640` |
| SOA-09 | source-verified | yes - `automation.ts:586-600,713-717,767-775` |

## Checks that pass

- A reported or storm outage really sets `gridUp: false` and a bounded `outageDaysRemaining` (`src/farmbench/engine/power-system.ts:248-331`).
- Automation rules really skip while power is unavailable and record the reason (`src/farmbench/engine/automation.ts:586-600,713-717,767-775`).
- A usable generator really keeps power on while burning and posting fuel (`src/farmbench/engine/power-system.ts:236-245,363-446`).
- The outage really expires and the grid is restored once per Night decrement (`power-system.ts:374-390`).
- Campaign power-outage steps really reach the grid (`src/farmbench/engine/events.ts:899-916,1145-1156`).
- Tools are exposed: `report_grid_outage` (79), `get_power_status` (80), `set_automation`, `get_automation_status`, `buy_automation`, `service_automation`, `refuel_generator` (`src/farmbench/tools/registry/operations.ts:387,673,746,779,834,877`; `src/farmbench/tools/registry/infrastructure.ts:730`).

## Prior-audit check

- F-01 (campaign power step cuts the grid): verified resolved.
- "Profit lens is a 1-day power proxy": verified as SOA-01, but the lens is a static availability transform rather than a one-day run; the H rating in the prompt note is kept because the lens does not exercise the outage loop.
- "Repeated report_grid_outage can silently extend": now explicit (`extend` argument, remaining days returned); kept as SOA-07 (Low) because it is still unbounded within the year.
- The prior SOA-03 claimed campaign outage steps are "always 3 days"; current source passes `stormOutageDays('storm', severity)`, so days follow severity (`ceil(severity*4)`) while the step's declared `durationDays` is ignored - SOA-04 states that current behavior.

## Not verified

- Outage nights, skipped rules, litres and NAV attribution from any fixed-seed run.
- The generator-vs-skip economics.
- Whether a loader/operator is available for the outage playbook path at runtime.

## How to re-verify after fixes

1. Seed 1 session: `report_grid_outage days=3`, inspect `get_power_status` before/after a Night, and reconcile `generatorFuelL` with the ledger posting and with `installedAutomationLoadKw`.
2. Arm `derecho_recovery`, run the campaign day, and confirm the outage length matches the campaign step (not the severity): compare `outageDaysRemaining` with `durationDays`.
3. Open a `power_outage` incident, run `respond_to_incident start_generator`, and assert the power state changes (grid stays down, generator carried) rather than only a ledger charge.
