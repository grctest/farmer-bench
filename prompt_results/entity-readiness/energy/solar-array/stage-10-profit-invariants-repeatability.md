# Stage 10 - Profit, invariants and repeatability

**Verdict: Partially functional.**
**Evidence class: source-verified arithmetic; no runtime probe was performed.**

## Question

Can a fixed-seed 365-day solar year be reconciled through capital, decommission, metered generation, the floor, the export share and 8c/kWh, and does a second year persist condition, meter and settlement history while invariants hold?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Capital | 900,000c/acre (`ENERGY_ECONOMICS.solar`), debited once (`energy-capital:` once key). |
| Decommission | 90,000c/acre booked once (`decommission-book:`), read once through NAV, discharged once (`decommission-discharge:`). |
| Generation | `round(12 x 0.8 x seasonSolarMj / 3.6 x conditionFactor)` kWh/acre. |
| Contracted payment | `max(24,000, round(contractedKwh x 8))` c/acre. |
| Export payment | `round(exportKwh x 8)` c/acre via the meter and `settlePowerExport`. |
| Once keys | `energy-settlement:`, `power-export-settlement:`, `decommission-book:`, `decommission-discharge:`. |
| Invariants | `assertDiversifiedState` (meter fields, caps, PR, capacity), power seam checks, ledger balance through `runTick`. |
| Year boundary | `lastSettledYearIndex` persists; the next year's once key is new; structure condition carries. |
| Observation | `get_enterprise_status` per-site history; `get_power_status` export history. |
| Exact source symbols | `settleEnergyContracts`, `settlePowerExport`, `retireDiversifiedEnterprise`, `computeNav`, `assertStateInvariants`. |

## Reconciliation (1 acre, anchor-mean arithmetic - not a run)

| Line | Cents |
|---|---|
| Capital out | -900,000 |
| Structure asset at 60% | +540,000 |
| Decommission payable | -90,000 |
| Holding NAV immediately after conversion | **-450,000** |
| Annual contracted (anchor mean) | +59,568 |
| Annual export (anchor mean) | +59,568 |
| Annual gross | +119,136 (catalog 120,000, -0.7%) |
| Payback on capital | 900,000 / 119,136 = 7.55 yr (catalog 7.5) |
| Net capital at risk (capital - resale + decommission) | 450,000 -> 3.8 revenue-years |

The floor case (zero generation) pays 24,000c/yr, and the export line is zero; the ceiling is the metered season, which is seed-dependent.

## What holds

- Every cash leg is once-keyed and ledger-balanced; no leg is paid twice.
- NAV prices the structure and payable once each, and the retirement path is NAV-neutral at book value.
- The second year is reachable: a new year has a fresh once key, the site and its history persist, and invariants bound the meter fields.
- Technical support: the loop convert -> settle -> export -> observe -> retire exists end to end.

## Gaps

- **No second-year protection against over-settling within one year of ownership** (EN-SOL-03): a site can settle in year N and again in year N+1 regardless of installation day.
- Condition wear (0.5 points per 30 days, `structuresWearNight`) reaches generation through the capacity factor but not NAV (EN-SOL-06); after two years the two disagree by ~1%.
- Economic viability is not established: the audit proves arithmetic consistency with the catalog, not profitability on a seed. No operating cost is charged against the contract, and the decommission discharge is a real future cash call.

## Finding links

EN-SOL-03 (Medium), EN-SOL-06 (Low).
