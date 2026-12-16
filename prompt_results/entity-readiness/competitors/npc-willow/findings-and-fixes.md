# Findings and fixes - npc-willow

## NW-01/NW-02/NW-03 - RESOLVED (do not re-report)

- NAV adjustment applied; capacity/basis/relative-NAV rows live (source-verified).

## NW-04 - Entity name promises an apiary it does not have (Low)

- Evidence: `competitors.json` names "Willow Creek Apiary" while the row holds `alfalfa`/`canola` crops and the arena models no colonies (committed-artifact).
- Impact: an agent reading the name expects apiary state that does not exist.
- Fix: `src/farmbench/catalog/data/competitors/competitors.json` - either rename to a forage farm or add an apiary hint field that the arena reads.
- Regression: positive - the displayed name matches the modelled enterprise; negative - other NPC names are unchanged.

## NW-05 - Small-NPC pressure may round to zero

- Evidence: 10% contractor share and 2 bps/day are the smallest bands; the NAV adjustment is `round(occupancy x 20 bps)` (source-verified arithmetic), so a tiny occupancy can round to 0.
- Fix: `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` - keep exact cent arithmetic before rounding, and publish the unrounded occupancy.
- Regression: positive - Willow alone still moves the adjustment by at least one cent or is explicitly reported as zero; negative - a closed arena is unchanged.

## NW-06 - No fixed-seed small-NPC proof (High for evidence)

- Fix: unit test asserting Willow's booked units are nonzero on a fixed seed and that clearing the shared market restores capacity; assert its ranking row is present and unofficial.
