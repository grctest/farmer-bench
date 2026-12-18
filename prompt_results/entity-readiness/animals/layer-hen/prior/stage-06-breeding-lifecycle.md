# Stage 6 - Breeding and lifecycle timing, including too early and too late

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

The layer path is incubator egg -> hatched chick -> pullet -> laying hen ->
spent hen: `setIncubatorEggs`, a 21-day `advanceHatcheryNight`, `placeChicks`,
`advanceLayerProgramNight`, and `layerProductionFactor` governing lay. Growth is
0.04 kg -> 2.0 kg market weight in 126 days with FCR 2.2 and 0.0002/day
mortality; `SPECIES_LIFECYCLE_BASELINES.layer` uses a separate 540-day
productive horizon, and `survivorsAfterDays` is an advisory re-export. The
21-day incubation must be enforced; `startForcedMolt` must be a real timed
intervention with a recoverable dip; too-early placement or a pre-maturity molt
must waste feed without eggs; too-late culling past the spent-hen threshold must
waste feed.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | `manage_poultry` (`src/farmbench/tools/registry/poultry.ts#poultryToolEntries`, order 94.93) actions `register/set_eggs/place/light/molt/status`, hand-written schema with `herdId|herd_id`, `batchId|batch_id`, `eggs`, `hours`, `dry_run`, `allOf`/`anyOf` required alternatives. |
| Registration / availability | No `available` predicate, no prerequisite; not in `LIVESTOCK_ONLY_TOOLS`; phase `M/A/E` (Night is not allowed to set/place/molt). |
| Handler | `registry/poultry.ts` -> `src/farmbench/engine/poultry.ts#registerPoultryCycle` (155), `#setIncubatorEggs` (294), `#placeChicks` (462, called from the tool via the engine), `#setLayerLightProgram` (531), `#startForcedMolt` (587). |
| Engine mutation | `register`: seeds a laying batch backdated 126 days (with `ageOffsetDays`) and incubator capacity 500. `set_eggs`: charges 120 c/egg to `livestock`/`cash`, appends incubating batches. `place`: moves hatched birds to `birdCount`, raises `herd.head`, sets placement stamps. `light`: stamps `photoperiodHours` 8..18. `molt`: charges 2,500 c, stamps `moltDay`, drops shell 6 points, increments `moltCount`. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advanceHatcheryNight` (537) and `advanceLayerProgramNight` (538) every Night on both hired-crew and owner-only farms. `layerProductionFactor` is consumed by `herdSufficiency` in every livestock phase. |
| Persisted state / invariants | `herd.poultryCycle{batches,incubatorCapacityEggs,moltCount}`; `PoultryBatchState{kind,phase,eggsSet,hatched,birdCount,set/hatch/placement stamps,photoperiodHours,shellQualityPct,molt stamps,ageOffsetDays}`; `assertPoultryState` bounds batches <= 12, capacity >= 1, phases/kinds, hatched <= eggsSet, 8..18 light, broiler age stamp. |
| Observation | `poultryAlerts` (hatch due, placement needed, molt active, shell < 80, light < 14, no coop), `poultryNextActions` merged into observation alerts and published as `poultryNextActions`, `poultryFlockObservation` in `herdDecisionProjection`. |
| Ledger / NAV | Egg set and molt charge `livestock`/`cash`; the hatchery cost is never added to `herd.valueCents` (LH-04). |
| Exact source symbols | `src/farmbench/engine/poultry#INCUBATION_DAYS` 21, `#PULLET_REARING_DAYS` 126, `#MOLT_RECOVERY_DAYS` 45, `#HATCHING_EGG_COST_CENTS` 120, `#MOLT_COST_CENTS` 2500, `#registerPoultryCycle`, `#setIncubatorEggs`, `#advanceHatcheryNight`, `#placeChicks`, `#advanceLayerProgramNight`, `#layerProductionFactor`, `#layerLayMultiplier`, `#layerAgeFactor`, `#startForcedMolt`, `#poultryFlockObservation`; `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` (layer: birth 0.04, market 2, mature 2, daysToMarket 126, FCR 2.2, lifespan 540), `#weightAtAgeKg`; `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` (layer daysToMarket 540, FCR 2.2, mortality 0.0002), `#survivorsAfterDays`; `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`. |
| Evidence class | source-verified. |

## Horizon arithmetic (source-derived, seed-independent)

From the opening flock (`daysSinceBirth` 126 on day 1) and the spent-hen rule
(`age >= 400`, or condition <= 2, or health < 70):

- Spent-hen age is reachable on day 275 of the season (126 + 274).
- A day-1 hatch reaches lay at about day 148 (21 incubation + 126 rearing).
- A hatchery-origin bird reaches spent-hen age at about day 422 - **outside a
  365-day season**. So a full incubator-to-spent-hen lifecycle cannot be
  observed in one season; only the opening mature flock (or a mature purchase)
  can reach the 400-day cull.
- The 540-day productive horizon is reached 414 days after the opening flock's
  day 1 - also **outside** the horizon.
- The 45-day molt recovery is reachable.

These are calendar impossibilities, not runtime results.

## Verified mechanics / defects

- Incubation is enforced by absolute-ordinal difference in `advanceHatcheryNight`
  (`now - setOrdinal < 21`); hatch uses the `hatchery` stream with 0.85 fertility
  and an 8% contamination roll.
- Placement is checked against housing capacity, but **not** against
  `HERD_HOUSING_CAPS` when a housing structure exists (LH-01).
- `placeChicks` does not add herd value (LH-04), and does not update the laying
  batch bird counts the production factor divides by (LH-09). For layers it also
  does not stamp `daysSinceBirth`, so batch age and herd age diverge and the
  spent-hen class follows the herd age (LH-09).
- Forced molt: 45 days at 0.15 lay, shell -6 then +4 (capped 100), no age or
  persistency reset. `layerAgeFactor` reads only the placement stamp, so the
  molt is a net loss while `poultryFlockObservation` recommends it for every
  laying flock (`daysToMolt` 0 whenever a laying batch exists) (LH-02).
- Growth: `GROWTH_SPECIES` (`src/farmbench/engine/livestock.ts`) excludes
  `layer`, so the 126-day / 2.0 kg / FCR 2.2 curve never advances in the live
  tick; `avgWeightKg` stays undefined and cull weight falls back to the curve
  constant (LH-07).
- `survivorsAfterDays` has no live caller except the advisory
  `cohortSurvivorProjection`; its 0.0002/day arithmetic is advisory and does not
  settle mortality (confirmed).
- The two 540 values (growth `lifespanDays` and calibrated `daysToMarket`) are
  separate constants in separate modules; neither is a lay or cull contract
  (LH-12).

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | one `manage_poultry` entry with all six actions in schema. |
| Reachable | pass | no predicate; register works on the opening flock. |
| Executed | pass (source) | engine functions mutate the cycle; Night callers wired. |
| Effective | partial | incubation, placement, light, lay multiplier are real; molt persistency and growth contract are not. |
| Observable / recoverable | pass | alerts + next actions + flock observation name the enabling tool. |
| Settled / durable | partial | cycle persists; hatchery spend not reflected in herd value (LH-04). |
| Repeatable / economical | partial | a second cycle works structurally but the full lifecycle exceeds the season; molt is dominated. |

Stage verdict: **partially functional**.

## Findings touching this stage

- **LH-02 (High)**, **LH-04 (High)**, **LH-07 (Medium)**, **LH-09 (Medium)**,
  **LH-12 (Medium)**, **LH-14 (Low)**, **LH-15 (Low)**.

## Runtime status

Not re-probed.
