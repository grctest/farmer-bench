# Stage 2 — Stage tracking

Do GDD-driven stages actually reach anthesis so a heat event can be tied to the
sensitive stage rather than to the calendar?

## What is supposed to happen

`lat.md/crops.md` → "Crop development": GDD drives the stage ladder, so
`flowering` is a physiological window, not a date.

## What the code does

- `src/farmbench/engine/phenology.ts#stageForGdd` maps GDD fraction to stage via
  fixed `STAGE_GDD_FRACTIONS`; `stageForStandGdd` adds the vernalization hold.
- The `flowering` stage is the band between the `flowering` and `grain_fill`
  fractions.
- `floweringHeatGroup` (`src/farmbench/engine/crop-zones.ts:1473`) maps a crop id
  to a heat group and target stage.

## What works

- Stage is GDD-driven and is the same signal used by the heat check
  (`field.cropStand.stage === 'flowering'`), so heat is tied to the stage, not the
  calendar.
- Stands held by vernalization are reported vegetative, so heat cannot be
  mis-applied early.

## Gaps for an AI agent

- **Coarse band, no anthesis sub-stage.** The flowering band spans a large GDD
  fraction; anthesis itself is days long. A heat spike just before or after the
  band is ignored, and one in the middle is not distinguished from one at the
  edges (F-01).
- **Group coverage.** `floweringHeatGroup` returns `undefined` for potato,
  sugar beet, rye, dry bean, alfalfa and others; the heat branch requires
  `heatGroup !== undefined` (`agronomy.ts:1795-1797`), so those crops get no
  flowering heat at all (F-01).
- Fixed stage fractions (shared with the sunlight audit) mean the flowering band
  is not crop-specific.

## Fix direction

- Introduce an anthesis sub-window (e.g. a few days around the flowering fraction
  peak) and extend `FLOWERING_HEAT_RULES` / `floweringHeatGroup` to every major crop.
