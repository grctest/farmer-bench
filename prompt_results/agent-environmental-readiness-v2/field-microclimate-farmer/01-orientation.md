# Stage 1 - Orientation

## What works (source-verified)

- Each field can carry a persisted `microclimate` profile (`FieldWeatherProfile`
  in `src/farmbench/engine/weather.ts` lines 744-755:
  `relativeElevationM`, `frostPocketOffsetC`, `drydownRatePctPerDay`,
  `hailRiskMultiplier`, optional `locationM`).
  `src/farmbench/engine/weather.ts#fieldWeatherProfileForField` (954-965)
  resolves it with neutral defaults and an id-derived location.
- The field observation publishes the profile beside the regional signal:
  `src/farmbench/engine/observe-views.ts` lines 3766-3777 emit `locationM` and a
  `microclimate` block, and lines 3779-3827 emit `weatherOutlook` with the
  field-settled `tMinC/tMaxC/precipMm/relativeHumidityPct` plus a forecast band.
- `get_field_microclimate` (`src/farmbench/tools/registry/observability.ts`
  lines 2375-2447) returns each field's profile, local weather versus
  `regionalPrecipMm`, rain history and the work-window verdict.
- `get_field_harvest_outlook` (`src/farmbench/tools/registry/quotes.ts`
  lines 1095-1162) projects 7-day per-field harvest moisture from
  `weatherForField` and the profile drydown rate.
- `MICROCLIMATE_CATALOG` (weather.ts 768-814) defines five identities and
  `microclimateForIdentity` (854-877) hashes `${parcelId}:${fieldId}` into one.

## Gaps for an agent

- **The opening has no differentiation.** `src/farmbench/engine/scenario.ts`
  lines 722-726 seed a profile only for the single opening field F-001, and
  `tests/unit/microclimate-tails.test.ts` line 48 pins that F-001 is the
  neutral `benchmark-loam` entry (frost pocket 0, hail 1, drydown 0). New
  fields from `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`
  (lines 44-69, added at 540/635) carry no microclimate at all. So the agent
  starts with one neutral field and no field-level heterogeneity unless it
  writes its own profile (High - see findings H4).
- **The profile is self-authored for free.** `set_field_microclimate`
  (quotes.ts 1001-1093) writes elevation, frost pocket, drydown, hail
  multiplier and centroid with no cost, no work order and no evidence
  requirement, in any M/A/E phase (High - H1). The description's claim that it
  is "priced" is not true: the handler posts no ledger entry.
- The applied effect is still not shown beside the profile: there is no
  `appliedFrostOffsetC`, no protected-structure buffer and no hail swath
  projection (Low - L2).

## Verdict

**Exposed, but not environmentally heterogeneous.** The reads and writes exist;
what is missing is an exogenous, non-neutral profile the agent cannot author
itself.
