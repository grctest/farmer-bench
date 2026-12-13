# Stage 4 - Stone damage and bruise dockage at harvest

Goal: stones damage work and dock quality at settlement.

Status: **works.**

## What works

- Stone load is real field state seeded from texture at opening
  (`src/farmbench/engine/scenario.ts:713`, `initialStoneLoadForTexture`).
- Harvest prices stones in two ways:
  - bruise dockage: `stoneBruiseDockagePct(stoneLoad) * stoneDockageSensitivityForCrop(cropId)`
    for stone-sensitive crops (`crop-completion-harvest.ts:697`-`699`,
    `soil-grading.ts:336`, `:324`);
  - harvester damage: a seeded roll on the `stones.damage` stream against
    `stoneDamageProbability(stoneLoad)` (0.1 per load, capped 0.3) posting real repair cash
    and machine condition loss (`crop-completion-harvest.ts:268`-`300`, `soil-grading.ts:342`).
- `rockIngestionOutcome` prices header/feeder damage and downtime
  (`crop-completion-harvest.ts:858`, `harvest.ts:517`).
- The agent can act on it: `stone_pick` work orders reduce `stoneLoad` by one (capped 0..3)
  and are refused below the crop's published ceiling (`crop-operations.ts:2034`-`2064`,
  `src/farmbench/tools/registry-work-orders.ts:517`-`524`). Observation publishes the load,
  the ceiling, the current bruise risk and the post-pick risk (`observe-views.ts:2867`-`2878`).

## What is broken or missing

- The stone-load is static apart from picking; there is no annual replenishment or texture
  drift, so a field picked clean stays clean for the rest of the run. This is a modeling
  limitation rather than a wiring break.

## Fix

If annual stone replenishment is intended, add a bounded per-year increment keyed to the
field and texture in the agronomy year roll. Otherwise document that stone load is a
one-time opening endowment.

Positive regression: a stony field stays a recurring cost across years.

Negative regression: a picked field's load and all existing hashes are unchanged within the
first year.
