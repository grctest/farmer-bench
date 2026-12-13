# Stage 3 - Generation physics

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does wind settlement use `capacityKw x performanceRatio x 8760 x windMultiplier`, never the solar helper, derate by condition, persist integer kWh, price integer cents, and refuse a caller-supplied kWh?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `settle_energy_contracts` (`markets`, `M/A/E`), order 132 (`diversification.ts:259`). |
| Schema | Generated fallback; the description names no kWh, multiplier, price or share argument as authoritative, and the handler reads no args. |
| Handler | `diversification.ts:267-296`: `windMultiplier = windResourceMultiplier(windSeasonMeanMs(365, day => weather.windMs))` and both are passed to the engine. |
| Engine | `settleEnergyContracts` (`diversified-enterprises.ts:855`): wind branch `resourceKwh = capacityKw * performanceRatio * 8760 * seasonWindMultiplier` (`:902-905`); `energyKwhForDay` is only the solar branch (`:905`). |
| Multiplier | `ENERGY_WIND_REFERENCE_MS = 6` (`:143`); `windResourceMultiplier(m) = clamp(m/6, 0.4, 1.6)` (`:146-149`); `windSeasonMeanMs` averages finite daily readings and returns 6 when none resolve (`:152-165`); settlement clamps the multiplier to `[0, 2]` (`:886-889`). |
| Condition | `energyCapacityFactor(condition)` multiplies wind output too (`:901`, `:906`). |
| Integer quantities | `Math.round` for kWh (`:906`), export (`:909`) and cents (`:928`). |
| Caller-proofing | Capacity/PR from the persisted site; multiplier from state weather; price from `catalogPowerPrices()`. |
| Persisted meter | `lastSettledWindMultiplier` (invariant 0..2, `invariants-extra.ts:285-288`), `lastSettledKwhGenerated`, `lastSettledConditionFactor`. |
| Observation | `get_enterprise_status` reports `lastSettledWindMultiplier`, `energyWindReferenceMs`, today's `windMs`. |
| Ledger / NAV | Contracted revenue posts `cash`/`other_income` under a site-year once key; export share is credited to the meter. |
| Exact symbols | `windResourceMultiplier`, `windSeasonMeanMs`, `ENERGY_WIND_REFERENCE_MS`, `settleEnergyContracts`, `energyCapacityFactor`. |

## Trace

1. The handler averages the regime-aware daily wind series (the regime multiplier is already inside `windMs`) over 365 days.
2. The linear capacity-factor curve maps that mean to a bounded multiplier; the engine clamps it again.
3. kWh = 6 x 0.35 x 8760 x multiplier = 18,396 x multiplier per acre, rounded after the condition factor.
4. The 50% export split and the 40% floor then apply exactly as for solar.

## Arithmetic (per acre, source constants)

| Mean wind | Multiplier | kWh | Contracted | Export | Total cents |
|---|---|---|---|---|---|
| 2.4 m/s (floor) | 0.40 | 7,358 | 32,000 (floor) | 29,432 | 61,432 |
| 3.0 | 0.50 | 9,198 | 36,792 | 36,792 | 73,584 |
| 3.6 | 0.60 | 11,038 | 44,152 | 44,152 | 88,304 |
| 4.0 | 0.67 | 12,264 | 49,056 | 49,056 | 98,112 |
| 6.0 (reference) | 1.00 | 18,396 | 73,584 | 73,584 | 147,168 |
| 9.6 | 1.60 | 29,434 | 117,736 | 117,736 | 235,472 |

Floor = 160,000 x 0.4 x 0.5 = 32,000c.

## What holds

- The wind branch is distinct from `energyKwhForDay`; the solar helper is not credited for wind.
- The multiplier is persisted and invariant-bounded.
- Units and integer rounding are consistent; the caller cannot supply kWh.

## Gaps

- `windSeasonMeanMs` defaults to the 6 m/s reference (multiplier 1.0) when no day resolves, which overpays relative to the 0.4 floor rather than failing closed. EN-WIN-12.
- The linear mean-wind multiplier does not model the cubic power curve; it is a documented bounded capacity-factor curve, not a physical turbine curve (calibration note, stage 4).
- `data.conditionFactor` reports only the first site; `lastSettledSolarMjTotal` is stamped on wind sites (EN-WIN-11).

## Finding links

EN-WIN-11 (Low), EN-WIN-12 (Low).
