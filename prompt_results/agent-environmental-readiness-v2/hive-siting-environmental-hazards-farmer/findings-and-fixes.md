# Findings and fixes — hive siting

Ranked by severity. Evidence class in brackets. Seed 42 / standard diversified
farm / 365 days; runtime not re-probed.

## H1 [High] `manage_bees place` leaves a stale `siteKind`, so siting hazards do not apply to placed hives

- Evidence: source-verified. `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:216-223` (seam upserted only for briefing seam / plan target) vs `src/farmbench/engine/bees.ts:1100-1109` (system reads `seam.siteKind`).
- Why: the ApiaryState gets `placement`, but the daily hazard reads the seam. A hive placed at `stock_route`/`water_point`/`spray_adjacent` without a briefing is treated as safe. Reposition does it correctly (`registry-livestock-bees-actions.ts:1254`), so the bug is place-specific.
- Exact fix: in `manageBeesPlace`, always upsert the seam with the chosen site, e.g. build `targetSeam = { ...(briefing.seam ?? {}), colonyId, siteKind: site }` (mirroring reposition) and call `upsertApiarySeam` even when no briefing/plan exists.
- Positive regression: place at `stock_route`, advance one apiary tick, assert `sitingHazardFactor > 0` and a `HIVE_STOCK_HAZARD` notice.
- Negative regression: place at `yard`, advance, assert `sitingHazardFactor === 0` and no hazard notice.

## H2 [High] No 365-day siting profit lens

- Evidence: source-verified. `src/farmbench/engine/apiary-quality.ts:667-684` returns per-day values only; no projection tool in `quotesToolEntries` (`src/farmbench/tools/registry/quotes.ts:1180-1200`).
- Why: the agent can see instantaneous hazard but cannot decide whether relocation pays back over a season, so the economic loop is blind.
- Exact fix: add a read-only tool (e.g. `project_hive_siting`) that composes `assessHiveSiting`, `repositionCost`, expected nectar-season days and honey price into an expected net cents for staying vs relocating; keep it pure and state-derived.
- Positive regression: a stock-route site with a nearby neighbour projects a negative net for staying and a positive net for relocating to yard.
- Negative regression: a yard site projects zero relocation benefit.

## M1 [Medium] `assess_hive_siting` reports the nearest field as `nearestSensitiveNeighbour` and defaults distance to 5 km

- Evidence: source-verified. `src/farmbench/tools/registry/quotes.ts:1150-1171`.
- Why: the field name implies the community sensitive neighbour (`src/farmbench/engine/community.ts:899`), and the 5 km default understates `hazardFactor`/`driftExposureFactor` (proximity floors at 0.2 anyway). The daily system uses the correct neighbour (`bees.ts:1101-1108`), so advisory and reality disagree.
- Exact fix: import `nearestSensitiveNeighbour` in `quotes.ts`, default `neighbourDistanceKm` to its `distanceKm` when the caller omits it, and return that neighbour (or `null`) under `nearestSensitiveNeighbour`.
- Positive regression: with a sensitive neighbour at 0.5 km, the tool returns that neighbour and `hazardFactor` near the maximum.
- Negative regression: with no neighbours, `neighbourDistanceKm` defaults to a neutral value and `nearestSensitiveNeighbour` is `null`.

## L1 [Low] Siting/drift factors are stale for one tick after a move

- Evidence: source-verified. `sitingHazardFactor`/`driftExposureFactor` are only written by the daily system (`src/farmbench/engine/bees.ts:1433-1434`); place/reposition do not clear them.
- Why: after relocating to a safe site the persisted readout still shows the old hazard until the next apiary tick, which can mislead a read-then-decide agent.
- Exact fix: clear `sitingHazardFactor`/`driftExposureFactor` (or recompute) in the place/reposition result state.
- Positive regression: reposition to yard, immediately read, expect factor 0.
- Negative regression: reposition remains priced and stress notice still emitted.
