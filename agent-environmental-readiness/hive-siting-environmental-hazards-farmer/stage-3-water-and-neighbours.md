# Stage 3 — Water and neighbours

The persona expects proximity to water points and sensitive neighbours to change site risk. `nearestSensitiveNeighbour` is a live helper, but it serves spray setback checks and community complaints — never hive siting. Water points are represented only as one categorical `siteKind` label folded into the stock-route hazard; there is no world water-point geometry, no distance-to-water risk, and `waterCheckPassed` is stamped true unconditionally.

## What works

- `nearestSensitiveNeighbour(state)` (`src/farmbench/engine/community.ts:234-250`) filters neighbours to `beekeeper`, `water_body`, `sensitiveCrop` or `town` and returns the nearest by `distanceKm`, then id. It is genuinely used by production code: `applyCommunityComplaintEvents` (`community.ts:289-330`, call at `:313-318`) targets drift/runoff complaints and docks standing via `recordNeighbourComplaint`; `livestock-husbandry.ts:16,1096` and `tools/work-order-label-checks.ts:12,128,296` use it for spray direction/setback ([[lat.md/community-welfare#Community standing]], [[lat.md/compliance-trade#Application label checks]]).
- Apiary drift *does* touch community standing: a bloom-time drift event computes `beekeeperFallout` (`bees.ts:769-777`) and subtracts `beekeeperHit` from every `kind === 'beekeeper'` neighbour's standing once per colony-day (`bees.ts:1068-1075`). [[lat.md/community-welfare#Community standing]]
- `geographyForageFactor` (`src/farmbench/engine/apiary-quality.ts:288-314`) models `waterDistanceKm <= 0.5 → 1`, decaying to 0.8, and is called by `manage_bees action:forage` (`registry-livestock-bees-actions.ts:1323-1332`) as an advisory `geographyFactor`. `water_point` is a valid hive-site kind in `HIVE_SITE_KINDS` (`state/foundation-seams.ts:114-122`).

## What is broken or missing for an AI agent

- **Neighbours never affect siting.** `assessHiveSiting` takes only a `siteKind: string` (`apiary-quality.ts:364`) — no state, no neighbour list, no distances. `createApiarySystem` never calls `nearestSensitiveNeighbour`. So a site next to a beekeeper or sensitive crop scores identically to an isolated one. [[lat.md/weather#Field weather]]'s `driftSetbackDistanceM` is not consulted either.
- **Water point is a label, not a hazard model.** `apiary-quality.ts:365` lumps `water_point` into the `SITING_STOCK_HAZARD` branch with exactly the same `colonyHealthPerDay: 1.5` / `herdHealthPerDay: 1` as `stock_route`; there is no separate water-point mortality/drowning term. `waterDistanceKm` only exists as a *caller-supplied default* (`distanceToBloomKm: 0.5`, `waterDistanceKm: 0.3`) in the advisory `forage` report (`registry-livestock-bees-actions.ts:1323-1328`), not derived from world state and not applied to any colony.
- **`waterCheckPassed` is not a check.** `parseHiveBriefing` accepts it as a free boolean (`registry-apiary-upkeep.ts:40-46,89`), and `manage_bees action:stand_upkeep` writes `waterCheckPassed: true` unconditionally with no water lookup (`:383,421`). A hazardous water-point site can therefore be "water checked" for free.
- **Sensitive-neighbour standing hit ignores proximity.** `beekeeperFallout` is applied to every beekeeper neighbour (`bees.ts:1071-1075`) rather than `nearestSensitiveNeighbour`, so distance and sensitivity do not moderate the consequence — contrary to `driftComplaintRisk` (`community.ts:~210-230`) which does weight distance.
- Even the live neighbour effects are invisible to apiary siting: `get_apiary_quality` returns `buyerStanding` but no neighbour list (Stage 1), so an agent cannot factor neighbours into a placement decision.

## How to fix

- Extend `assessHiveSiting` to accept the apiary site context (state + field + neighbours) and combine `HIVE_SITE_CONSTRAINTS`/`HIVE_SITE_KINDS` with a real water-point distance and `nearestSensitiveNeighbour` proximity; give `water_point` its own code/values instead of aliasing `stock_route`.
- Add a catalog/state water-point source and derive `waterDistanceKm` from it; make `waterCheckPassed` a seeded check that can fail and gates siting, rather than an unconditional true in `stand_upkeep` (`registry-apiary-upkeep.ts:383`).
- Route apiary drift standing fallout through `nearestSensitiveNeighbour` (`community.ts:234`) and `driftSetbackDistanceM` (`weather.ts:836`) so the nearest sensitive neighbour takes the hit; surface those neighbours in `get_apiary_quality`/`buildObservation`.
- Add seeded tests: two candidate sites with different `nearestSensitiveNeighbour` distances produce different siting scores; a near water point applies a distinct risk; `waterCheckPassed: false` blocks or penalizes placement.

## Evidence

Source-verified: `community.ts:234-250,289-330`; `livestock-husbandry.ts:16,1096`; `tools/work-order-label-checks.ts:12,128,296`; `bees.ts:769-777,1068-1075`; `apiary-quality.ts:288-314,364-390`; `registry-livestock-bees-actions.ts:1323-1332`; `registry-apiary-upkeep.ts:40-46,89,383,421`; `foundation-seams.ts:114-122`. Runtime probe unavailable (environment EIO), see folder README.
