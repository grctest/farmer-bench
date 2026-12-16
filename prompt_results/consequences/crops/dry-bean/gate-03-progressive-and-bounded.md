# Gate 3 — Progressive and bounded (dry_bean)

Verdict: **Pass (source-derived; not re-probed).**

- Pod shatter scales with days past `DRY_BEAN_SHATTER_DEADLINE_DAY` (`dryBeanPodShatterLb`, `src/farmbench/engine/crop-quality.ts:2148`), bounded by the standing quantity.
- Drying: air above `DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35` raises `cropHeatDamageShare`, but recovery is clamped by `clampDryBeanHeatRecovery` (`src/farmbench/engine/storage-logistics.ts`) so a bad batch cannot be fully restored.
- Storage decay is clamped at 0.95 cumulative (`advanceStoredCropQuality`, `src/farmbench/engine/crop-quality.ts`); wet holding, shrink and heating run at Night (`src/farmbench/engine/market-system.ts:528,665,755`).
- Water stress uses dry bean's Ky `{overall:0.9, 'pod set':1.15}` (`src/farmbench/engine/yield.ts:214`).

Evidence: source-verified.
