# Stage 2 — Site and soil: best and worst ground

**Stage question:** Do soil class, pH, trafficability, compaction and rotation memory actually reach the alfalfa decision path before the agent commits?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | n/a (pre-plant) | — |
| Repeatable & economical | n/a | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Soil-class yield multiplier read at planting | `src/farmbench/engine/crop-completion.ts:810` (`soilClassYieldMultiplier`) → `:1039` | source-verified | confirmed |
| pH factor applied in agronomy quality | `src/farmbench/engine/agronomy.ts:2012` (`phQualityFactor`) | source-verified | confirmed |
| Trafficability gate at harvest | `src/farmbench/tools/registry-work-order-harvest.ts:303` (`FIELD_NOT_TRAFFICABLE`) | source-verified | confirmed |
| Trafficability reason + compaction state published | `src/farmbench/engine/observe-views.ts:1804`, `:2139`; `src/farmbench/engine/machinery-system.ts:195` | source-verified | confirmed |
| Compaction uplift from implement weight | `src/farmbench/engine/crop-completion.ts:1187` (`compactionUplift`) | source-verified | confirmed |
| Rotation interval alfalfa = 3 | `src/farmbench/engine/crop-quality.ts:1649` (`ROTATION_INTERVAL_YEARS`) | source-verified | confirmed |
| Pathogen pressure live | `src/farmbench/engine/crop-quality.ts:1685` (`rotationPathogenPressure`), consumed at `:672` | source-verified | confirmed |
| Preceding-alfalfa +2% quality to successor | `src/farmbench/engine/crop-quality.ts:666` (`refinedRotationQualityFactor`) | source-verified | confirmed |
| Rotation penalty at planting | `src/farmbench/engine/field-history.ts:150` | source-verified | confirmed |

## Full trace

public `get_field_status` / `plant_crop` → soil fields on `FieldState` → `soilClassYieldMultiplier` (`crop-completion.ts:810`) and `phQualityFactor` (`agronomy.ts:2012`) → persisted stand `plantingFitness`/`managementQuality` → harvest gate `field.trafficable` (`registry-work-order-harvest.ts:303`) → `rotationAcceptance` (`field-history.ts:150`) → ledger/NAV via yield and grade.

## Source-verified specifics

- Best ground is expressed by a high soil-class multiplier plus a pH factor; the trafficability predicate and its human-readable reason are exposed before the agent commits.
- Worst ground (waterlogged/frozen, low pH, compacted) shows up as `FIELD_NOT_TRAFFICABLE`, a reduced `phQualityFactor`, and increased compaction from heavy implements.
- Alfalfa's 3-year rotation interval is real and drives `diseaseIntervalInoculum` / `rotationPathogenPressure`.
- A preceding alfalfa stand grants the +2% legume quality credit to the next crop unless the successor is canola (`LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS`, `crop-quality.ts:631`).

## Gaps

- No runtime probe of the pH and trafficability predicates under a real field.
- Stone penalty is only partially evidenced in this pass (the harvest rock-ingestion path is live, `harvest.ts` rock outcome, but the pre-plant stone read was not exhaustively traced).
