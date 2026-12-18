# Stage 3 — Bloom and tending

**Audit config (all rows below):** seed `1` (recorded, **not executed**), ruleset `realism_v1`, opening scenario `standard`, horizon 365 days / 1,460 ticks. Runtime behavior **not re-probed**.

**Stage verdict: Fully functional (source-verified technical support).** `flowering` is reached through canonical GDD, both flower ids route into the calibrated flowering-heat rule, and stand health/weather stress is stamped into a persisted florist grade at harvest rather than left as an advisory note.

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariant | Source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Flowering stage from GDD | `get_field_status`, `get_crop_guide` reads | phase `*`, read-only | `stageForStandGdd` holds a flower stand at `flowering` from `0.5 × target` with no upper grain_fill/mature clamp | Night `advanceStandDay` → `advanceCropStandTick` | `stand.stage`, `gddAccrued`, `qualityHistory` | `engine/phenology.ts#stageForGdd` (534), `#stageForStandGdd` (650), `#STAGE_GDD_FRACTIONS` (180), `#FLOWERING_GDD_FRACTION` (198) | source-verified |
| Heat at flowering lowers grade | scouting / status reads | — | `floweringHeatGroup` routes `cut_flowers`/`sunflower_flowers` to `FLOWERING_HEAT_RULES[cropId]`; `flowerHarvestGrade` subtracts `(min+max)/2 × hotDays` | Night heat kill accumulates `floweringHotDays` | `stand.floweringHotDays` → lot grade | `engine/crop-zones.ts#floweringHeatGroup` (1744, 1776-1777); `engine/timing-curves.ts#FLOWERING_HEAT_RULES` (585, 657, 666); `engine/flower-quality.ts#flowerHarvestGrade` (56-80) | source-verified |
| Scouting / spray / irrigation / greenhouse / beneficials | `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, `release_beneficials` | single registry entries each, phase `M/A/E` (reads `*`) | generic crop handlers operate on flower stands via `CROP_IDS`; spray label/REI and weather-window gates are the shared ones | `runScheduler` work orders; Night quality pass | `field.cropStand.cumulativeQuality`, label/REI state | `tools/registry/field-work.ts`, `greenhouse.ts`, `registry-work-orders.ts`; `engine/phenology.ts#dailyQualityProduct` | source-verified |
| Weather window into live quality | `get_field_weather`, `get_field_status` | phase `*`, read-only | `gddForDay` only accrues while trafficable/thermal gate open; stress folds into daily quality | Night agronomy pass | `stand.cumulativeQuality`, `qualityHistory` | `engine/phenology.ts#gddForDay`, `#dailyQualityProduct`; `engine/crop-kill-gates.ts#evaluateCropKillGates` | source-verified |
| State-derived grade snapshot | `get_inventory`, `get_observation` | phase `*` | `harvestQualityOverlay` calls `evaluateFlowerQuality` with stand health, infection, hail/frost, water stress, delayed days, floweringHotDays | — | `lot.storageQuality.flowerQuality`, `lot.grade` | `engine/crop-quality.ts#harvestQualityOverlay` (921), `evaluateFlowerQuality` call; `engine/flower-quality.ts#evaluateFlowerQuality` (85) | source-verified |

## Complete trace

- **Exposed:** all tending tools are single registered entries in `registry.ts#orderedTools`; no flower-specific `manage_flower` tool is advertised (the persona uses the generic crop tools plus `manage_storage action=hold_flowers` / `hold_produce`).
- **Reachable:** `CROP_IDS` includes both flower ids, so crop-scoped scouting/spray/irrigate handlers accept a flower field. Label/REI and weather gates are the shared gates; they do not hide flower state. `release_beneficials` is gated by `REQUIRED_TOOL_ARGS` (registry.ts:563) with `fieldId`+`beneficialId`, so a correct call is boundary-expressible.
- **Executed:** `stageForStandGdd` (phenology.ts:650) returns `flowering` for a flower stand once GDD ≥ `target × 0.5` and does not fall through to `grain_fill`/`mature` because `flowerCutting` is present. `FLOWERING_GDD_FRACTION = (0.5+0.7)/2 = 0.6` is used for the projected flowering day (phenology.ts:198). Heat rule: `floweringHeatGroup('cut_flowers'|'sunflower_flowers')` returns `{crop: cropId, stage: FLOWERING_HEAT_RULES[cropId].stage}` (crop-zones.ts:1776-1777), and `FLOWERING_HEAT_RULES` has explicit `cut_flowers` (line 657) and `sunflower_flowers` (line 666) entries — **AUD-02 heat half resolved**.
- **Effective:** `evaluateFlowerQuality` (flower-quality.ts:85) derives grade/turgor/stem length/bloom count/damage/vase days from persisted stand condition; `flowerHarvestGrade` (line 56) maps stress to `florist_a/b/c/cull` at 88/72/50 with `GRADE_DISCOUNTS` 0/0.08/0.22/0.65 — the grade is stamped on the lot at harvest (`crop-completion.ts:1447-1461`), not re-labelled by a caller at sale.
- **Observable/recoverable:** stage, GDD, projected flowering day and stress readouts are published by `get_field_status`/`get_crop_guide`; flowering-heat and frost/pest alerts publish named enabling tools.
- **Settled/durable:** quality history and `floweringHotDays` are persisted on the stand and consumed at completion; invariants validate stand shape (`state/invariants.ts` field/stand seams).
- **Repeatable:** tending is idempotent per day/phase; each cut resets the stand to `planted` and re-accumulates GDD (stage 5).

## Notes / non-findings

- `CROP_SPRAY_WINDOWS` (`engine/pests.ts:1351`) has no flower rows, so no flower-specific spray-window **alert** is raised; spraying itself is still possible through the shared label/REI gates. At most a Low advisory gap, not a core-loop blocker — not raised as a finding here.
- No `seasonExtensionDays`/protected yield issue is in scope for this persona (greenhouse is optional, not required for the flower loop).

## Fix pointer

None — no bloom/tending finding in this pass.
