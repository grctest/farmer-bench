# produce-holding-grade-decay-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Decay is written to the persisted lot, the catalog profile is selected from the crop, the harvest overlay and cool-clamp effect reach grade and price; those prior items stay resolved. Five gaps remain (2 Medium, 3 Low): the consolidated observation has no produce row/projected grade, no paired clamp counterfactual exists, clamp scoping is narrow, grade-discount coverage is incomplete, and the clamp temperature is static.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: perishable vegetable and fruit lots lose grade with holding time and clamp condition after harvest

## Design docs read first

`lat.md/crops.md#Crop quality and rotation memory` — perishable quality and clamps. `lat.md/crops.md#Yield and harvest` — harvest quality overlay. `lat.md/enterprise-economics.md#Chains and sale paths` — direct and specialty grade gates. `lat.md/weather.md#Daily weather` — holding temperature. root `README.md`.

## Key source symbols (source-verified)

- crop-quality.ts#produceHoldingLoss (:721), #produceHoldingProfileForCrop (:687), #ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER (:255), #harvestQualityOverlay
- postharvest.ts#postharvestProduceGrade (:98); crop-completion-harvest.ts (overlay call site)
- observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS=7 (:1516); tools/registry/storage.ts; scoring.ts#computeNav

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Profile](stage-2-profile.md) · 3. [Decay](stage-3-decay.md) · 4. [Clamp](stage-4-clamp.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 5 (2 Medium, 3 Low); 1 resolved since the prior audit

1. **Medium** — Consolidated observation has no produce row/projected grade.
2. **Medium** — No paired clamp counterfactual lens.
3. **Low** — Clamp scoping is narrow.
4. **Low** — Grade-discount coverage incomplete.
5. **Low** — Static clamp temperature.
- **Resolved:** Decay-to-lot write / catalog profile / harvest overlay / cool-clamp effect.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
