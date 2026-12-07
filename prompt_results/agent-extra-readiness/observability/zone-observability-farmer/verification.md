# Verification — zone-observability farmer

## Fixed setup

- Seed 42 (probe would use `--seed 1`); current single ruleset; opening scenario "standard diversified farm"; horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe; no `bun test`/check chain/`lat` CLI).

## What was verified

- `OBS_PAGE_MAX = 25`; `paginate` clamps limit and computes `nextCursor` (zone-observability.ts:16, 39-60).
- `pagingError` rejects bad cursor/limit and `limit > OBS_PAGE_MAX` (zone-observability.ts:63-80).
- Paged tools call `pagingError` then `paginate` (registry/grid.ts:147/243, registry/observe.ts:141/151, registry/observability.ts:468/1168, 1194/1289, 1417/1435, 1493/1510, 1584/1597).
- `buildZoneAlerts` builds cause chains/severity and validated enabling tools (zone-observability.ts:544-714).
- `zoneBriefingAlerts` maps to `AlertObservation` preserving cause and severity (zone-observation.ts:36-52).
- `buildZoneAlerts` reads `field.zones ?? []` and `herd.cohorts ?? []`, so it is empty without zones/cohorts.
- The repository is single-ruleset (spatial-realism.md:3-5; README).

## What was not verified

- A byte-identical standard-vs-realism observation comparison (no standard mode exists; no run authorized).
- A live cursor walk across a large zone set (source proves the math for a stable array).
- That no cell is dropped/duplicated across phases (depends on F08-3).

## Queries used (rg / grep, scoped)

- `paginate\(|OBS_PAGE_MAX|pagingError` over `src/farmbench/**/*.ts`
- `zoneBriefingAlerts|buildZoneAlerts` over `src/farmbench/**/*.ts`
- `standard|realism` over `src/farmbench/engine/run-config.ts`
- Direct reads: `zone-observability.ts` (1-745), `zone-observation.ts` (1-124), `observe-views.ts` (3300-3460), `spatial-realism.md` (1-43), `engine-support.md` (67-73), `tools.md` (25-31).

## Evidence summary

| Claim | Class | Citation |
|---|---|---|
| Page cap 25 | source-verified | zone-observability.ts:16 |
| Correct nextCursor | source-verified | zone-observability.ts:49-53 |
| pagingError validation | source-verified | zone-observability.ts:63-80 |
| Cause chain + severity preserved | source-verified | zone-observability.ts:544-714; zone-observation.ts:36-52 |
| Empty without zones | source-verified | zone-observability.ts:575-712 |
| Single ruleset (no standard) | source-verified | spatial-realism.md:3-5 |
| Live seeded behaviour | not re-probed | — |
