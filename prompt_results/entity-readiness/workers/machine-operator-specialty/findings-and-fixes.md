# Findings and fixes — Machine operator

Evidence classes: every finding is **source-verified** unless marked otherwise. No runtime probe was executed; nothing here is claimed as runtime-probed.

| ID | Severity | Finding | Source evidence |
|---|---|---|---|
| MO-01 | Low | `labor-management.ts` (American) does not exist; British module is live hiring authority. | `engine/labour-management.ts:22` |
| MO-02 | High | Night −12 recovery is conditional; a working/overtime operator may not recover. | `labor-system.ts:1015-1025` |
| MO-03 | Medium | Pay settles to `wagesPayableCents`; cash only via `pay_payroll`. | `labor-system.ts:1052` |
| MO-04 | Medium | Cold-start/lay-up/trafficability effects are applied at execution, not all as pre-bind rejection codes. | `engine/machinery.ts:1307,1120` |
| MO-05 | High | No fixed-seed 365-day run authorized; operator profitability unprobed. | `source-only` |

## Fix proposals and regression scenarios

- **MO-01** — Fix: Retain old citation as drift; verify British module. Positive regression: British module exports hireWorker. Negative regression: American module absent.
- **MO-02** — Fix: Apply recovery unconditionally to surviving hands. Positive regression: An 11h operator sheds 12 fatigue. Negative regression: An injured operator stays unavailable.
- **MO-03** — Fix: Document two-phase settlement. Positive regression: `pay_payroll` debits cash once. Negative regression: Zero payable posts nothing.
- **MO-04** — Fix: Add pre-bind condition readouts. Positive regression: A grounded machine is refused at activation. Negative regression: No engine hours consumed on refusal.
- **MO-05** — Fix: Authorize seeded probe. Positive regression: Seeded run reaches terminal state. Negative regression: Guard paths fail safely.
