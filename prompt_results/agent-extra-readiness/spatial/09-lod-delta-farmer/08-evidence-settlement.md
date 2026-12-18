# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that LOD coarsening is
bounded, warned and replayable, or are the helpers advisory-only?

## What works (source-verified)

- The four-phase clock bounds the season: `src/farmbench/engine/clock.ts#PHASE_WINDOWS`,
  `TICKS_PER_CROP_YEAR = 1460` (`src/farmbench/core/calendar.ts`), and the grid tick runs at the
  tail of the agronomy system on every phase via
  `src/farmbench/engine/agronomy.ts:2261-2265` → `applyGridTickToState` (`grid-tick.ts:1570`).
- The codec and replay are genuinely live and deterministic (Stages 6-7), and `replay` emits a
  `resumedMatches` boolean (`cli/commands/replay.ts:388`). LOD notice dedupe means a warning is
  recorded once per field (`grid-tick.ts:1616-1620`).

## What is broken or missing for the AI agent

- **No observable season evidence for the lens.** `buildObservation` has no grid/LOD projection
  (Stage 1/4); the warning notice is passive and droppable (Stage 4); at seed 1 the cap is never
  crossed (Stage 3); and `get_grid_status` is the only read the agent must discover itself. The
  "bounded, warned, replayable" edge is therefore not something a seed-1 agent can observe or use.
- **No validity gate or artifact covers it.** Grep of `src/farmbench/validity/` finds no `GRID_LOD`,
  `lodDegraded`, `gridReplay`, `deltaStats` or `maxGrid` reference. `lat.md/validity.md:39` merely
  records that at the default cap no downgrade occurs; `lat.md/validity.md:59-61` files grid parity
  under performance, not LOD evidence. Publication validity cannot distinguish a run where the
  guard worked from one where it was never exercised.
- **Replay evidence is incomplete.** `restoreGridSnapshotsForReplay` returns `deltaStats` and
  `verifiedChecksums` but `replay.ts:383-389` drops them, and the replay is masked by full base
  rasters (Stage 7).
- The helper seam is mostly advisory at the agent boundary: `lodBriefingWarning` has no independent
  caller (L1), `computeDirtyChunks` no live caller (M1), `resampleFieldGridToCellM` no caller (M3).

## Fix

- Add a validity/evidence artifact binding the LOD decision, the surfaced warning, the delta
  chunk list and `resumedMatches` for a fixed-seed run, and make it a publish gate for the lens.
- Emit `deltaStats`/`verifiedChecksums` in `replay` output, make the delta authoritative (Stage 7),
  and project `grid.lod` into `buildObservation` with a registered, prioritized notice (Stage 4).
  With those, a seed-1 365-day replay would produce observable, decision-changing evidence rather
  than advisory helpers.

*Evidence: source-verified; no dispatcher probe was run.*
