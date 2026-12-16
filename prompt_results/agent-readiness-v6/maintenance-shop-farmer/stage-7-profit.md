# Stage 7 - Profit

Verdict: **Not verifiable**. Evidence class: **source-verified arithmetic**; persona economics not established.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Shop, parts, repair, service and sale tools are all registered (stages 1-6). |
| Reachable | partial | The provider cannot pass `quantity`, `machineId` or `hours` to `manage_shop` (MSH-13), so parts/repairs are partly unreachable through the public schema. |
| Executed | pass | Open/complete, service and wear paths execute in engine code. |
| Effective | **fail** | The repair charge basis exceeds the NAV it restores (MSH-16). |
| Observable / recoverable | pass | Alerts and status disclose due work and job state. |
| Settled / durable | **fail** | The 12-job invariant crash blocks a long season (MSH-14). |
| Repeatable / economical | **not established** | No fixed-seed preventive-vs-reactive-vs-none lane exists; the overpriced repair basis biases any such comparison. |

## Reconciliation (source arithmetic)

- Parts cost: `SHOP_PARTS[part].costCents × quantity` (stage 2).
- Service cost: `machineMaintenanceCostCents = max(dealer quote, NAV gain)` (stage 3) - internally consistent.
- Shop repair cost: `fullConditionValue × gain/100` versus NAV gain `repairValueGainCents` on the haircut basis - cost > gain whenever condition or hours reduce resale.
- Fuel/labour/downtime: settled by scheduler and `readyTick`.
- Avoided breakdown loss: `breakdownHazard` exposure, not booked.
- Resale basis, cash, NAV: `machineSaleQuoteCents`, ledger, `computeNav`.

## Result

- Technical support: **partial**.
- Economic viability: **not established**; the source shows a systematic overcharge on shop repairs rather than a positive maintenance return.
