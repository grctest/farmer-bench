# Findings and fixes — Spray hand

Evidence classes: every finding is **source-verified** unless marked otherwise. No runtime probe was executed; nothing here is claimed as runtime-probed.

| ID | Severity | Finding | Source evidence |
|---|---|---|---|
| SH-01 | Low | `src/farmbench/engine/labor-management.ts` (American) does not exist; the live hiring authority is British `labour-management.ts` plus tool handlers. | `engine/labour-management.ts:22` |
| SH-02 | Medium | Both earned certs can satisfy the `spray_hand` mapping without an assigned seam specialty, so 'requires specialty assignment' is not strictly true. | `engine/scheduler/index.ts:332-340` |
| SH-03 | Medium | Weather/neighbour sensitivity are not all hard binding gates at the spray tool; some advisory reads exist. | `engine/scheduler/index.ts:270; tools/registry/community.ts:1629` |
| SH-04 | High | Night −12 recovery is conditional; a working/overtime spray hand may not recover. | `labor-system.ts:1015-1025` |
| SH-05 | Medium | Night settles to `wagesPayableCents`; cash only via `pay_payroll`. | `labor-system.ts:1052` |
| SH-06 | High | No fixed-seed 365-day run authorized; spray-hand profitability unprobed. | `source-only` |

## Fix proposals and regression scenarios

- **SH-01** — Fix: Keep the old citation visible as documentation drift; verify British module is single authority. Positive regression: British module exports hireWorker/hireMarketCandidate. Negative regression: American module absent.
- **SH-02** — Fix: Document the cert-based equivalence. Positive regression: A certified unspecialized hand binds spray. Negative regression: An uncertified hand is blocked.
- **SH-03** — Fix: Promote conditions to binding gates or document advisory status. Positive regression: High wind blocks a spray order. Negative regression: A blocked order consumes no chemical.
- **SH-04** — Fix: Apply recovery unconditionally to surviving hands. Positive regression: An 11h applicator sheds 12 fatigue. Negative regression: An injured applicator stays unavailable.
- **SH-05** — Fix: Document two-phase settlement. Positive regression: `pay_payroll` debits cash once. Negative regression: Zero payable posts nothing.
- **SH-06** — Fix: Authorize seeded probe. Positive regression: Seeded run reaches terminal state. Negative regression: Guard paths fail safely.
