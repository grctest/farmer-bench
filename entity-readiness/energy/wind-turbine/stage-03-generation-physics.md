# Stage 03 — Generation physics — wind turbine site

Gate classification: **Pass for formula and caller-proofing; Partial for cross-technology comparability (F-06)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: wind formula `capacityKw × PR × 8760 × windMultiplier` | `diversified-enterprises.ts#settleEnergyContracts:769-772` |
| source-verified: `energyKwhForDay` is the solar helper, not used for wind | `diversified-enterprises.ts#energyKwhForDay:106-115`, wind branch `:770` |
| source-verified: `windResourceMultiplier` clamped 0.4..1.6 around 6 m/s | `diversified-enterprises.ts#windResourceMultiplier:141-144`, `#ENERGY_WIND_REFERENCE_MS:138` |
| source-verified: `energyCapacityFactor = clamp(condition/100,0,1)` reaches persisted meter | `diversified-enterprises.ts:118-121,768,773,843` |
| source-verified: integer kWh/cents, no caller kWh | `diversified-enterprises.ts:773-789`, `diversification.ts:125-164` |
| source-verified: wind vs solar window asymmetry | `diversified-enterprises.ts:769-772` vs `diversification.ts:139-143` (F-06) |

## Full implementation trace

Public tool/action: `settle_energy_contracts` (markets, M/A/E, order 132).
Schema/registration: single entry; generated closed schema has no kWh/price argument; TOOL_REGISTRY uniqueness asserted.
Availability: offered in M/A/E regardless of sites; no hidden caller-forged generation value.
Handler → engine mutation: handler derives seed and calls `weatherForRunDay` per day up to `clock.day`, computes `windMultiplier = windResourceMultiplier(windSeasonMeanMs(dayCount, windMs))` and passes `{solarMjSeasonTotal, windMultiplier}` to the engine. No caller-supplied kWh or tariff.
Engine mutation: for wind, `resourceKwh = capacityKw × performanceRatio × 8760 × seasonWindMultiplier`; `kwhGenerated = round(resourceKwh × conditionFactor)`, where condition comes from the matching structure; export kWh = round(0.5 × kwh); metered cents = round(kWh × 8); revenue = max(40% × annualRevenue, metered). Persists `lastSettledWindMultiplier`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`.
Scheduler/Night: generation is synchronous at settlement; `runNightAutomations` only advances outages/wear. Condition derates generation after storm damage.
Observation/alert: `get_enterprise_status` shows persisted meter fields; `buildObservation` shows counts and a meter quote but no wind multiplier or generation basis (F-09).
Ledger/NAV/settlement: one cash/other_income posting; `creditPowerExportMeter` adds export kWh; structure condition affects NAV once through scoring.
Invariants: site validity checked by `assertDiversifiedState`; meter fields unchecked (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

Wind generation uses its own full-year multiplier path and never calls the solar helper. Formula, rounding and caller-proofing pass; comparability with solar and observability of the multiplier do not (F-06/F-09).
