# Stage 4: Holding temperature and relative humidity

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | build and `holdFlowers` report `holdingTempC`/`holdingRhPct`; `get_storage_status` reports lot setpoints |
| Reachable | PASS | setpoints come from the persisted structure through `flowerCoolingGate` |
| Executed | PASS | `holdFlowers` stamps setpoints and owning structure onto `storageQuality` |
| Effective | PASS | `advanceFlowerQuality` uses persisted temperature/RH in the nightly decay curve |
| Observable and recoverable | PARTIAL | a warm hold cannot be corrected by any public action (FC3-FIXED-SETPOINTS) |
| Settled and durable | PASS | structure setpoints persist on `StructureState`; lot copies bounded by invariants |
| Repeatable and economical | PARTIAL | energy cost derives from setpoints but agent cannot trade them off |

## Trace

- **Persisted setpoints:** `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` fixes `holdingTempC: 3.5`, `holdingRhPct: 92.5`; `#buildFlowerCoolerStructure` writes them into the `StructureState`, and `#flowerCoolingGate` reads them with spec fallbacks (lines ~472–480). `src/farmbench/engine/state/storage-state.ts#StructureState` declares all three fields.
- **Entry gate only:** `holdFlowers` (storage.ts ~1812–1843) writes the cooler-derived values onto `lot.storageQuality` and echoes caller temperature/RH keys as ignored. No caller label can forge a hold.
- **Decay driver:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (lines ~1322–1328) passes `linkedCooler.holdingTempC/holdingRhPct` into `advanceFlowerQuality`; `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` (lines ~164–176) computes `temperaturePenalty = clamp((temp - 4)*0.18, 0, 3)` and `humidityPenalty = clamp((80 - rh)*0.03, 0, 2)`; at 3.5 °C/92.5 % RH both are 0 → `decayPerDay = 1`. Without a cooler the inputs are `NO_COOLER_TEMPERATURE_C = 24`, `NO_COOLER_RH_PCT = 55` → `decayPerDay ≈ 4.75`.
- **Correctability:** no tool writes `StructureState.holdingTempC`/`holdingRhPct` after build. A warmer-than-target hold cannot be fixed or chosen (FC3-FIXED-SETPOINTS).
- **No grain logic misapplied:** `src/farmbench/engine/market-system.ts` Night shrink explicitly skips non-grain/non-oilseed lots (`if (!grainLot && !oilseedLot) return lot;`, line ~612), so bunch lots are not charged 13–15 % grain moisture, silo heating or root-cellar humidity decay. `binEntryAllowed` remains a human confined-space procedure and is not used for bunch intake.
- **Failure propagation:** `holdingMode` in `advanceStoredCropQuality` is derived only from `structure.condition > 20`, so an asset-level `failed` flag does not force the warm curve (FC3-FAILED-COOLER-NO-DECAY, stage 5).

## Entity-specific checks

- Setpoints persisted: **yes** (source-verified).
- `coolBunches`-equivalent moves cut stems only through the entry gate: **yes** (`holdFlowers` + `flowerCoolingGate`).
- Agent can see and correct a warm hold: **see yes / correct no** (FC3-FIXED-SETPOINTS).
- Temperature/RH—not grain moisture—drives quality: **yes** (source-verified).

## Findings

- FC3-FIXED-SETPOINTS (Medium), FC3-FAILED-COOLER-NO-DECAY (High, stage 5). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
