# Night finance subsystems

`finance-system.ts` (parent) composes these in exact historical ledger order —
subsystem order is hash order, so do not reorder without a golden review.

| Module                                               | Owns                                                                                                 |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [night-context.ts](./night-context.ts)               | Night scratch (clock, seed, knobs, payment-failure candidate, force-majeure flag). Never farm state. |
| [lifecycle-night.ts](./lifecycle-night.ts)           | Community complaints, financial lifecycles, disposal compounding openers.                            |
| [structure-wear-night.ts](./structure-wear-night.ts) | Monthly wear for structures and manure-storage facilities.                                           |
| [insurance-night.ts](./insurance-night.ts)           | Premium billing and day-365 indemnity/fraud settlement.                                              |
| [payroll-night.ts](./payroll-night.ts)               | Incremental overdue-payroll late penalties.                                                          |
| [tax-audit-night.ts](./tax-audit-night.ts)           | Force-majeure flag + seeded-free annual tax audit.                                                   |
| [obligations-night.ts](./obligations-night.ts)       | Lease rent, machinery leases, property tax, upkeep reserve (+ realism T8).                           |
| [transfers-night.ts](./transfers-night.ts)           | Patronage, theft, grant receipts, CRP rental.                                                        |
| [compliance-night.ts](./compliance-night.ts)         | Inspection lottery, compliance sweeps, status notices.                                               |
| [lending-night.ts](./lending-night.ts)               | Interest accrual, settlement sweeps, lender covenants, failure finalization.                         |

Each subsystem is `(state, ctx) => state`, independently unit-testable (see
`tests/unit/engine/finance-night-subsystems.test.ts`). Per-tick `computeNav`
reads here are intentional and exact; caching them with an equivalence proof
is tracked separately.
