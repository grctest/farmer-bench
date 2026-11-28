# Findings and fixes — realism_v1 deep-detail farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source/lat.md/golden change applied by this audit.

## Open findings

### F-1 — MEDIUM — `get_grid_status` cited at the wrong location (`S`)

Prompt cites `tools/registry/observability.ts#get_grid_status`; that file has zero occurrences. The tool is registered at `tools/registry/grid.ts:82-84`, and its public seam is `getGridStatus` at `persistence/grid-snapshots.ts:156`. `get_zone_detail` *is* at `registry/observability.ts:1080`, so the two tools are split across registry files. An auditor following the prompt path cannot reach the grid-status tool. Navigation drift only; functionality present.
**Fix:** correct the prompt/docs to `tools/registry/grid.ts#get_grid_status` and `persistence/grid-snapshots.ts#getGridStatus`; add `@lat` references at those definition sites.

### F-2 — LOW — `applyProportionalFieldEffect` is private (`S`,`R`)

Prompt cites it as a public symbol in `engine/scheduler/zone-commit.ts`; it is `function applyProportionalFieldEffect` (no `export`) at `:94`, reachable only through `applyZoneCompletion` (`:65-91`). Runtime probe (`R`) confirmed `zoneFactor` composes to the legacy whole-field effect, so the physics is correct.
**Fix:** export the helper if it is intended as a tested seam, or correct the citation to `applyZoneCompletion` and document the private helper.

### F-3 — INFO — comparability and large-herd paging not fully probed (`R` partial)

Configuration, ruleset rejection, caps (`2500/250/50`) and `zoneFactor` composition were runtime-probed (`R`); a full two-build hash comparison and a >2,500-head observation dump were not (no `bun`).
**Fix:** run two seeded standard builds (realism modules present vs absent) and assert identical hashes; observe a large individual herd and assert output bounded by `SENTINEL_SAMPLE_CAP`/`ANIMAL_PAGE_LIMIT`.

## Now-fixed (prior findings resolved in current source)

- **`engine/zone-fanout.ts` exists** — present at `src/farmbench/engine/zone-fanout.ts`, imported by `registry-work-orders.ts:72`, `registry-work-order-planting.ts:70`, `registry-work-order-harvest.ts:28`. Prior "zone-fanout.ts does not exist" half of F-1 resolved.
- **All other cited realism symbols present** — `parseRulesetId`, `REALISM_SPATIAL`, `CANONICAL_SYSTEM_ORDER`, `runTick`, mask caps, `ensureIndividuals`, `advanceAnimalsSeir`, `expressEpd`, `advanceHerdDetail`, grid-snapshot seams, `get_zone_detail` all found in their cited files (prior F-4 positive finding confirmed).
- **`lat check` runnable** — passes via node (`R`).
