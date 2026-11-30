# postharvest-don-mycotoxin-sample-grade-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Field DON composes into the storage mycotoxin index and the sample-grade gate runs at every outlet; the prior advisory-only seam stays resolved. Three gaps remain (1 High, 1 Medium, 1 Low): spot sale pricing uses a profile-free index while reporting the profile-aware grade, the lot readout hardcodes 20 C, and no paired cool-dry-bin lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: field Fusarium risk plus warm wet holding composes a mycotoxin index that forces a grain lot to `sample` grade at every sale outlet

## Design docs read first

`lat.md/crops.md#Yield and harvest` — harvest moisture, grade and mycotoxin. `lat.md/precision-agronomy.md#Pest pressure` — head-blight timing risk. `lat.md/marketing-channels.md#Elevator and freight` — sample-grade dockage at settlement. `lat.md/weather.md#Daily weather` — warm wet holding conditions. root `README.md`.

## Key source symbols (source-verified)

- drying.ts#mycotoxinRiskIndex, #effectiveGradeForLot (:805)
- crop-quality.ts#donAdjustedMycotoxinRisk (:1591), #publishedTestWeightBandForCrop (:1830), #harvestGradeForCrop
- elevator.ts#buildSettlementTicket (:874)
- postharvest.ts#postharvestProduceGrade (:98); tools/registry/markets-tool-sell-spot.ts:533-556

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Field Risk](stage-2-field-risk.md) · 3. [Storage Composition](stage-3-storage-composition.md) · 4. [Grade Gate](stage-4-grade-gate.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 3 (1 High, 1 Medium, 1 Low); 1 resolved since the prior audit

1. **High** — Spot sale prices with a profile-free index while reporting the profile-aware grade.
2. **Medium** — Lot readout hardcodes 20 C and no catalog profile.
3. **Low** — No paired cool-dry-bin counterfactual lens.
- **Resolved:** Advisory-only mycotoxin seam.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
