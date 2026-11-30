# Stage 4 — Placement and relocation (hive-siting farmer)

Verdict: **Broken on placement; relocation fixed** (`F41-02`).

## What works

- **[S]** `manageBeesReposition` (`tools/livestock/registry-livestock-bees-actions.ts:1100-1223`) sets `siteKind: site` in `targetSeam` (`:1136-1141`), charges a ledger-backed `repositionCost`, applies `hiveMoveStress`, and upserts the seam. The previously reported "hazard survives relocation" defect no longer reproduces.
- **[S]** `hiveMoveStress` rewards briefed/night moves, and `manageBeesPlace` (`:107-124`) prices distance via `repositionCost` with an `INSUFFICIENT_FUNDS` guard.
- **[S]** `upsertApiarySeam` (`registry-apiary-upkeep.ts:96-112`) bounds retained seams to 40 and requires an existing colony.

## What is broken / missing for an AI agent

- **[S]** **`F41-02`:** `manageBeesPlace` posts `placement: site` on the apiary row (`:168-179`) but builds its seam patch from `briefing.seam`/`seamFromPlan` without `siteKind` (`:180-187`), so `upsertApiarySeam` merges over any older `siteKind`. **[S]** `bees.ts:983-992` reads `seam.siteKind`, not `entry.placement` — the new placement's hazard is not applied.
- **[S]** The public `site` argument only accepts three kinds (`bees.ts#isApiaryPlacement:171-175`), so a hazardous `stock_route`/`water_point` assessment can only be produced by separately supplying a `siteKind` briefing argument — an undocumented two-channel contract.

## Fix

Set/overwrite `siteKind` on every `manageBeesPlace` call (falling back to `site`) and share one site-kind validator between the tool and the assessment engine.

## Evidence

[S] `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:58-207,1100-1223`, `src/farmbench/tools/livestock/registry-apiary-upkeep.ts:96-112`, `src/farmbench/engine/bees.ts:983-992`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Broken on placement (`F41-02`)** against current source: stage 'Placement and relocation'. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `MAX_FIELD_SETBACK_M`, `fieldSetbackDistancesFromFeatures`, `WATER_SETBACK_MIN_DISTANCE_M`, `waterSetbackGate`. Leading caveat: [High] no 365-day siting profit lens exists and `manage_bees place` still leaves a stale `siteKind`.
