# Stage 2 - Pond siting and water: best and worst conditions

## Verdict

**Partial.** The 2,000 L/acre/day demand is real, is consumed by the Night tick, and a shortfall persists and changes health and mortality. But no caller can declare water adequate (good), pond water is not accounted against water rights or pumping cost (FP-25), a failed well still supplies water (FP-25), the delivered litres and shortage are not exposed by the status/observation tools (FP-28), and pond siting has no runoff, flood or setback constraint at all (FP-29).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Pre-build preview `aquacultureForField` publishes `waterLPerAcreDay`, `waterLPerDay`, `meteredWaterSources`; `get_fish_pond_status` publishes `waterLPerAcreDay` | source-verified | pass |
| Reachable | Water is only needed once a pond is stocked; no water seam is required (an absent water system is an unmetered catchment) | source-verified | pass |
| Executed | `advanceAquacultureNight` sums `acres * 2000` demand and allocates `pondWaterSupplyL` across stocked ponds | source-verified | pass |
| Effective | Shortage -> `resourceStress` -> health `-5 x stress` and mortality `0.005 x (1 + stress)`; persisted `waterDeliveredLToday` / `waterShortagePct` | source-verified | partial |
| Observable | `POND_WATER_SHORTAGE` notice names delivered vs demand; **not** in `fishPondStatus` or `PondObservation` | source-verified | partial |
| Settled / durable | `waterDeliveredLToday` / `waterShortagePct` survive on the pond seam; no water-right usage is debited | source-verified | partial |
| Best practice | Clean, well-supplied pond: shortage 0 -> no water stress; oxygen and disease remain the live risks | source-verified | pass |
| Worst practice | Stagnant/fouled pond, water shortage, overstocking: oxygen falls with heat/dryness/density; disease pressure rises; shortage adds mortality stress | source-verified | partial (no runoff model) |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | `get_fish_pond_status` (phase `*`), `manage_fish_pond`, `build_fish_pond`, and the field row from `get_field_status`. No tool accepts a water quantity - no caller can declare water adequate. |
| Registration / availability | `cropAnimalExpansionToolEntries`; `get_field_status` in `observabilityToolEntries` through `aquacultureForField`. |
| Handler | `aquacultureForField` (`w3-read-tools.ts:107-132`); `buildFishPond`, `stockFishPond`, `careForFishPond`, `advanceAquacultureNight`. |
| Engine mutation | `advanceAquacultureNight` computes `drought = pondDroughtSeverity(seed, day)`, `totalPondDemandL`, `totalPondWaterSupplyL = pondWaterSupplyL(state, drought, demand)` and `waterAllocationFactor = min(1, supply/demand)`; each stocked pond gets `deliveredL = acres*2000*factor` and `shortage` (`animal-enterprises.ts:849-959`). |
| Scheduler / Night caller | `createAquacultureSystem` -> `advanceAquacultureNight(state, completedClock, systemSeed)` in the standard system set (`systems.ts:116-126, 131-149`). No day tool consumes water. |
| Persisted state / invariants | `waterLPerAcreToday`, `waterDeliveredLToday`, `waterShortagePct` on `FishPondState` (`animal-enterprises.ts:214-221`); the invariant bounds only health/survival/growth/acres/fingerlings, not the water fields (`invariants-extra.ts:229-257`). |
| Observation / alert | `POND_WATER_SHORTAGE` notice (`animal-enterprises.ts:1035-1040`) mapped to enabling tool `manage_fish_pond` (`observe-alerts.ts:4485`); pond alerts at `observe-alerts.ts:1935-2015`. |
| Ledger / NAV | No water cost or right usage is posted by the pond path. Pond capital reaches NAV only through the structure. |
| Exact source symbols | `POND_WATER_L_PER_ACRE_DAY`, `pondWaterSupplyL` (private), `pondDroughtSeverity` (private), `advanceAquacultureNight`, `waterDeliveredLToday`, `waterShortagePct`. |
| Evidence class | source-verified |

## Detailed findings

### Water supply model (`pondWaterSupplyL`, `animal-enterprises.ts:458-497`)

- With no wells or rights: `demand * (1 - drought*0.75)` -> in full drought only 25% of demand is delivered (75% shortage). This is the FP-01 fix and is real.
- With wells: `capacityLpm * 1440 * condition * (1 - drought*0.25)` summed. It ignores `well.pumpingLevelM`, the well's remaining allocation and any failed-infrastructure/`outOfService` state that `irrigate_field` honours through `failedInfrastructureKinds` (`lat.md/land-water.md`, committed-artifact). A failed well therefore still waters a pond.
- With rights: `allocationMl/365 * 1,000,000 * (1 - curtailment) * (1 - drought*0.5)`. It ignores `right.usedMl`, so the annual volume can be consumed by a pond every day while irrigation settlement also consumes it (`water-rights.ts:1935` increments `usedMl`). No pumping energy is charged (`water-rights.ts#irrigationEnergyCostCents` is not called).
- Wells take precedence over rights whenever any well exists (`else` branch), even a dry one.

### Two drought authorities

`pondDroughtSeverity` derives severity from `dailyWeather(seed, day)` heat x dryness (`animal-enterprises.ts:444-450`), while the water-rights authority reads the persisted drought *event* (`water-rights.ts#droughtSeverityForState:393-402`) and the climate regime. The pond price of drought and the well/right capacity discount can therefore disagree on the same day.

### Best and worst conditions actually modelled

- Modelled: heat/dryness (oxygen, stress), stocking density (oxygen), water shortage (health, mortality), disease pressure (shared water).
- Not modelled: field runoff contamination, siltation, flood risk, stagnation beyond oxygen, pond depth, or a siting setback. `fishPondFieldBuildBlock` (`animal-enterprises.ts:317-363`) only checks field occupancy (enterprise use, crop stand, perennial block, protected structure/pasture/intercrop, pending work orders). A `flood_risk` parcel (for example `river_bottom_80`) can host a pond with no penalty.
- `WATER_SETBACK_MIN_DISTANCE_M` is a **spray drift** setback used by `waterSetbackGate` in `community.ts:913-952` (enabling tool `spray_field`), not a pond siting constraint. Nothing in the pond path reads it.

## Findings

- **FP-25 (Medium)** - pond water bypasses the water-rights authority: no `usedMl` debit, no pumping energy, no source-reliability curve, no failed-well gate, and a different drought severity. Fix: in `pondWaterSupplyL` (`animal-enterprises.ts:458-497`) reuse `remainingMlForRight`/`droughtAvailabilityForSource`, debit the pond's litres to `usedMl`, and gate on serviceable wells. Regression: positive - a pond and an irrigation order cannot both draw the full annual right; negative - a pond with no water seam still gets the bounded catchment.
- **FP-28 (Medium)** - `fishPondStatus` (`animal-enterprises.ts:376-424`) hard-codes `waterLPerAcreToday: 2000` and `waterLToday: acres*2000`, so delivered litres and shortage never reach `get_fish_pond_status` or `PondObservation`. The shortage notice points at `manage_fish_pond`, which cannot add water. Fix: publish `waterDeliveredLToday`/`waterShortagePct` in `fishPondStatus`, and point the notice at the water tool (`buy_water_right`/well install). Regression: positive - after a drought Night the status shows delivered < demand and the named remedy raises supply; negative - a caller argument still cannot raise supply.
- **FP-29 (Medium)** - no siting/runoff/flood constraint: `fishPondFieldBuildBlock` ignores `parcelFeatures` (`flood_risk`), distance to water, slope or soil. Fix: add a pond siting gate in `fishPondFieldBuildBlock` using persisted field/parcel truth and a pond-specific setback constant. Regression: positive - a flood-prone or water-adjacent field is refused or penalised with an enabling tool; negative - a well-drained field still builds.

## Proposed regressions

- Positive: in a seeded drought week with no wells/rights, a stocked pond's `waterShortagePct > 5`, `POND_WATER_SHORTAGE` appears, and survival is lower than the same pond in a wet week.
- Negative: passing any water/severity argument to the pond tools is ignored or rejected; a failed well does not deliver water after the fix.
