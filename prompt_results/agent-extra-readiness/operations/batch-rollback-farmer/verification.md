# Verification method and evidence

## Scope

Audit of the narrow batch-rollback slice
(`prompts/extra-prompts/operations/09-batch-rollback-farmer.md`), re-derived
against the current tree on 2026-12-29. The lens is whether a failed batch
restores every mutable seam that the session snapshot actually captures,
through the public tool surface.

## Docs read

Root `README.md` plus the non-test `lat.md` design docs, with focus on:

- `lat.md/runner-internals.md#Session snapshots and perturbation`
- `lat.md/tools.md#Dispatcher sessions`
- `lat.md/scheduler.md#Carry-over and resume`

Also consulted: `lat.md/state-seams.md`, `lat.md/design-decisions.md#Immutable
state`, `lat.md/simulation.md`, `lat.md/spatial-internals.md`,
`lat.md/tool-plumbing.md#Grid observability tool`, `lat.md/providers.md`,
`lat.md/testing.md`. The `plans/`, `deferred/`, `lat.md/tests/**` and
`lat.md/.cache/**` trees were not read, per the prompt.

## Source anchor check

| anchor | file | occurrences in `src/` | live caller |
|---|---|---|---|
| `invokeBatch` | `src/farmbench/runner/dispatcher.ts` (line 1806) | 4 | `providers/session.ts:1208`, `runner/play.ts:225`, `season/human-baseline.ts:225` |
| `snapshotSessionMutable` | `src/farmbench/runner/session-snapshot.ts` (line 67) | 4 | `dispatcher.ts:1849` (snapshot only) |
| `restoreSessionMutable` | `src/farmbench/runner/session-snapshot.ts` (line 102) | 2 (export + test) | **none in `src/`**; tests only (`tests/unit/zz-todo-v3-contracts.test.ts:255`) |
| `cloneGridStore` | `src/farmbench/runner/session-snapshot.ts` (line 55) | 2 | `snapshotSessionMutable` |
| `invokeTool` | `src/farmbench/runner/dispatcher.ts` (line 961) | 41 | `runner/play.ts`, `providers/session.ts`, CLI/tests |
| `GridTickSnapshot` | `src/farmbench/engine/spatial/grid-tick.ts` (line 1960) | 8 | `persistence/grid-snapshots.ts`, `get_grid_status` (only with a run store) |

`restoreSessionMutable` is re-exported from the dispatcher barrel
(`dispatcher.ts` lines 106–111) but has no production call site. This is a
published helper with no caller.

## Probe execution

All probes are fixed seed `1` and captured under [`probes/`](probes/); each
uses only `createRun`, `createSession`, `invokeTool`, `invokeBatch`,
`snapshotSessionMutable` and `restoreSessionMutable`.

1. **`probes/probe-intra-batch-rollback.seed1.ts`** — `--seed 1` dispatcher probe.
   Orients with `get_observation`, takes a pre-batch snapshot, then submits:
   `start_work_order(till)`, a failing `plant_field` (no seed in inventory),
   and a later `start_work_order(mulch)`. Observed:
   - results `[OK, VALIDATION_ERROR, OK]` — the failing step did **not** abort
     the batch or skip the later call;
   - work orders `0 → 2` (`WO-001`, `WO-002`) — pre-batch state was **not**
     restored;
   - `roundsUsed 1 → 2`, `transcript 1 → 4`.
2. **`probes/probe-snapshot-restore.seed1.ts`** — `--seed 1` snapshot/restore
   probe. Allocates a live grid with one `end_phase`, snapshots, mutates a
   cell to `999` and creates a work order, then calls
   `restoreSessionMutable`: the grid cell returns to
   `98.53699493408203` (`checksum 6764c273`) and work orders return to `0`
   (the by-reference `run` is not a live residue because dispatcher commits
   replace the run object). The probe also shows `callIdFingerprints` is not
   captured: a reused `cid-1` raises `CALL_ID_CONFLICT` after restore.

## Environment limitation (365-day season)

A full 365-day live dispatcher year was **not executed**. In this environment
one simulated day costs roughly 14 seconds (the probe measured `end_phase`
calls at 4.9 s, 3.0 s and 5.7 s), so a 365-day season (1,460 ticks) would take
hours and is impractical here.

Instead:

- the committed seed-1 reference artifact
  `docs/reference/scripted-year-baseline.json` was inspected: seed `1` is
  `completed`, profit `-23045970` cents, final hash `362bcd64…`; none of the
  12 mechanic scenarios exercises a failing mid-batch rollback, so it provides
  no year-scale evidence for this slice;
- the rollback semantics were verified and probed at the dispatcher/session
  seam, which is the seam the prompt defines.

## Evidence classes

- `source-verified` — file/symbol and live-caller chain traced in `src/`.
- `runtime-probed (dispatcher)` — fixed seed-1 dispatcher probes captured under
  `probes/`.
- `reference-artifact` — committed file under `docs/reference/`.

## Summary

- Source anchors checked: 6; missing: 0; zero-caller helpers: 1
  (`restoreSessionMutable`).
- Probes executed: 2 (seed 1); both reproduce the reported behaviour.
- Year-scale live run: not executed (recorded above).

