# Stage 8 - Winter, cold and storm exposure

Verdict: **Fully functional** (source-verified; RC-05 affects the holding readings).

## Claim under test

Frost is the defining hazard, with warm spells and floods. `applyStructureWeatherDamage` reduces condition and raises storm damage from persisted weather; `protectAssetsFromFlood` is reachable; a frost event without protection raises tuber loss through the quality path, not a cosmetic alert; the sugar-beet clamp frost protection is a real timed action, observable, with a recovery path.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Frost on roots | `applyRootFrostExposure` (`crop-quality.ts`, called `agronomy.ts` 2150-2170) from weather `tMinC` and `frost`; charges 0.5% per sub-zero degree capped 5% to unprotected root lots; emits notices | source-verified |
| Clamp protection | `store_root_crop` persists `clampCondition` (protected/warm/wet/frozen) from `clampCondition`/`frostProtection`; `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` scales rot 1 / 1.8 / 2.4 / 3 | source-verified |
| Storm damage | `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, live caller `events.ts` 1190-1204; condition and `stormDamagePct` updated; notice | source-verified |
| Flood protection | `protectAssetsFromFlood` 1680-1745; reachable via `protect_flood_assets` (`registry/infrastructure.ts` 818+, call 895) | source-verified |
| Observability | `ROOT_STORAGE_SETTING_OUT_OF_BAND` alert, frost exposure notices, structure storm notice, `StorageObservation` risk summary | source-verified |
| Recovery | Re-clamp with protection, sell or feed the lot, repair the structure, protect from flood | source-verified |

## Notes

- Clamp condition is a caller choice at store/configure time, but its decay consequences are engine-owned multipliers: an agent cannot claim "protected" and avoid the multiplier - protected is the best case (1x), and warm/wet/frozen are worse.
- `protect_flood_assets` is a paid, dated mitigation, not a constant.
- No runtime weather event was probed.
