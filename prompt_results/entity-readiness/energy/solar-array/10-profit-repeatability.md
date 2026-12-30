# 10 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `solar` through 900,000¢/acre capital,
10% decommission, generation by `solarMj`, the 40% contracted floor, the 50%
export share and 8¢/kWh, then repeat a second year to prove condition, meter and
settlement history persist and `assertStateInvariants` holds. Report technical
support and economics separately.

## Fixed-seed year reconciliation (source arithmetic, 1 acre)

Parameters: seed `solar-array-audit-2026`, opening `buildStartingState`
(standard ruleset), horizon year 0 days 1–365, empty 1-acre field, no regime
shift (neutral).

| Line | Formula / symbol | Value |
|---|---|---|
| Capital | 900,000¢/acre | 900,000¢ |
| Decommission liability | `capital × DIVERSIFIED_DECOMMISSION_SHARE(0.1)` | 90,000¢ |
| Structure resale basis | `capital × DIVERSIFIED_RESALE_SHARE(0.6)` at condition 100 | 540,000¢ |
| Capacity | `acres × 12 kW/acre` | 12 kW |
| Performance ratio | `ENERGY_METER_PROFILES.solar.performanceRatio` | 0.8 |
| Season solar | `ENERGY_SETTLEMENT_DAYS(365) × AMES_ANCHOR(15.3)` | ≈ 5,584.5 MJ/m² |
| Metered kWh | `12 × 0.8 × 5584.5 / 3.6` | ≈ 14,892 kWh |
| Export kWh | `round(14,892 × 0.5)` | ≈ 7,446 kWh |
| Contracted kWh | `14,892 − 7,446` | ≈ 7,446 kWh |
| Contracted revenue | `max(24,000 central floor, 7,446 × 8)` | ≈ 59,568¢ |
| Export revenue | `7,446 × 8` (export tariff) | ≈ 59,568¢ |
| Total metered revenue | contracted + export | ≈ 119,136¢ |
| Year-1 cash effect | `−900,000 + 119,136` | ≈ −780,864¢ |
| Advertised NAV delta | `540,000 + 120,000 − 900,000 − 90,000` | −330,000¢/acre |
| Payback | `900,000 / 119,136` | ≈ 7.55 yr (advisory 7.5) |

**Worst-case floor**: if season solar falls far below the anchor the contracted
leg is floored at `round(120,000 × 0.4 × 0.5) = 24,000¢`, plus whatever export
the meter produced.

**Condition**: at condition 100 `energyCapacityFactor = 1`; a 50% storm write-down
halves metered kWh and halves the structure resale (both use `condition/100`).

## Technical support (separate)

**Partially functional (source-verified).** Every stage of the loop is present
and wires through to persisted state and a real ledger settlement. In addition:

- `settleEnergyAtYearEndNight` (`systems.ts:146`) auto-settles contracts and
  export at day 365 Night, so a forgotten manual call does not strand the year.
- `assertStateInvariants` (`invariants.ts:256`, incl. `assertDiversifiedState`)
  runs after every tick (`tick.ts:121`) and rejects a bad energy meter.
- Repeating durability is keyed on `clock.yearIndex` (`energySettlementOnceKey`,
  `lastSettledYearIndex`), so a second crop year settles independently while
  retaining `lastSettledKwhGenerated`, `lastSettledConditionFactor`, meter
  balances and the ledger once keys. However, a **365-day horizon** only covers
  year 0 and cannot exercise the second settlement; that requires a 730-day
  horizon, which was not run.

## Economics (separate)

**Source-derived only; not probed.** At the Ames anchor the per-acre payback is
~7.55 years and year-one NAV is negative (−330,000¢/acre), which is the expected
capital-heavy profile for a 20-year asset. The catalog's 120,000¢/acre revenue
reference is consistent with the metered formula at 8¢/kWh (≈119,136¢), so the
advertised economics are not overstated. A fixed-seed run could land above or
below the anchor (drought ≈ ×1.15, wet ≈ ×0.7, heat ≈ ×1.1, cool ≈ ×0.85), which
is why one seed does not establish profitability.

## Invariants checked

- `assertDiversifiedState`: caps (20 energy sites), `annualRevenueCents ≥ 0`,
  `decommissionLiabilityCents ≥ 0`, meter bounds (`capacityKw` ≤ 10,000,
  `performanceRatio` 0–1, `lastSettledConditionFactor` 0–1).
- `assertStateInvariants`: summary + full hub after every tick; ledger balance
  reconciliation; NAV breakdown reconciliation via `assertNavBreakdownReconciles`.
- Gap: `assertDiversifiedState` does not validate energy-site id uniqueness,
  `installedDay` bounds, positive `acres` or the field/structure link
  (**SO-05**, Low).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| One-year arithmetic reconciles with published constants and formulas | source-verified | stages 01–07 |
| Year-end Night settles contracts and export | source-verified | `systems.ts:146-206` |
| Second year is independent by `yearIndex` and history persists | source-verified | `energySettlementOnceKey`, `lastSettledYearIndex` |
| A 365-day horizon cannot run the second settlement | source-verified | `clock.ts` year length; `ENERGY_SETTLEMENT_DAYS` |
| `assertStateInvariants` runs on every tick | source-verified | `tick.ts:121` |
| Energy-site invariant validation has gaps (SO-05) | source-verified | `invariants-extra.ts:292-358` |

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Technical support: **partially functional at source**
- Economic result: **source-derived ~7.55-year payback; not probed**
- Open findings: SO-02, SO-03, SO-04, SO-05, SO-06, SO-07
