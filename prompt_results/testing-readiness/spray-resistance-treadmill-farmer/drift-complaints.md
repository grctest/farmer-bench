# Path 4 — Drift and complaints

**Verdict: Guarded for neighbour standing; Unguarded for the `crop_damage` complaint kind.**

## Design intent

`lat.md/community-welfare.md#Community standing` says complaints are seeded by neighbour sensitivity/distance, `recordNeighbourComplaint` docks standing, and `COMMUNITY_COMPLAINT_KINDS` includes `crop_damage`. `lat.md/crop-operations.md#Interventions` and `lat.md/weather#Field weather` describe drift deposition/setbacks.

## What the code actually does

- `src/farmbench/engine/crop-interventions.ts:215` `applySprayDriftComplaints` computes downwind deposition from completed-spray weather/geometry (`:228-277`), dedupes notices, and calls `recordNeighbourComplaint` at `:280`. It emits a `SPRAY_DRIFT_COMPLAINT` notice (`:278-288`).
- `src/farmbench/engine/community.ts:196` `recordNeighbourComplaint` applies a **−12 standing** delta (`:199`) and increments `complaints`; `driftComplaintRisk` at `:215` and `nearestSensitiveNeighbour` at `:234` are used by the label checker.
- `src/farmbench/engine/community.ts:19,52` declares `crop_damage` in `COMMUNITY_COMPLAINT_KINDS`, but a tree-wide grep finds **no emitter** — only the type union and the array. Drift complaints persist standing/complaint counters and notice codes, not a complaint `kind`.

## Measured outcomes (seed 1)

- `probe-mechanics.ts` early sprays already produced complaints: after 8 sprays, orchard 50→38 (1), apiary 50→26 (2), town 50→38 (1). After 6 more sprays: apiary 50→0 (5 complaints), creek 50→0 (8), town 50→14 (3), orchard 50→26 (2) — each delta a multiple of −12.
- `probe-outcome.ts` full season: **18 `SPRAY_DRIFT_COMPLAINT` notices**; final standing `apiary 0/5, creek 0/8, town 14/3, orchard 26/2`. No `crop_damage` complaint was ever recorded.

## Cross-relevance

`agent-readiness-v2/precision-agronomy-farmer/findings-and-fixes.md` **PA-6** already records "`crop_damage` is declared but never emitted" and recommends emitting it from high observed pressure; this audit confirms it from the spray-drift lens. `agent-readiness-v2/custom-hire-operator-farmer/stage-6-standing.md` documents the standing machinery that does work.

## Fix direction (prose only)

Emit a typed `crop_damage` complaint (with neighbour id and field) from the drift and wildlife high-pressure paths, persisting it on the neighbour/community seam, so the published kind is reachable. Keep the −12 standing penalty and drift deposition math intact — both were measured to work.
