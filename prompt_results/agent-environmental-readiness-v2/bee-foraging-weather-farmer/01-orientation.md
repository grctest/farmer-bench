# Stage 1 - Orientation

## What works (source-verified)

- `get_apiary_quality` (`tools/registry/foundation.ts#apiaryQuality`) publishes,
  per colony: honey grade, moisture/purity, buyer standing, extraction labour
  quote, health, population, honey kg, mite level, queen status, feed ETA,
  withdrawal state, split readiness and blockers, winter-risk band, water
  reserve/stress, a forage index, Varroa season factor and drift exposure.
- `get_bee_treatment_guard` reports live mite load, honey on the hive,
  treatment withdrawal, lot hold and whether a forced treatment would condemn
  the supers.
- The observation tail publishes per-colony records with the bloom calendar,
  a nectar window, drift geometry, winter risk, split readiness and a forage
  index (`observe.ts#buildObservation`, `observe-views.ts#projectApiaryBlocks`).
- Weather (max/min temperature, rain, wind, humidity) is in the daily record,
  the observation weather view and the 7-day forecast.
- `manage_bees` is the registered action surface, and `apiaryAlerts` feeds due
  work and risks into the observation.

## Gaps for an agent

- **High - BEE-01:** the three forage readouts are not the settlement index.
  `manage_bees action=inspect` calls `apiaryObservationProjection(entry, state)`
  without weather, so it computes the index from `tMaxC: 10, tMinC: 0` and can
  never report a good day. `get_apiary_quality` omits smoke; the observation
  uses calendar bloom and one nectar window for every colony, while the tick
  uses each colony's seam field, smoke and its own drought severity.
- **Medium - BEE-02:** no flyable/grounded state, no deciding gate with
  value-vs-limit, and no forward forage window from the forecast.
- **Low:** the per-hive forage index is identical for every colony (it is
  weather x calendar, not hive-specific); `get_apiary_quality`'s description
  does not advertise the forage readout it returns.

## Verdict

**Partially ready.** Orientation is broad but the central flight signal is not
trustworthy.
