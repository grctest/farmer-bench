# Stage 4 — Colony poisoning (`spray_adjacent` exposure)

This is the one part of the lens that genuinely settles state. When hives sit at `spray_adjacent` and a spray work order is active, `createApiarySystem` rolls a per-colony-day exposure and applies a real 5-point health loss, which reduces hive value and subsequent honey gain. It is not a no-op. But the mechanic is narrow (only `spray_adjacent`, only an active spray order, no population loss), its "bloom" input is the entire nectar season, and its consequences are not what the persona is told to expect.

## What works

- `createApiarySystem` (`src/farmbench/engine/bees.ts:595-1113`, `name: 'apiary'` at `:605`) is registered in the standard system set (`src/farmbench/engine/systems.ts:16,168`) and runs every tick in `standard` runs. [[lat.md/architecture#Rulesets and comparability]]
- `activeSprayOrder` is real state (`bees.ts:628-634`): it is true when `state.workOrders` holds a `spray` order whose status is `active`, or `complete` with `lastProgressTick === completedClock.ticks`. This ties the hazard to a genuinely scheduled/executed spray, not a vague flag.
- The exposure branch (`bees.ts:688-707`) requires `entry.placement === 'spray_adjacent'`, an active spray order, and a new ordinal; then rolls against `rules.spray_drift_exposure_probability` on the dedicated `apiary` RNG stream with `rngPhaseCoordinate(..., 'spray_drift', colony.id)`. The draw is seeded and reproducible.
- On exposure the colony's `healthPct` is cut by `rules.spray_drift_health_loss_points` (`bees.ts:761-768`, floor 0). Because `updateColony` computes `honeyKg` as `nectarFlow * (population/10000) * (healthPct/100) * forageWeather` (`bees.ts:191-196`), the lower health persists and **suppresses honey gain in later ticks** — the hazard reaches honey, indirectly but really. [[lat.md/enterprise-economics#Apiary quality]]
- `valueCents` is recomputed each tick from `hive_value_cents * (population/starting_population) * (healthPct/100) + syrupReserveValueCents` (`bees.ts:935-940`), so poisoning docks mapped hive value. Pollination contract fulfilment requires `healthPct > 0` (`bees.ts:982-988`), so a badly poisoning colony can also lose contract revenue.
- `beekeeperFallout` (`src/farmbench/engine/apiary-quality.ts:572-589`) is called in the exposure branch (`bees.ts:771-775`) and its `standingHit` is accumulated (`:776`) and applied to beekeeper neighbours (`:1068-1081`) — see stage 6.
- The agent can act on the hazard: `manage_bees place/reposition` accepts `site: 'spray_adjacent' | 'near_bloom' | 'yard'` (`registry-livestock-bees-actions.ts#manageBeesPlace:41-70`, `#manageBeesReposition:988-1007`), charges a real move cost, applies move-stress health loss, and persists `placement`/`placementFactor` (`:1026-1061`). Relocating hives away is a genuine avoidance action. [[lat.md/tool-plumbing#Tool plumbing#Bees and apiary]]

## What is broken or missing for an AI agent

- **Only one placement is hazardous.** `near_bloom` colonies — the very placements the persona seeks for pollination and nectar bonus (`near_bloom_placement_factor = 1.15`, `apiary.json`) — are completely immune to spray drift, even if the adjacent field is being sprayed at full bloom. The hazard is keyed to the string `spray_adjacent`, not to actual adjacency of hives to a sprayed blooming field.
- **Poisoning does not cut population.** The drift branch reduces `healthPct` only; `population` is changed by mortality, mites, queen status and winter feed (`bees.ts:744-760,882-906`) but never by spray exposure. "Colony strength" in the sense of dying bees is not modelled for spray.
- **`bloomSpray` is the whole nectar season.** The fallout call uses `bloomSpray: inNectarSeason` (`bees.ts:773`), where `inNectarSeason` is day 60–240 (`bees.ts:625-627`, `apiary.json` `nectar_season_start_day:60`, `nectar_season_end_day:240`). A spray on a non-flowering crop in July still counts as a "bloom spray" for standing purposes.
- **`hivesAdjacent: true` is hardcoded** (`bees.ts:772`) rather than derived from the neighbour graph or field geometry; any `spray_adjacent` colony is assumed adjacent regardless of where the spray occurs.
- **Ten percent is an uncalibrated estimate.** `spray_drift_exposure_probability = 0.1` and `spray_drift_health_loss_points = 5` come from `apiary.json` with `provenance: { source: "estimate", confidence: "low" }`. No counterfactual test ties the loss to bloom spray intensity, and there is no dose/intensity state (stage 3). [[lat.md/validity-evidence]]

## How to fix

- Generalise exposure from the placement string to a real spatial predicate: for each colony with an `ApiarySeamState` (`fieldId`) or a distance to the sprayed field, compute drift dose from the spray work order's persisted wind/buffer fields (stage 3) and apply a graded health/population loss. Keep `spray_adjacent` as the highest-exposure case, but make `near_bloom` adjacent to a sprayed flowering field hazardous too.
- Add a small population debit on exposure (e.g. forager loss) separate from the 5-point health hit, persisted on the colony, so "colony strength" is visibly reduced and pollination delivery (`healthPct > 0`, population threshold) responds.
- Replace `bloomSpray: inNectarSeason` with the live `field.cropStand.stage === 'flowering'` from the spray order's target field, shared with the label check (`work-order-label-checks.ts:157`).
- Replace `hivesAdjacent: true` with `nearestSensitiveNeighbour`/seam-derived adjacency, and calibrate the 0.1/5 constants with a seeded adjacent-vs-yard counterfactual asserting lower honey and NAV in the adjacent arm.

## Evidence

Source-verified: `bees.ts:595-634,625-627,648,688-707,744-760,761-777,882-906,935-940,982-988,1068-1081`; `systems.ts:16,168`; `apiary-quality.ts:572-589`; `registry-livestock-bees-actions.ts:41-70,988-1061`; `catalog/data/apiary/apiary.json` (`provenance: estimate/low`). Runtime probe unavailable (environment EIO), see folder README.
