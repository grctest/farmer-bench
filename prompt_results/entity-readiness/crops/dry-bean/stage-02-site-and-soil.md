# Stage 2 — Site and soil: best and worst ground

**Stage question:** Does the field decision path read soil class, pH, trafficability, compaction, stones, microclimate and 3-year dry-bean rotation, and does a preceding sunflower actually raise Sclerotinia pressure?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | soil, microclimate and field tools |
| Reachable | PASS | source-verified | per-field soil state in opening scenario |
| Executed | PASS (source) | source-verified | agronomy pass reads trafficability/pH/compaction |
| Effective | PASS | source-verified | stone dock, rotation factor, Sclerotinia pressure |
| Observable & recoverable | PASS | source-verified | traffic reason, stone ceiling, rotation/Sclerotinia published |
| Settled & durable | PASS | source-verified | soil and history persist |
| Repeatable & economical | PARTIAL | source-verified | no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Trafficability read in field pass | `src/farmbench/engine/agronomy.ts:1403` (`isTrafficable`) | source-verified | PASS |
| Traffic reason published | `engine/machinery-system.ts:195`, `engine/observe-views.ts:321` (`soilTrafficabilityReason`) | source-verified | PASS |
| pH quality factor consumed | `engine/agronomy.ts:2012`, `engine/nutrient-demand.ts:760`, `engine/soil.ts:737-744` | source-verified | PASS |
| Compaction state and relief | `engine/agronomy.ts:1521-1530`, `:1749` | source-verified | PASS |
| Dry bean is stone-sensitive, full root dock | `engine/soil-grading.ts:274-281`, `:318-324`; ceiling 0 at `:355-368` | source-verified | PASS |
| Rotation interval 3 for dry bean | `engine/crop-quality.ts:1647`, `:1643` | source-verified | PASS |
| Sclerotinia host group dry bean + sunflower | `engine/crop-quality.ts:1608-1630`; `engine/pests.ts:487-495` | source-verified | PASS |
| `rotationPathogenPressure` consumed | `engine/crop-quality.ts:672`; `engine/perennial-blocks.ts:745` | source-verified | PASS |
| Legume predecessor credit | `engine/crop-quality.ts` (`refinedRotationQualityFactor`), `lat.md/crops.md:57` | source-verified | PASS |
| Rotation pressure is reduced by rotating away | `tests/unit/entity-readiness/crops-dry-bean.test.ts:191-208` (committed artifact) | committed-artifact | PASS (not run) |

## Trace

`get_soil_status`/`plant_field` → handler reads `field.soil`, `stoneLoad`, `compaction`, history → agronomy Night pass applies soil water/compaction and pH-driven nutrient demand → `refinedRotationQualityFactor`/`rotationPathogenPressure` multiply stand quality and Sclerotinia pressure → harvest grade/value → observation rows → soil pool invariant.

## Source-verified specifics

- Rotation interval 3 and host-aware pathogen pressure are real table entries, not display-only (`crop-quality.ts:1643-1662`).
- `get_field_status` publishes `rotationPathogenPressure` and `sclerotiniaPressure` for dry bean (`observability.ts:650-670`).
- Stone load 0 ceiling means a stone-pick pass is economically justified on any stones for dry bean.

## Gaps

- The rotation interval is enforced as a quality penalty band, not a hard "cannot plant" block. That matches the design prose, but an agent expecting a refusal will instead see a lower quality factor.
