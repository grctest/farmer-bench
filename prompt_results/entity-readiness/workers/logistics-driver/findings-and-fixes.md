# Findings and fixes — Logistics driver

Evidence classes: every finding is **source-verified** unless marked otherwise. No runtime probe was executed; nothing here is claimed as runtime-probed.

| ID | Severity | Finding | Source evidence |
|---|---|---|---|
| LG-01 | Low | Wage band enforced only when `context.catalog` present. | `tools/registry/labor.ts:429` |
| LG-02 | Medium | Fuel reserve and queue wait are enforced in the load path but not fully surfaced as pre-commit observation numbers. | `engine/machinery.ts:1120; observe.ts` |
| LG-03 | High | Night −12 recovery is conditional; an overtime driver may not recover, compounding fatigue-driven no-show/injury risk. | `labor-system.ts:1015-1025` |
| LG-04 | Medium | Night settles to `wagesPayableCents`; cash moves only via `pay_payroll`. | `labor-system.ts:1052` |
| LG-05 | Low | `labor-management.ts` (American) does not exist; British module is live. | `engine/labour-management.ts:22` |
| LG-06 | High | No fixed-seed 365-day run authorized; hired-driver profitability unprobed. | `source-only` |

## Fix proposals and regression scenarios

- **LG-01** — Fix: Require catalog in dispatcher context. Positive regression: Hire logistics at 3000¢ succeeds. Negative regression: 3001¢ returns WAGE_OUT_OF_BAND.
- **LG-02** — Fix: Add pre-commit readouts to `buildObservation`. Positive regression: A low-fuel load is refused with a specific code. Negative regression: A refused load debits no fuel.
- **LG-03** — Fix: Apply recovery unconditionally to surviving hands. Positive regression: An 11h driver sheds 12 fatigue at Night. Negative regression: An injured driver stays unavailable.
- **LG-04** — Fix: Document two-phase settlement. Positive regression: `pay_payroll` debits cash once. Negative regression: Zero payable posts nothing.
- **LG-05** — Fix: Update stale citations. Positive regression: British module resolves. Negative regression: American module absent.
- **LG-06** — Fix: Authorize a seeded dispatcher probe. Positive regression: Seeded run reaches terminal state. Negative regression: Guard paths fail safely.
