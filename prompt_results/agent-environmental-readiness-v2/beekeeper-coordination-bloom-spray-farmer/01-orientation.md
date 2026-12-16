# Stage 1 - Orientation

## What works (source-verified)

- `get_apiary_quality` reports hive siting, forage, bloom, drift exposure for a placement and winter risk; `get_bee_treatment_guard` reports withdrawal; observation alerts include dearth, spray and water notices.
- The spray booking result publishes `pollinatorNoticeActive` for the target field (`src/tools/registry-work-orders.ts` line 2156) and label-check reasons.
- Field/neighbour geometry (distance, bearing) and wind direction are available from state and weather.

## Gaps for an agent

- Hive adjacency is not directly computed in the readout: the agent knows hive placements and field ids but the per-hive drift exposure number is only inside the colony tick (Medium).
- Pollinator notice status is per field, not per hive (stage 5).

## Verdict

**Exposed and functional** for most of the orientation.
