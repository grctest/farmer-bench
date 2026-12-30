# Stage 02 — Pond siting and water (best and worst)

## Verdict

**Partially functional.** The 2,000 L/acre/day demand is consumed on the Night
tick, real water shortfalls persist and change health/mortality, and no caller
can declare water adequate. But siting has no water-body setback/runoff
contamination gate (F-03), the pre-build preview mis-reports leased fields as
buildable (F-02), and the persisted delivered/shortage values are not in the
pond status/observation (F-11).

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|---|
| 2,000 L/acre/day demand | `manage_fish_pond` care/status; `get_fish_pond_status` | `get_fish_pond_status` phase `*`; `manage_fish_pond` M/A/E | Demand computed per stocked pond | `advanceAquacultureNight` computes `demandL = acres * POND_WATER_L_PER_ACRE_DAY` | `waterLPerAcreToday`, `waterDeliveredLToday`, `waterShortagePct` | `POND_WATER_SHORTAGE` notice; status publishes nominal `waterLPerAcreToday: 2000` | No direct charge | `src/farmbench/engine/animal-enterprises.ts#POND_WATER_L_PER_ACRE_DAY`, `#advanceAquacultureNight` |
| Supply: wells / rights / catchment | — | — | `pondWaterSupplyL` (module-private): no wells/rights → demand × (1 − drought×0.75); wells sum `capacityLpm×1440×condition×(1−drought×0.25)`; rights sum `(allocationMl/365)×1e6×(1−curtailment)×(1−drought×0.5)` | Night tick with `systemSeed(context)` | `totalPondDemandL` shared across stocked ponds | — | — | `pondWaterSupplyL`, `pondDroughtSeverity` |
| Water shortfall changes health/mortality | — | — | `shortage` → `resourceStress`; health − `resourceStress×5`; mortality `0.005×(1+stress)` | `advanceAquacultureNight` | `waterShortagePct`, `survivalPct`, `healthPct`, `fingerlings` | `POND_WATER_SHORTAGE` notice; survival readout | Mortality disposal debit when deaths occur | `advanceAquacultureNight` |
| Siting visible before build | `get_fields_status` / field row | `observability.ts` field projection | `aquacultureForField` preview: `pondBuildable`, blocker, acres, water demand, metered source count; does **not** check tenure (F-02) | — | — | preview basis `'field and metered water sources; no pond has been built'` | — | `src/farmbench/tools/registry/w3-read-tools.ts#aquacultureForField`, `src/farmbench/tools/registry/observability.ts` |
| Water source / siting setback | — | `WATER_SETBACK_MIN_DISTANCE_M = 30` exported | Only `waterSetbackGate` (spray) consumes it; `buildFishPond` does not (F-03) | — | no pond setback field | — | — | `src/farmbench/engine/community.ts#waterSetbackGate` |
| No caller water override | all fish tools | Handlers do not read any water argument | `manage_fish_pond` reads only action/pondId/ration/points | Night recomputes supply from state | — | — | — | `advanceAquacultureNight`, `careForFishPond` |
| Field occupancy / tenure | `build_fish_pond` | no `available` predicate | `FIELD_NOT_OWNED`, `FIELD_UNAVAILABLE`, `FIELD_ALREADY_PONDED` | — | Pond stored on field | — | — | `fishPondFieldBuildBlock`, `buildFishPond` |

## Trace

1. The requirement is published: `POND_WATER_L_PER_ACRE_DAY = 2000`,
   `fishPondStatus` returns `waterLPerAcreToday: 2000` and
   `waterLToday: acres × 2000`, and `aquacultureForField` returns the same
   pre-build demand plus `meteredWaterSources`.
2. `advanceAquacultureNight` runs only on the Night phase via
   `createAquacultureSystem` (registered in the standard system set and in
   `CANONICAL_SYSTEM_ORDER`). It computes `totalPondDemandL` over stocked ponds,
   calls `pondWaterSupplyL`, and allocates a single farm-wide `waterAllocationFactor`.
3. The per-pond shortage raises `resourceStress`, which reduces health and raises
   nightly mortality; `survivingCount` is reduced and `waterDeliveredLToday` /
   `waterShortagePct` are persisted.
4. A shortfall over 5% emits `POND_WATER_SHORTAGE` with delivered-vs-demand
   litres and enabling tool `manage_fish_pond`.
5. No fish handler takes a water adequacy, litres or source argument; there is no
   way for a caller to bypass the Night demand.
6. `pondDroughtSeverity` reads `dailyWeather(seed, day)` for heat and dryness;
   `pondWaterSupplyL` uses only state wells/rights and the computed drought.

## Gaps

- **F-03** — no pond water-body setback or runoff/siltation/contamination model;
  `WATER_SETBACK_MIN_DISTANCE_M` is spray-only. Worst siting conditions from the
  brief are not modelled.
- **F-02** — pre-build `pondBuildable` ignores leased/owned tenure.
- **F-11** — `waterDeliveredLToday` and `waterShortagePct` are persisted but not
  projected by status or observation; only the notice shows the shortfall.
- Note: the brief says siting should be visible before building; the preview
  shows demand and metered source count but no source flow quality or drought
  forecast.
