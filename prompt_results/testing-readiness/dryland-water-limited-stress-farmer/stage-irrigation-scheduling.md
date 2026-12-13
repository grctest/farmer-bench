# Stage: irrigation scheduling and settlement

Docs: `lat.md/land-water.md` (Irrigation timing; Water operations),
`lat.md/scheduler.md` (Scheduler verification), `lat.md/precision-agronomy.md`
(Variable rate), `lat.md/crops.md` (Soil).

## Order path

`assertIrrigationOrderGates` (`src/farmbench/tools/registry/field-work-irrigation-gates.ts`)
is the single order-time feasibility/setback gate shared by `irrigate_field`,
`schedule_irrigation` and `schedule_fertigation` (`lat.md/land-water.md:33`).
`resolveIrrigationCallerInputs` (`src/farmbench/engine/water-rights.ts:1600-...`)
echoes caller moisture/grade/price/permit/factor/depth keys as ignored while
settlement derives depth, delivery and cost from persisted rights and soil.

## Settlement path

`applyIrrigateCompletion` (`water-rights.ts:1740-2010`):

1. Re-resolves right/well and clamps `appliedMm` to requested, remaining annual
   right and remaining daily well capacity (`:1744-1759`).
2. Emits an `IRRIGATION_CAPACITY_CLAMPED` notice on a capacity clamp and records
   an `irrigation_allocation` violation when the request exceeds the annual
   right (`:1760-1796`).
3. Computes `deliveryFactor = stageWeight × uniformityFactor × setbackEfficacy`
   (`:1797-1834`).
4. Settles per zone through `settleVariableIrrigation` when VRI exists, else the
   whole-field `variableIrrigationFactor` (`:1835-1849`).
5. Adds `effectiveMm` to soil (capped at field capacity), records wasted mm,
   charges the permit by the **pumped** volume and posts energy cost from the
   same well efficiency (`:1850-1901`).
6. Appends one bounded `IrrigationEventState` (`MAX_IRRIGATION_EVENTS = 400`,
   `:93-94, 1883-1901`) and stamps `lastIrrigationYearIndex/Day`.

`irrigationVolumeLitres` / `irrigationEnergyKwh` / `irrigationEnergyCostCents`
(`:782-828`) are the single volume/energy/cost authorities, and the catalog
tariff is preferred over the source-type fallback (`:1863-1876`).

## Variable rate

`setVariableIrrigation` (`src/farmbench/engine/variable-irrigation.ts:136-165`)
rejects empty/oversized batches (max 6), duplicate zones, non-finite or
out-of-band factors (0.5-1.5) and unknown zones, and clears any stale
`vriSettlement` on write. `settleVariableIrrigation` (`:98-134`) applies the full
pass depth per zone while the factor changes only the effective mm, so a neutral
zone is not under-watered and the pass is still charged.

## Weaknesses found

### Stage weight creates water
`effectiveMm = appliedMm × stageWeight × uniformity × setback`
(`water-rights.ts:1833-1849`). At corn flowering `stageWeight` is 1.5
(`IRRIGATION_STAGE_WEIGHTS`, `:831-844`), so 10 mm pumped adds up to 15 mm to the
soil while the permit and energy account only 10 mm. The stage weight is meant to
express that a mm is *worth more* at peak stage; as implemented it is extra
volume. See DWL-03.

### Caller-authored setbacks feed settlement
`set_field_setbacks` (`tools/registry/water.ts:590-707`) stores caller distances
(`withFieldSetbacks`, bounded 0..1000 m), and those same distances decide
`fieldWaterSetbackCheck` breaches and the 0.7 efficacy factor at settlement
(`water-rights.ts:1821-1834`). A caller can claim a 1,000 m wellhead distance and
avoid the breach haircut. See DWL-07.

### Irrigation-event history is farm-wide
`pumpedTodayLitres` (`water-rights.ts:590-603`) reads the retained 400-event
list. On a farm with many fields irrigating on one day, older same-day events can
be evicted, under-counting the day's pumped depth for the well-capacity check.
See DWL-10.
