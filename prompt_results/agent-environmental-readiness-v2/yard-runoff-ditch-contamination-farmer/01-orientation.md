# Stage 1 — Orientation: can the agent see the yard, the ditch and the rain?

**Lens question:** does the yard readout expose containment state, ditch proximity and
the last rain event?

**Verdict: PARTIAL.** Today's precipitation and per-field water setbacks are readable,
and the ditch neighbour (`Cedar Creek`) is in seeded state, but there is **no yard
readout**: no persisted containment state, no yard-to-ditch direction, and no
"last rain event" anywhere in state or tools.

## Intent from the design docs

- `lat.md/land-water.md#Drainage` (lines 41-47) defines drainage state: ditches,
  culverts, lanes and entrances as bounded assets; `get_drainage_status` and
  `repair_tile` registered by `infrastructureToolEntries`; outlet block/unblock via
  `manage_water_ops`. It explicitly says `yardRunoffRouting` "stays dormant on the
  standard Night path, which hardcodes `yardRunoffTowardDitch: false` and
  `contained: true`".
- `lat.md/environmental-systems.md#Manure management` (lines 9-25) owns yard storage
  and setback/winter runoff rules; `lat.md/community-welfare.md#Community standing`
  (lines 9-19) names runoff as a complaint kind with a standing consequence;
  `lat.md/weather.md#Daily weather` (lines 7-15) is the seeded rain authority.

## What is actually exposed (source-verified)

- **Today's rain, not last rain:** `get_drainage_status`
  (`src/farmbench/tools/registry/infrastructure.ts:953-1040`) computes `rainMm` and
  `windMs` for the *current* day via `weatherForRunDay` (963-977) and returns them at
  983-984. `get_drainage_risk`
  (`src/farmbench/tools/registry/observability.ts:2449-2513`) and `get_erosion_status`
  (2519-2563) likewise read `weatherForRead` for the current day. A repo-wide grep for
  `lastRain`, `lastRainEvent`, `rainEvents`, `recentWeather`, `precipHistory`,
  `lastPrecip` in `src/farmbench` returns **no matches** — the "last rain event" is not
  persisted or published.
- **Ditch proximity (partial):** fields carry `distanceToWaterM`, seeded from
  `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`
  (1503-1516: 8 m for `flood_risk`, else 60 m) via `withFieldSetbacks` (1518-1532).
  That is a *setback* number for manure/water-rights gates, not a yard-to-ditch
  routing distance. The neighbour layer does publish a water body: `neighbour-creek`
  ("Cedar Creek", `kind: water_body`, `water_body: true`, 0.4 km south) in
  `src/farmbench/catalog/data/community/neighbours.json:40-48`, surfaced by
  `communityReport` as `distanceKm`/`waterBody`
  (`src/farmbench/engine/community.ts:494-507,529-545`).
- **Containment state: absent.** There is no `contained`, `containment`,
  `runoffTowardDitch` or yard field on `FarmState`/`FieldState` in current `src/`.
  The only containment-shaped input is the transient
  `DrainageContainmentInput` interface
  (`src/farmbench/engine/automation.ts:317-321`), which is never supplied by a tool.
  `manage_water_ops`
  (`src/farmbench/tools/registry/water-operations.ts:89-342`) offers frost, stock
  water/trough, pivot service, winterisation, drainage outlet set, outlet
  block/unblock and status — **no action builds or repairs yard containment**.
- **No yard entity:** grep for `yard` in tool registries shows only unrelated seams
  (bee placement, diesel yard tank, yard repair, chore allowlist, livestock yardage);
  there is no `get_yard_status` or yard drainage view.

## What works

- Deterministic seeded weather for the current day is readable through several tools,
  so an agent can observe rain *as it falls* and plan around it.
- Water-body neighbour and field water setback are observable, giving a weak proxy for
  ditch proximity.

## What is broken / missing for an AI agent

1. No observable yard containment state → the agent cannot tell whether its yard is
   contained or take an action to change that.
2. No yard-to-ditch direction / distance readout → the agent cannot form the routing
   decision the lens requires; the 0.4 km neighbour distance and 8/60 m field setback
   are not the same thing.
3. No last-rain-event readout → a rain-on-yard contamination cause cannot be
   reconstructed after the fact (only today's precip is available).
4. `get_drainage_status`/`get_drainage_risk` publish tile, outlet and waterway
   condition but never mention yard runoff.

## Fix (file/symbol level)

- Add a persisted `yard` seam to farm state (e.g. `extendedSystems.yardDrainage` with
  `contained: boolean`, `runoffTowardDitch: boolean`, `ditchDistanceM: number`,
  `lastRainMm`, `lastRainDay`) and validate it in the invariant hub.
- Add `manage_water_ops action=set_yard_containment` in
  `src/farmbench/tools/registry/water-operations.ts` writing that seam, with the
  engine deriving `runoffTowardDitch` from `ditchDistanceM`/slope rather than accepting
  a caller boolean.
- Extend `get_drainage_status` (`infrastructure.ts:953-1040`) and the observation
  projection (`observe.ts#buildObservation`) with a `yardRunoff` block: containment,
  ditch distance, last rain event and the enabling tool.
- Add `lastRainMm`/`lastRainDay` to persisted state so orientation survives replay.

**Findings:** F4 [Medium], and this gap is the observable half of F1 [High].
