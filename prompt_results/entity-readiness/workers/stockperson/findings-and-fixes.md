# Findings and fixes — Stockperson

Evidence classes: every finding is **source-verified** unless marked otherwise. No runtime probe was executed; nothing here is claimed as runtime-probed.

| ID | Severity | Finding | Source evidence |
|---|---|---|---|
| SP-01 | High | `stockperson` has no `SPECIALTY_FOR_OPERATION` entry; it gates care tasks only, so 'work-order binding by specialty' is unsupported. | `engine/scheduler/index.ts:234` |
| SP-02 | Medium | BCS/FEC/quarantine/movement diagnostics are documented but not all backed by distinct state writes. | `engine/care.ts; workforce.ts` |
| SP-03 | High | Night −12 recovery is conditional and night-work exposure adds fatigue. | `labor-system.ts:1015-1025` |
| SP-04 | Medium | Night settles to `wagesPayableCents`; cash only via `pay_payroll`. | `labor-system.ts:1052` |
| SP-05 | High | No fixed-seed 365-day run authorized; stockperson profitability unprobed. | `source-only` |

## Fix proposals and regression scenarios

- **SP-01** — Fix: Add a stock operation mapping or correct the doc. Positive regression: A vaccinate duty requires stockperson. Negative regression: A plain work order does not require stockperson.
- **SP-02** — Fix: Implement or downgrade claims. Positive regression: A care duty persists a care ledger record. Negative regression: No phantom diagnostic value is created.
- **SP-03** — Fix: Apply recovery unconditionally to surviving hands. Positive regression: An 11h hand sheds 12 fatigue. Negative regression: An injured hand stays unavailable.
- **SP-04** — Fix: Document two-phase settlement. Positive regression: `pay_payroll` debits cash once. Negative regression: Zero payable posts nothing.
- **SP-05** — Fix: Authorize a seeded probe. Positive regression: Seeded run reaches terminal state. Negative regression: Guard paths fail safely.
