# Stage 2 - Placement

`manage_bees place`, `assessHiveSiting`, `geographyForageFactor`,
`bloomBonusForField` - do siting and nearby bloom set the weather-exposed
nectar baseline?

## What works

- `manage_bees place` is a real state mutation (hive/colony records, field
  seam, placement cost), with plan moves and stand-plan checks
  (`registry-livestock-bees-actions.ts`).
- `assessHiveSiting` grades a site (suitability, graded issues) from forage,
  water, windbreak and exposure inputs, and the apiary observation publishes
  siting detail.
- `bloomBonusForField` (`apiary-quality.ts:850+`) turns field crop/stage/forage-cut state
  into a nectar multiplier, and the placed hive uses it in the daily
  `forageIndex` call (`bees.ts:1276-1303`).
- `geographyForageFactor` (catalog/geography-backed) sets a location baseline,
  and `driftExposureForPlacement` is a published placement helper.
- Water hauling is priced (`colonyWaterHaulCostCents`), so a dry site has a
  real cost.

## What is broken or missing

1. **The wildflower calendar is consulted only for field-placed hives.** In
   the daily tick, `bloomMultiplier` (and `apiaryBloomActive`) is applied only
   when `seam.fieldId !== undefined` (`bees.ts:1260-1276`); unplaced hives get
   neither the wildflower gap factor nor the calendar. The farm-wide bloom
   alert (`bees.ts:856`) still uses the calendar, so the alert and the nectar
   math disagree about which hives the calendar applies to.
2. **Siting does not feed the hive's daily forage.** `assessHiveSiting` is a
   readout; the daily `forageIndex` uses farm weather and the field bloom
   bonus, not the siting grade or windbreak, so a good site does not reduce
   wind exposure in settlement.
3. **Bloom windows are mis-mapped** (F32-01), so placement near a bloom is
   judged two months late.

## Fixes

- Apply the bloom calendar to every hive (or state explicitly that it is
  field-only) and use one mapping helper.
- Thread the siting windbreak/exposure into the daily wind term.
- Convert the calendar with the shared calendar helpers.
