# Stage 2 — Planting for thermal time

Are planting work orders settled into stands whose development accumulates GDD
from the correct sowing date?

## What is supposed to happen

`lat.md/season-workflows.md` and `lat.md/crops.md` → "Planting timing and weather
losses": a planting order creates a stand stamped with the sowing day and a
GDD target; development counts thermal time from that day (with the planting
slope penalties for early/late sowing).

## What the code does

- Stands are opened by `src/farmbench/engine/phenology.ts#createCropStand`, and
  plant orders settle through
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` /
  `applyCropWorkOrderCompletion`.
- `CropStand` carries `plantingDay`, `baseTempC`, `upperTempC`, `gddTarget`,
  `gddAccrued`, `plantingFitness` and the vernalization fields consumed by
  `quarterlyCropGdd`.
- Planting timing penalties are `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`
  and `calibratedPlantingYieldFactor` (see `lat.md/crops.md`).

## What works

- The stand persists its sowing day, and `chillingHoursSincePlanting`
  (`agronomy.ts#chillingHoursSincePlanting`) wraps the day difference modulo
  365, so a stand planted late in the year still accrues thermal time across
  the year boundary.
- `plantingFitness` folds into both `yieldPotential` and the nutrient biomass
  fraction, so a poor planting date is felt downstream, not just logged.

## Gaps for an AI agent

- `chillingHoursSincePlanting` uses an *elapsed-day proxy* (`elapsedDays * 24 *
  hourlyRate`) whenever the persisted `vernalizationHours` is absent
  (agronomy.ts:1164-1166). Two stands with the same elapsed days but different
  cold exposure can read the same chill until the night tick has persisted the
  counter, so early-season orientation can be misleading (finding S-04).
- The agent is not shown the crop's `gddTarget` against the remaining-season GDD
  in the planting decision payload; `varieties.ts#remainingSeasonGddForDay`
  exists but is used for advice/replant economics, not surfaced at plant time.

## Fix direction

- Always seed `vernalizationHours` at planting so the proxy is never the
  authority.
- Surface `remainingSeasonGddForDay` vs `gddTarget` in the planting response.
