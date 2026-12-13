# Ambient-humidity aeration farmer - agentic readiness audit (fresh run)

Lens: whether weather-driven aeration moisture is live and consequential - ambient temperature and
humidity moving grain toward equilibrium without wasting dryer fuel or causing heat damage - or
cosmetic. Source-first audit of `src/farmbench`; `lat.md/crops.md`, `lat.md/weather.md`,
`lat.md/season-workflows.md`, `lat.md/tool-domains.md` and `lat.md/tool-catalog.md` read as
design intent. Runtime behavior was **not re-probed** (no dispatcher/season run in this batch).

## Overall verdict

**WORKABLE WITH SERIOUS CAVEATS.** Weather really drives the aeration equilibrium, aeration
really moves moisture exponentially toward it, charges fan power, reprices the lot and clears the
wet clock, and drying really burns metered fuel from the persisted dryer. The consequential
weaknesses are that heat-damage dockage is unreachable (nothing can set drying air above the
60 C ceiling), that the equilibrium is a generic provisional formula rather than a crop isotherm
(and aeration can *add* moisture on a humid day with no guard or advice), and that the profit lens
is a lot-value proxy rather than an aeration counterfactual.

- Technical result: humidity, equilibrium, aeration mutation and dryer fuel are all wired.
- Economic result: weather-aware aeration is real but unproven; heat dockage cannot be triggered.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Moisture/ambient/aeration readable; air is regional daily mean |
| 2 Weather humidity | [stage-2-weather-humidity.md](stage-2-weather-humidity.md) | Humidity varies with weather (provisional model) |
| 3 Equilibrium | [stage-3-equilibrium.md](stage-3-equilibrium.md) | Exponential approach; generic EMC; can wet grain |
| 4 Drying | [stage-4-drying.md](stage-4-drying.md) | Metered fuel and real moisture removal |
| 5 Heat damage | [stage-5-heat-damage.md](stage-5-heat-damage.md) | Formula real but unreachable above the ceiling |
| 6 Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Moisture/grade/value mutate; shrink at sale |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Economics plausible; proxy lens only |

See [findings-and-fixes.md](findings-and-fixes.md) (severity counts: Critical 0, High 0,
Medium 3, Low 4) and [verification.md](verification.md).

## Primary evidence

- `src/farmbench/engine/weather.ts#relativeHumidityForDay`.
- `src/farmbench/engine/drying.ts` - `aerationEquilibriumMoisturePct`, `aeratedMoisturePct`,
  `aerateGrainLot`, `estimateDrying`, `dryerBatchFuelGallons`, `heatDamageShare`.
- `src/farmbench/engine/storage-logistics.ts#storageAirForDay`.
- `src/farmbench/tools/registry/storage.ts` - aeration and `dry_batch` handlers.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` - the paired lens.
