# Stage 3 — Generation physics (`solar`)

**Verdict: Fully functional** (source-verified). The published formula, condition derate, integer quantities and caller-proof settlement inputs are present.

## Evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| `kWh = capacityKw × PR × solarMj / 3.6` | `diversified-enterprises.ts#energyKwhForDay` | source-verified | Executed / effective |
| 12 kW/acre × PR 0.8 for solar | `#ENERGY_METER_PROFILES.solar`; `#convertFieldToEnergy` sets `capacityKw`, `performanceRatio` | source-verified | Effective |
| `energyCapacityFactor = clamp(condition/100,0,1)` | `#energyCapacityFactor` | source-verified | Effective |
| Integer kWh and cents | `#settleEnergyContracts` uses `Math.round` on generation and revenue | source-verified | Settled |
| Caller cannot supply kWh at settlement | `#settleEnergyContracts` signature has weather totals only; `diversification.ts` order 132 invokes with state-derived weather; `power-system.ts#settlePowerExport` ignores `exportKwh` | source-verified | Caller-proof |

## Complete trace

- **Public tool/action and schema.** `settle_energy_contracts` (order 132, domain `markets`, phase `M/A/E`, generated fallback schema, handler `invoke: (state) => ...`) takes no caller economics or kWh. The companion read `get_enterprise_status` exposes `capacityKw`, `performanceRatio` and `conditionFactor`.
- **Registration / availability predicate.** Single registration; no availability predicate. Day-365 gating happens in the engine, not the registry.
- **Handler.** The tool sums `energySeasonSolarMjTotal(365, day => regimeWeatherForDay(state, day)?.solarMj ?? NaN)` and builds a wind multiplier, then calls `settleEnergyContracts(state, state.clock, { solarMjSeasonTotal, windMultiplier })`. No caller key can reach the handler.
- **Engine mutation.** For a solar site: `capacityKw = site.capacityKw ?? acres × 12`, `performanceRatio = site.performanceRatio ?? 0.8`, `conditionFactor = energyCapacityFactor(structure?.condition ?? 100)`, `resourceKwh = (capacityKw × performanceRatio × seasonSolarMj) / 3.6`, `kwhGenerated = Math.round(resourceKwh × conditionFactor)`. `exportKwh = round(kwh × 0.5)`, `contractedKwh = max(0, kwh − exportKwh)`. Stamps `lastSettledKwhGenerated`, `lastSettledConditionFactor`, `lastSettledSolarMjTotal` on the site.
- **Scheduler/Night caller.** None; settlement is synchronous and agent-invoked. The derived power-availability bucket is refreshed through `applyPowerAvailabilityBucket` when crediting exports (opt-in only).
- **Persisted state and invariants.** Meter stamps persist on each `EnergySite`; `assertDiversifiedState` validates `capacityKw ≤ 10,000`, `0 ≤ performanceRatio ≤ 1`, and finite non-negative settled solar/kWh/condition stamps, so a corrupt meter cannot inflate NAV.
- **Observation/alert.** `get_enterprise_status.energySiteStatus.conditionFactor` and `energyPaybackYears`/`navDeltaCentsPerAcre` disclose the derate; no alert is required for physics.
- **Ledger/NAV settlement.** `revenueCents` posts once per site-year; `exportKwh` is credited to the power meter (stages 5–6). `energyCapacityFactor` reaches NAV only indirectly through storm-condition→resale, not as its own bucket (stage 7, SO-NAV-CAPACITY).
- **Exact source symbols.** `src/farmbench/engine/diversified-enterprises.ts#energyKwhForDay`, `#energyCapacityFactor`, `#ENERGY_METER_PROFILES`, `#settleEnergyContracts` lines 947–985, `#energySeasonSolarMjTotal`; `src/farmbench/tools/registry/diversification.ts#regimeWeatherForDay`, order 132; `src/farmbench/engine/power-system.ts#creditPowerExportMeter`, `#settlePowerExport`; `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`.

## Arithmetic check (source-derived)

At 1 acre and ~15.3 MJ/m²/day: daily ≈ 12 × 0.8 × 15.3 / 3.6 ≈ 40.8 kWh; over 365 days ≈ 14,892 kWh before condition derate. At 50% condition, `kwhGenerated ≈ 7,446`, `contractedKwh ≈ 3,723`, and contracted revenue = max(floor 24,000¢, 3,723 × 8¢ = 29,784¢). These are arithmetic consequences, not runtime observations.

## Findings

None at this stage. Caller-supplied `generatedKwh` on `get_power_status` is advisory-only (feeds `standalonePowerSurplusKwh`, which has no production posting caller) and cannot override settlement (`settlePowerExportTool` echoes it as ignored).

[Back to index](README.md).
