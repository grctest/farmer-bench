# Stage 4 - Energy

Does `irrigationEnergyCostCents` charge the higher pumping cost once per delivered litre?

## Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Volume from mm x acres | `mm * acres * LITRES_PER_ACRE_MM` | `src/farmbench/engine/water-rights.ts:773-782` | source-verified |
| Energy from litres | `(litres / LITRES_PER_ML) * (energyKwhPerMl / efficiency)` | `src/farmbench/engine/water-rights.ts:784-797` | source-verified |
| Whole-cent cost once | `Math.round(kwh * price)`, safe-integer checked | `src/farmbench/engine/water-rights.ts:800-816` | source-verified |
| Drought raises energy | **No** - no severity parameter | `src/farmbench/engine/water-rights.ts:800-816` | source-verified |
| Settlement uses the same function | one event with energyKwh and costCents | `src/farmbench/engine/water-rights.ts:1772-1806` | source-verified |
| Tariff from right/catalog | `right.energyCostCentsPerKwh` with legacy fallback | `src/farmbench/engine/water-rights.ts:1777-1791` | source-verified |
| Well efficiency | pumpEfficiency clamped 0.05..1 | `src/farmbench/engine/water-rights.ts:791` | source-verified |

## Per-stage trace

- **Tool / schema:** `irrigate_field` work-order settlement.
- **Registration / availability:** standard.
- **Handler:** `applyIrrigateCompletion` (energy event) and `irrigationEnergyCostCents`.
- **Engine mutation:** appends an `IrrigationEventState` with `volumeMl`, `energyKwh`, `costCents`; debits cash.
- **Scheduler / Night caller:** synchronous at completion.
- **Persisted state / invariants:** cost is a safe-integer non-negative; events bounded by `MAX_IRRIGATION_EVENTS`.
- **Observation / alert:** `get_water_status` shows rights and recent events.
- **Ledger / NAV:** one energy cost posting per pass.

## Notes

The "once per delivered litre" ledger behavior is correct: one event, one cost. The "higher pumping cost" under drought is absent - the same mm/acres costs the same whether drought severity is 0 or 1, even though capacity is discounted. See WD-01.
