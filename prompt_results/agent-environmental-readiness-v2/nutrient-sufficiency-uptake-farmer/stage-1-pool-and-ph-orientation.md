# Stage 1 — Pool and pH orientation

**Verdict: EXPOSED and REACHABLE, but sufficiency read is cosmetic.**

- `get_nutrient_status` (`src/farmbench/tools/registry/observability.ts:2327-2380`) returns `soil.nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`, lime status, stone load, compaction and a catalog nitrogen reference. `get_field_status` adds `soilNitrateKgHa` (`src/farmbench/engine/observe-views.ts:1659-1661`) and P/K in the runoff block (`:1800-1808`).
- **Finding (source-verified):** the tool's `sufficiency` values are hard-coded strings — nitrogen defers to a different MRTN tool, P is `>= 12 ? 'excessive' : 'adequate'`, K is `>= 90 ? 'excessive' : 'adequate'` (`observability.ts:2371-2377`). These are the P/K runoff thresholds (`soil.ts#PHOSPHORUS_RUNOFF_THRESHOLD_KGHA:1240`, `#POTASSIUM_RUNOFF_THRESHOLD_KGHA:1242`), not physiological sufficiency.
- The real physiology read model exists but is unused by tools: `src/farmbench/engine/nutrient-demand.ts#nutrientUptakeProfile:712-762` returns per-nutrient `uptakeFraction`, potential/actual uptake, `betaPeakRelativeThermalTime`, `limitingNutrient`, `nutrientQuality` and `phQuality`. **No caller in `src/` invokes it.**
- An agent therefore cannot see the Liebig-limiting nutrient or pH quality factor before deciding to fertilize.

Design intent: `lat.md/nutrient-herd-detail.md#Uptake shapes`; `lat.md/crops.md#Nutrients and fertilizer`.
