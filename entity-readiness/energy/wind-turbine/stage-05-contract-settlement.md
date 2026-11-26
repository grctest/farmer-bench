# Stage 05 — Contract settlement — wind turbine site

Gate classification: **Pass for once-only posting and floor logic; source-derived proof only**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: one settlement per site-year | `diversified-enterprises.ts#settleEnergyContracts:734-746`, stamp `:831` |
| source-verified: private 40% floor and 8¢ tariff | `diversified-enterprises.ts:102-103`, `power-system.ts#POWER_BUY_CENTS_PER_KWH:38` |
| source-verified: wind floor uses 160,000¢/acre × 0.4 | `diversified-enterprises.ts:781-789` |
| source-verified: duplicate returns `ALREADY_SETTLED` | `diversified-enterprises.ts:738-746`; code registered |
| source-verified: single balanced posting | `diversified-enterprises.ts:796-808` |
| source-verified: no caller price/kWh argument | `diversification.ts#settle_energy_contracts:125-164` |

## Full implementation trace

Public tool/action: `settle_energy_contracts` (markets, M/A/E, order 132).
Schema/registration: one entry; generated closed schema with no economic arguments; registry uniqueness asserted.
Availability: M/A/E in all states; with no sites returns `NO_ENERGY_SITES` + `convert_field_to_energy` hint; with all sites settled returns `ALREADY_SETTLED`.
Handler → engine mutation: handler builds `EnergySettlementWeather` from state-derived seed/weather and calls the engine; no caller value reaches revenue.
Engine mutation: due sites filtered by `lastSettledYearIndex !== clock.yearIndex`; for wind, `kwhGenerated = round(6 × 0.35 × 8760 × windMultiplier × conditionFactor)` per acre-equivalent capacity; `revenueCents = max(round(annualRevenueCents × 0.4), round(kwh × 8))`; posts cash once; stamps settlement fields; credits export meter with half the kWh.
Scheduler/Night: no automatic annual settlement; a correct agent must call the tool before year end; no deadline is emitted (F-09).
Observation/alert: status shows `lastSettledYearIndex`; opportunity catalog misroutes meter settlement to this tool (F-08).
Ledger/NAV/settlement: single cash posting and export meter credit; NAV follows cash and structure.
Invariants: ledger/cash equality checked by hub; no cross-check of floor vs metered value.
Evidence class: source-verified; counterfactuals below are source-derived arithmetic.

## Counterfactual arithmetic (source-derived)

For 1 wind acre, floor = 160,000 × 0.4 = **64,000¢**. At 6 m/s mean wind (`windResourceMultiplier` = 1) and condition 100: 6 × 0.35 × 8760 = 18,396 kWh → 147,168¢ metered, above floor. At 3 m/s the multiplier clamps to 0.4 → 7,358 kWh → 58,864¢, below floor, and the 64,000¢ floor controls; export cash falls to half the metered kWh in both cases. A second call in the same year posts nothing. Not runtime-probed.
