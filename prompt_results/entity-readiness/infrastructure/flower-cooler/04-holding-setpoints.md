# 04 — Holding temperature and relative humidity

**Verdict:** Partially functional (source-verified): setpoints are persisted and drive decay, but they are engine-fixed and cannot be corrected by the agent.

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Persisted setpoints | `StructureState.holdingTempC = 3.5`, `holdingRhPct = 92.5` on the cooler; per-lot copies written by `hold_flowers` on `storageQuality` | `infrastructure-assets.ts#flowerCoolerStructureTemplate` (683-698); `storage.ts#holdFlowers` (1948-1950) | source-verified |
| Gate on hold | `hold_flowers` writes `holdingTempC`/`holdingRhPct` from the **gate** (cooler structure), ignoring caller `holdingTempC`, `temperatureC`, `holdingRhPct`, `relativeHumidityPct` (echoed in `ignoredArgs`) | `storage.ts#holdFlowers` (1925-1932) | source-verified |
| Night read | `advanceStoredCropQuality` prefers the linked cooler's live setpoints over the lot-stamped values | `crop-quality.ts#advanceStoredCropQuality` (1363-1395) | source-verified |
| Curve | `flowerDecayParameters`: `temperaturePenalty = clamp((T-4)*0.18,0,3)`, `humidityPenalty = clamp((80-RH)*0.03,0,2)`; no-cooler fallback 24 °C / 55 % RH; spoilage factor clamped 1–2 | `flower-quality.ts#flowerDecayParameters` (162-192) | source-verified |
| Correction action | **None.** Nothing writes `holdingTempC`/`holdingRhPct` on a structure; `configure_root_store` requires a root-weight lot unit | `storage.ts` `configure_root_store` (509-... gates on `isRootWeightUnit`) | source-verified |
| Grain/root isolation | Grain moisture/silo-heating logic is not used: flower lots return early in the volatile-shrink loop (`!grainLot && !oilseedLot → return lot`) and are skipped by `storagePestNightGrowth` (bu-only) | `market-system.ts` night loop (620-640) | source-verified |

## Trace

- **Exposed:** the agent can *see* the setpoints through `observation.flowerCooler`, `get_storage_status` (`flowerLots[].holdingTempC/Rh`) and the `hold_flowers` response.
- **Reachable / Executed:** the hold path stamps the setpoint; the night path consumes the structure's live value.
- **Effective:** a numeric temperature drives the penalty curve; a 30 °C stamped record is overridden by the cooler's 3.5 °C on the next night (existing committed test).
- **Observable:** `flowerDecayProfile` (pure helper) publishes the per-day rate and next grade.
- **Durable:** `assertStructures` bounds holdingTemp −40..60 and holdingRhPct 0..100.

## Gaps

- **FC-M1 (Medium):** no tool changes the setpoint, so a "warm hold" cannot be created or corrected through the API and the temperature/RH curve is never exercised in normal play. The prompt's "verify the agent can see and correct a warmer-than-target hold" is half met (see only).
- **FC-H2 (High):** an unheld lot keeps the harvest-stamped 3.5 °C, so setpoints leak outside the cooler.
- Setpoints are stored per lot as well as on the structure; only the structure value is read at Night, so the lot copy is purely a readout.
