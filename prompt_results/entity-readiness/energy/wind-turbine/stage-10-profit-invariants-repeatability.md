# Stage 10 - Profit, invariants and repeatability

**Verdict: Partially functional.**
**Evidence class: source-verified arithmetic; no runtime probe was performed.**

## Question

Can a fixed-seed wind year be reconciled through capital, decommission, `capacityKw x PR x 8760 x multiplier`, the floor, 50% export and 8c/kWh, and does a second year persist condition, meter and settlement history with invariants holding?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Capital | 1,400,000c/acre, once (`energy-capital:`). |
| Decommission | 140,000c/acre booked once, read once through NAV, discharged once. |
| Generation | `round(6 x 0.35 x 8760 x multiplier x conditionFactor)` kWh/acre. |
| Contracted | `max(32,000, round(contractedKwh x 8))`. |
| Export | `round(exportKwh x 8)` via the meter. |
| Once keys | `energy-settlement:`, `power-export-settlement:`, `decommission-book:`, `decommission-discharge:`. |
| Invariants | `assertDiversifiedState` (meter bounds, cap, PR), power seam, ledger balance through `runTick`. |
| Year boundary | Settlement stamps and structure condition persist; next year has a fresh once key. |
| Observation | `get_enterprise_status` history; `get_power_status` export history. |
| Exact symbols | `settleEnergyContracts`, `settlePowerExport`, `retireDiversifiedEnterprise`, `computeNav`, `assertStateInvariants`. |

## Reconciliation (1 acre, source arithmetic by multiplier)

| Multiplier | Gross cents | vs catalog 160,000 |
|---|---|---|
| 0.40 (floor binds) | 61,432 | 38% |
| 0.60 | 88,304 | 55% |
| 0.67 | 98,112 | 61% |
| 1.00 (reference) | 147,168 | 92% |
| 1.60 | 235,472 | 147% |

Payback on capital: 1,400,000 / gross. At 0.6 -> 15.9 yr; at 1.0 -> 9.5 yr; catalog implies 8.75 yr. The daily generator's annual mean wind is roughly 3.5-4 m/s (each day is `2 + 3 x uniform(0,1)` plus convective gust), i.e. multiplier ~0.58-0.67, so the expected first-year payback is ~14-16 years, not 8.75. The multiplier is seed- and regime-dependent, so this is an expectation from source, not a measured run.

## What holds

- Every cash leg is once-keyed and ledger-balanced.
- NAV prices structure and payable once; retirement at book value is NAV-neutral.
- A second year is reachable: fresh once key, persisted meter and history, bounded fields.
- Technical support: convert -> settle -> export -> observe -> retire exists end to end.

## Gaps

- **Published economics vs metered physics** (EN-WIN-05): the catalog 160,000c/acre needs ~6.5 m/s mean wind; the generator's expected mean is much lower, so the advertised payback is optimistic. Source arithmetic, reported under economics only.
- No ownership-window proration and no deadline alert (EN-WIN-03).
- Condition reaches generation but not NAV (EN-WIN-07).
- Economic viability is not established: no operating cost is charged, decommission is a future cash call, and one seed cannot establish profitability.

## Finding links

EN-WIN-03 (Medium), EN-WIN-05 (Medium), EN-WIN-07 (Low).
