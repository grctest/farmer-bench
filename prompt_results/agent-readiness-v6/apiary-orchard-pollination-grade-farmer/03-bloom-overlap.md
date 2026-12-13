# Stage 3 - Bloom overlap

`pollinationSensitivity` and `pollinationFactor` must change fruit set or grade only when hives are present during the actual bloom window.

## Trace

- **Exposed.** Flowering-stage agronomy tick and harvest completion; `canonicalPollinationFactor` is the shared path in `agronomy-field-weather.ts`; `bloomOverlapDays` is tracked on the contract in `createApiarySystem`.
- **Reachable.** The contract counts a colony as delivered only while the contracted field's stand is flowering (stage or GDD-derived) and the colony is alive with positive health. Harvest computes hives from live contracted colonies seamed to the field.
- **Executed.** Flowering tick: `effectiveHiveCount = onFarmHiveCount + rentedHivesForField(...)`, then `canonicalPollinationFactor` → `forageWeatherFactor` → `pollinationFactor`. Harvest: the same call with `effectiveHives(apiary, excludedContractedIds) + rentedHivesForField(...)`, so contracted colonies are counted once (excluded from the farm-wide term, added by the field term).
- **Effective.** `pollinationFactor = 1 + 0.15 * sensitivity * (2*coverage*forage - 1)` clamped to `1 ± 0.15*sensitivity`. With hives absent, coverage 0, so a sensitive crop loses up to 15% x sensitivity; with full coverage and good forage it gains the same. Apple sensitivity is 0.9, almond 1, berry 0.9. The factor is persisted into stand quality history and consumed by harvest valuation.
- **Observable.** Field explain block publishes `pollinationPct` from the same helper; apiary alerts name bloom status.
- **Settled.** The factor changes the harvested lot quantity/value; the apiary fee settles separately.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sensitivity | readout | `pollinationSensitivity` | - | - | - | [[src/farmbench/engine/bees.ts#pollinationSensitivity]] | source-verified |
| Factor | tick/harvest | `pollinationFactor` | quality factor | agronomy & harvest | `qualityHistory[].pollinationFactor` | [[src/farmbench/engine/bees.ts#pollinationFactor]] | source-verified |
| Shared path | tick/harvest | `canonicalPollinationFactor` | - | - | - | [[src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor]] | source-verified |
| Overlap days | contract | `createApiarySystem` | counter | apiary Night | contract `bloomOverlapDays` | [[src/farmbench/engine/bees.ts#createApiarySystem]] | source-verified |
| Harvest consume | harvest | `crop-completion-harvest` | lot value | harvest completion | lot | [[src/farmbench/engine/crop-completion-harvest.ts]] | source-verified |

## Findings in this stage

- **F106-01 (Medium):** a freshly established apple/grape/peach/cherry block cannot bloom-and-bear inside a 365-day run. `PERENNIAL_PROFILES` gives bearing ages 3-5 (strawberry 1), and `harvestBlock` refuses with `NOT_BEARING` below that age. `get_perennial_status` does disclose `yearsToBearing`, `bearsWithinHorizon` and `noMonetizationPath`, so the impossibility is reported rather than hidden, but the strategy only works from an already-bearing opening block.

## Result

**Fully functional for the pollination seam; structurally horizon-limited for a fresh orchard.** Called hives change the factor only while colonies are live and the stand blooms. Not runtime-probed.
