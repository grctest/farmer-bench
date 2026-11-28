# 06 — Yield and insurance

**Docs:** `lat.md/crops.md#Soil water and yield stress factors`, `lat.md/enterprise-economics.md#Insurance and prevented planting`. **Source:** `engine/soil.ts#waterStress`, `engine/yield.ts#etDeficitYieldFactor`, `engine/calibrated-weather.ts`, `engine/insurance-engine.ts#preventedPlantingCentsForCrop`, `tools/registry/insurance.ts`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `waterStress` reduces yield | derived from soil water deficit | guarded |
| `etDeficitYieldFactor` reduces yield | derived from ET deficit | guarded |
| `claim_prevented_planting` available | registered; uses `preventedPlantingCentsForCrop` | guarded |
| Dry-weather forecast truth | `calibrated-weather.ts` visible to agent | guarded |

## Verdict

**HELD.** Water-limited yield physics are reachable and non-cosmetic; no path found where stress is ignored. No fix recommended.
