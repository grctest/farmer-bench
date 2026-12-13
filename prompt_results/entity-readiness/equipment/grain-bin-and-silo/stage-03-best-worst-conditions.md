# Stage 3 - Best and worst conditions

Verdict: **Fully functional** (source-verified; GB-02 applies to the heating input).

## Claim under test

Best is dry, cool, clean, aerated grain near 13-15% with a fresh prep; worst is wet, warm, dirty grain above 20%, a spread over two points, a failed/storm-damaged structure or crusted grain. `safeStorageMoisture`, `aerationEquilibriumMoisturePct`, `binPrepSpoilageMultiplier`, `binMixingSpoilageShare` and `siloHeatingRisk` must change persisted bushels and grade, and `buildObservation` must publish moisture, temperature, prep status and the next tool before commitment.

## Trace

| Condition | Live path | Class |
|---|---|---|
| Safe moisture | `src/farmbench/engine/drying.ts#safeStorageMoisture` 404+; consumed by wet-clock and risk readouts | source-verified |
| Aeration equilibrium | `#aerationEquilibriumMoisturePct` 1193+; `aerate` writes `withAerationMetadata` (storage.ts 1726-1732) | source-verified |
| Prep multiplier | `storage-logistics.ts#binPrepSpoilageMultiplier` 687-720 consumed at `market-system.ts` 630-645 | source-verified |
| Mixing | `#binMixingSpoilageShare` 1239-1252 (>2 points, +0.04/point, cap 0.25) consumed through `grainNightShrinkLoss` (`drying.ts` 647) | source-verified |
| Heating | `#siloHeatingRisk` 1050-1078 (grain >20% / >20 C / >24 h; oilseed >15 / >15 / >12) consumed at `market-system.ts` 680-710, with a real bushel loss (`siloHeatingLossBu`) plus `SILO_HEATING` notice | source-verified |
| Observation | `StorageObservation` (`src/farmbench/engine/observe.ts` 1569-1630): per-structure `used/free/condition/binBaited/prepFreshDaysRemaining/stormDamagePct/floodProtected/riskSummary{heating,sampleGradeSuspected,wetHolding}` and per-lot moisture, grade, wetHoldingHours, mycotoxinRiskIndex, siloHeatingRisk, enabling tool | source-verified |
| Empty-vs-stored prep | `binPrepSpoilageMultiplier` returns unprepped for a bin below 2% occupied (nothing to spoil) | source-verified |

## GB-02 (Medium): fixed 25 C warm-grain assumption

When a lot has no recorded `grainTemperatureC`, `src/farmbench/engine/market-system.ts` (~627) uses a local `PROVISIONAL_WARM_GRAIN_TEMP_C = 25` for the heating gate, and `src/farmbench/engine/drying.ts` 1773 defaults the pre-sale risk view to the same 25 C. `bin-entry.ts` 223-234 only stamps a temperature when the lot enters through that path, so older or transferred lots fall back to 25 C regardless of season, aeration history or holding temperature. That can trigger heating loss on a cold bin or hide it on a genuinely hot one.

Fix: derive the lot temperature from persisted holding/aeration metadata (`holdingTempC`, `withAerationMetadata`) with a provenance label, and only fall back to a documented seasonal default. Positive regression: an aerated 8 C lot does not trip the 20 C gate. Negative: a 30 C wet lot still trips it.

## Notes

- Grade is changed by storage days and conditions (stage 9), not only bushel shrink.
- Mycotoxin risk rises with moisture, warmth and hours (`mycotoxinRiskIndex`, drying.ts 1331+).
