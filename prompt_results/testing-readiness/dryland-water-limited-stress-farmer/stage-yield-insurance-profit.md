# Stage: yield, insurance and profit

Docs: `lat.md/crops.md` (Yield and harvest; Soil), `lat.md/enterprise-economics.md`
(Upkeep, insurance, and lending), `lat.md/precision-agronomy.md` (Pest pressure),
`lat.md/scoring.md`.

## Yield path

- Live water limitation is the ET-deficit path:
  `etDeficitYieldFactor` (`src/farmbench/engine/yield.ts`) with
  `WATER_STRESS_KY` per crop, applied for rainfed and irrigated factors in
  `src/farmbench/engine/agronomy.ts:243-249`.
- `waterStress` (`src/farmbench/engine/soil.ts`) is a soil-water helper used for
  moisture percentages and spatial health (`agronomy.ts:1903`,
  `automation.ts:550`, `spatial-nutrients-spray-health.ts:480`,
  `observability.ts:914`). The *legacy alias* `waterStressFactor` is advisory with
  no settlement caller, which `lat.md/crops.md:37` states explicitly.
- Harvest settlement derives biological yield from
  `yieldPotentialPerAcre × cumulativeQuality`, so a failed water channel lowers
  the stand quality product rather than being averaged away.

## Insurance

- `preventedPlantingCentsForCrop` (`src/farmbench/engine/insurance-engine.ts:423-433`)
  prices prevented planting from acres, guarantee and the crop's RMA factor.
- `aphYieldFromHistory` (`:436-463`) averages the last 4-10 crop years and
  backfills short histories with a replacement yield.
- `preventedPlantingClaimKey` dedupes one indemnity per policy/event/year, so a
  multi-day event cannot pay repeatedly (`lat.md/enterprise-economics.md:33`).

## Profit / survivability

- Water is not the only binding constraint: the annual right (25 ML default,
  `DEFAULT_ANNUAL_LIMIT_ML`, `water-rights.ts:79`), well flow (3,000 LPM,
  `:82`), and stage timing (`IRRIGATION_STAGE_WEIGHTS`, `:831-844`) all bind
  before capital in a dry year.
- Costs are real: energy at 12 cents/kWh fallback (`:88`), a 2,500-cent-class
  well test, 6,000 cents to winterise vs 65,000 for a burst, 18,000 per frost
  night, and tile installation from the catalog.
- Because `effectiveMm` is capped by both the annual right and the daily well
  capacity, a dry season can be survivable only if the agent splits passes across
  days and aims at peak stages; the `get_water_status` fields
  (`wellCapacityMmAtAcres`, `pumpedTodayMm`, `windowAdvice`) expose exactly the
  binding numbers.

## Observation

`buildObservation` (`src/farmbench/engine/observe.ts:3336`) carries the water
service block per field (`FieldWaterServiceObservation`, from
`fieldDecisionProjection`), whose `nextRejectionCode` is a 1 mm feasibility
probe refined to the expiry code and mapped to a sentence
(`lat.md/land-water.md:37`). The drought outlet advisory is attached to
`sell_spot`, `donate` and `get_water_status` read paths and is advisory-only.

## Weaknesses found

None of its own: the yield and insurance helpers are pure and state-derived.
The water-creation and cap-bypass defects that change a dry year's economics are
in `stage-irrigation-scheduling.md` and `stage-rights-sensing.md` (DWL-01,
DWL-03). A water-limited year is survivable in principle but the margin depends
on those two leaks being absent in the agent's favour or present against it.
