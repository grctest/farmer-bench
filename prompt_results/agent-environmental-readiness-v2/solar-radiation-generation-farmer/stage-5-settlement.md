# Stage 5 — Settlement

Do varying electrons settle real revenue (`settleEnergyContracts`,
`ENERGY_ECONOMICS`)?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `settle_energy_contracts` tool (`diversification.ts:262`) |
| Reachable | Yes | Registered |
| Executed | Yes | `settleEnergyContracts` (`diversified-enterprises.ts:766`) |
| Effective | Yes | Posts cash to `other_income` (`845-857`) |
| Observable | Partial | Returns season total, kWh, export; but no season-to-date view |
| Settled | Yes | `lastSettledYearIndex` recorded (`879-899`) |
| Repeatable | Yes | Once per year (`ALREADY_SETTLED`) |

## Per-stage trace

- Tool builds season solar by summing `regimeWeatherForDay` over all
  `ENERGY_SETTLEMENT_DAYS = 365` days (`diversification.ts:269-284`).
- `settleEnergyContracts` derives `resourceKwh` from solar and capacity
  (`diversified-enterprises.ts:809-812`), applies structure condition
  (`808`, `813`), splits export vs contracted (`820-821`), and pays
  `max(floor, contractedKwh * buyCents)` (`824-838`).
- Grid export goes to the separate power-export meter (`907-909`), avoiding
  double settlement.
- Structure condition derates capacity (`energyCapacityFactor`,
  `diversified-enterprises.ts:122-126`).

## What works

Settlement is radiation-driven and posts real cash; the ledger and meter split
are correct.

## What is broken/missing

The season total is computed for the **whole year no matter what day it is**, and
the call marks the year settled. So an agent on day 1 collects a full season's
revenue derived from weather it has not experienced (finding H1).
