# Stage 2 — Site and soil: best and worst ground

**Stage question:** Does the field decision path read soil class, pH, trafficability, compaction, stones, frost-pocket/elevation, rain/hail variation and pumpkin rotation history, and show it to the agent before it commits?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `get_soil_status`, `get_field_microclimate`, planting/hauling tools |
| Reachable | PASS | source-verified | per-field soil state is in the opening scenario |
| Executed | PASS (source) | source-verified | `agronomy` per-tick pass reads `isTrafficable`, pH, compaction |
| Effective | PASS | source-verified | pH/stone/trafficability feed quality/settlement factors |
| Observable & recoverable | PASS | source-verified | `soilTrafficabilityReason`, stone ceiling, microclimate published |
| Settled & durable | PASS | source-verified | soil state persists on the field across ticks |
| Repeatable & economical | PARTIAL | source-verified | rotation factor is a penalty, not a hard block; no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Trafficability is read in the field pass | `src/farmbench/engine/agronomy.ts:1403` (`isTrafficable`) | source-verified | PASS |
| Traffic reason is published | `src/farmbench/engine/machinery-system.ts:195`, `src/farmbench/engine/observe-views.ts:321` (`soilTrafficabilityReason`) | source-verified | PASS |
| pH quality factor is consumed | `src/farmbench/engine/agronomy.ts:2012`, `src/farmbench/engine/nutrient-demand.ts:760`, `src/farmbench/engine/soil.ts:737-744` | source-verified | PASS |
| Compaction settles and relieves | `src/farmbench/engine/agronomy.ts:1521-1530`, `:1749` | source-verified | PASS |
| Pumpkin is stone-sensitive with a 0.6 fruit dock | `src/farmbench/engine/soil-grading.ts:287-293`, `:318-324`, `:361` | source-verified | PASS |
| Pumpkin rotation interval is 2 years | `src/farmbench/engine/crop-quality.ts:1657`, `:1643` | source-verified | PASS |
| Rotation pathogen pressure is consumed | `src/farmbench/engine/crop-quality.ts:672` | source-verified | PASS |
| Legume predecessor credit | `src/farmbench/engine/crop-quality.ts` (`refinedRotationQualityFactor`), documented in `lat.md/crops.md:57` | source-verified | PASS |
| Apiary adjacency / bloom spray risk is observable | `src/farmbench/engine/bees.ts:665-675`, `observe-alerts.ts:2960`, `tools/work-order-label-checks.ts:226` | source-verified | PARTIAL (advisory, not a spatial exclusion) |

## Trace

`get_soil_status` / `get_field_status` / `plant_field` → registry schema → handler → reads `field.soil`, `field.stoneLoad`, `field.compaction`, `field.drainage` → agronomy Night pass applies compaction relief and pH/nutrient demand → `soilGradingQualityFactor`/`stoneBruiseDockagePct` reach harvest value → observation rows → no direct ledger entry (soil state is an input to yield/value settlement) → soil nutrient invariants.

## Source-verified specifics

- pH sufficiency band is 6–7 with a bounded 0.7 floor (`soil.ts:741-743`).
- Stone ceiling for pumpkin is 1; dry bean and roots are 0 (`soil-grading.ts:355-368`), so the seedbed pass advice is crop-specific.
- Pumpkin rotation is 2 years vs dry bean 3 (`crop-quality.ts:1657`, `:1647`).
- The apiary bloom-spray conflict is surfaced as an advisory (`bloomSprayHiveRisk`), and spraying at bloom with foraging colonies costs 12% of the disease factor at harvest (`crop-quality.ts:2036-2042`).

## Gaps

- There is no spatial "downwind apiary" exclusion the agent can inspect and route around; adjacency is represented through hive counts and an advisory bloom-spray flag. This is an advisory gap, not a broken loop.
- Elevation/frost-pocket enters the field-status frost projection (`observability.ts:854-866`), not a planting-date refusal; the agent must act on the advisory.
