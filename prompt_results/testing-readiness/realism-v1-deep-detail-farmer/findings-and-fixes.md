# Findings and fixes — realism_v1 deep-detail farmer

Ranked by severity. All findings are **source-verified**; no season/replay/probe was executed. No fix was applied.

## F-1 — MEDIUM — `get_grid_status` and `zone-fanout.ts` cited at the wrong locations

- Prompt cites `src/farmbench/tools/registry/observability.ts` for `get_grid_status`; that file has zero occurrences. The tool is registered at `src/farmbench/tools/registry/grid.ts:82-84`; the public seam is `getGridStatus` at `src/farmbench/persistence/grid-snapshots.ts:155-156`.
- Prompt also cites `src/farmbench/engine/zone-fanout.ts`, which does **not exist** in the tree. Zone fan-out/observability is in `engine/zone-observability.ts` and `engine/realism/*`.
- Effect: an auditor following the prompt paths cannot reach the grid-status tool or the fan-out code. Functionality is present.
- Fix: correct the prompt/doc citations to `tools/registry/grid.ts#get_grid_status`, `persistence/grid-snapshots.ts#getGridStatus` and `engine/zone-observability.ts`; add `@lat` references at those definition sites.

## F-2 — LOW — `applyProportionalFieldEffect` is private

- Prompt cites it as a public symbol in `engine/scheduler/zone-commit.ts`; it is declared `function applyProportionalFieldEffect` at `:94` (no `export`) and is only reachable via `applyZoneCompletion` (`:65-91`).
- Fix: export it if it is intended as a tested seam, or correct the citation to `applyZoneCompletion` and document the private helper.

## F-3 — INFO — comparability and paging were not probed

- No `bun` binary on PATH and no live-model authorisation; `lat check` also failed on broken `@lat.md/core` / `@lat.md/stemmer` resolution.
- Fix: run two seeded standard runs (one build with realism modules present, one absent) and assert identical hashes; separately observe a >2,500-head individual herd and assert output bounded by `SENTINEL_SAMPLE_CAP`/`ANIMAL_PAGE_LIMIT`.

## F-4 — INFO — no hotspot defect in the active realism path

- All other cited symbols (`parseRulesetId`, `REALISM_SPATIAL`, `CANONICAL_SYSTEM_ORDER`, `runTick`, mask caps, `ensureIndividuals`, `advanceAnimalsSeir`, `expressEpd`, `advanceHerdDetail`, grid snapshot seams, `get_zone_detail`) were found in their cited files. Recorded as a positive finding, not a defect.
