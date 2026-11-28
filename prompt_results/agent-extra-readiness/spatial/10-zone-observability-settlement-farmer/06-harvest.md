# Stage 6 — Harvest

`src/farmbench/engine/crop-zones.ts#harvestZone` targets a single zone; `src/farmbench/engine/crop-zone-commit.ts:375` calls it on the committed work-order path. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

`planHarvestFanout` on the seeded field returned `ZONE_NOT_MATURE` for `Z-01`, so no harvest lot was created — the seed-1 field had no mature zone stand. The single-zone mutation path and the planner are both live, but a full-season harvest was not exercised in this re-run (F5, Low).

## Verdict

PASS on structure, NOT runtime-probed for a full season. Fix F5 with a scripted two-zone plant → mature → harvest run asserting one lot and one `ZONE_COMPLETE` event per zone.
