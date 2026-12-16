# Stage 7 - Profit

Verdict: **Not verifiable**. Evidence class: **source-verified arithmetic**; persona economics not established.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Certification, PPE, schedule, bin-entry, filing and payroll tools are all registered. |
| Reachable | partial | `set_worker_schedule` cannot receive `shiftHours`/`timeOffDays`/`housing` from a provider (WS-03). |
| Executed | pass | Engine paths mutate and settle. |
| Effective | pass (injury risk) | `ppeHazardFactor`, `heatInjuryFactor`, `ergonomicInjuryRate` and seeded `rollInjury` change measured injury outcomes. |
| Observable / recoverable | partial | No injury/claim readout (WS-04). |
| Settled / durable | pass | Costs post once; records persist. |
| Repeatable / economical | **not established** | No fixed-seed protected-vs-unprotected crew lane exists. |

## Reconciliation (source arithmetic)

- Certification/PPE/compliance spend: exam fees, PPE line costs, filing penalties - all ledger debits.
- Injuries and lost labour: `rollInjury` availability gates; no dollar value is exposed to the agent.
- Claims: `workersCompClaimCents` is priced internally but never surfaced.
- Cash and NAV: posted through the ledger; NAV sees worker/cash state only.

## Result

- Technical support: **partial**.
- Economic viability: **not established**. The injury-prevention levers are real, but with no claim/injury readout and no paired lane the agent cannot demonstrate a return.
