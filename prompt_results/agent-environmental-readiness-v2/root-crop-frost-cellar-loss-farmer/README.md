# root-crop-frost-cellar-loss-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Sub-zero Night exposure shrinks and regrades persisted root lots and the regraded grade settles through every outlet; the prior notice-only seam stays resolved. Two gaps remain (1 Medium, 1 Low): the frost alert names configure_root_store, which cannot set clamp protection, and no paired protected-vs-exposed cellar lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: sub-zero nights after harvest shrink and regrade unprotected potato and sugar-beet root lots in storage

## Design docs read first

`lat.md/crops.md#Crop quality and rotation memory` — root storage quality and grading. `lat.md/crops.md#Yield and harvest` — root harvest and clamp conditions. `lat.md/weather.md#Daily weather` — sub-zero nights and field temperature. `lat.md/environmental-systems.md` — storage conditions and loss duties. root `README.md`.

## Key source symbols (source-verified)

- crop-quality.ts#rootFrostExposureLossPct (:445), #applyRootFrostExposure (called agronomy.ts:1739), #rootCellarConditionMultiplier (:1014)
- postharvest.ts#postharvestProduceGrade (:98); crop-quality.ts#harvestGradeForCrop
- finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY (:65); storage-logistics.ts
- observe-alerts.ts:2418 maps ROOT_FROST_EXPOSURE -> configure_root_store

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Exposure](stage-2-exposure.md) · 3. [Night Writer](stage-3-night-writer.md) · 4. [Protection](stage-4-protection.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 2 (1 Medium, 1 Low); 1 resolved since the prior audit

1. **Medium** — Frost alert names a tool that cannot set clamp protection.
2. **Low** — No paired protected-vs-exposed cellar lens.
- **Resolved:** Notice-only frost exposure seam.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
