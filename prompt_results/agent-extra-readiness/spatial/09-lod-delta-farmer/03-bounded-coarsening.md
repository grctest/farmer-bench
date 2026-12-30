# 3. Bounded coarsening — the `1 → 5 → 10` ladder and the degraded flag

## What the design says

`lat.md/spatial-internals.md#Level of detail`: `decideLOD` picks the finest `cellM` that fits using `max(1, floor(base1mCells / m²))`, and a downgrade always carries a non-null warning that `enforceLOD` refuses to drop (throws when a degraded decision has none). Even an over-budget 10 m decision is accepted with a warning rather than refused. `ensureFieldGrid` reuses an existing accepted entry instead of reallocating every tick.

## Source check

- `lod.ts#decideLOD` walks `[1, 5, 10]` starting at the requested cell size and stops at the first that fits or at `cellM === 10`; there is no fourth step.
- `lod.ts#enforceLOD` calls `decideLOD`, runs `lodBriefingWarning`, and throws if `degraded && briefingWarning === null`; returns `{decision, briefingWarning, mustWarn: decision.degraded}`.
- `grid-tick.ts#ensureFieldGrid` calls `enforceLOD(lodInput).decision` only when `strictLODEnforcementEnabled`; otherwise `decideLOD`. It reuses an existing entry when `cellM` and cell count match, and stores `decision.warning` on the entry.
- `grid-tick.ts#applyGridTickToState` ORs the run-config strict flag with the per-call option before allocation.

## Probe evidence (seed 1)

`probe-02-memory-lod.seed1.ts`:

| Input | Decision | Degraded | Warning |
|---|---|---|---|
| 2,314,098 cells, requested 1 | `cellM 1` | false | null |
| 2,314,099 cells, requested 1 | `cellM 5` (92,563 cells) | true | non-null |
| 5× the cap, requested 1 | `cellM 10` | true | non-null |
| 1e9 cells, requested 1 | `cellM 10` (10,000,000 cells, 1106.3 MB — still over cap) | true | non-null (`cellM 1m → 10m`) |
| 1e9 cells, requested 10 | `cellM 10`, still over cap | false | non-null (`"…exceeds maxGridMB 256MB even at cellM 10m…"`) |
| 1 m over cap, requested 5 | `cellM 5` | false | null |
| `enforceLOD` on the over-cap case | `cellM 5`, `mustWarn=true`, briefing equals decision warning | — | — |

`probe-02` also drove the **live allocation path**: `ensureFieldGrid` on a 1600 m × 1600 m field (633 acres, 2.56M cells at 1 m = 283.2 MB) returned `cellM=5`, `cells=102,400`, `chunks=25`, and the exact non-null warning `"LOD guard: estimated 283.2MB exceeds maxGridMB 256MB; cellM 1m → 5m (102,400 cells, 11.3MB). Fidelity reduced — see realism/08."`

`probe-05` confirmed the same coarsening across the tick (same `cellM` after ticks; no reallocation).

## Defects

- **F-06 (low) `enforceLOD` `mustWarn` is inconsistent with the warning.** When the requested size is 10 m and the estimate is still over cap, `decideLOD` returns `degraded=false` with a non-null `warning`; `enforceLOD` reports `mustWarn=false`. A caller that gates on `mustWarn` would drop a real over-budget warning. (The live grid tick gates on `entry.lodWarning !== null`, so the current path is safe.)
- **F-01 (high)** the ladder cannot be exercised by an agent on the public surface in the seed-1 season: no tool sets `maxGridMB`, `cellM` or a field large enough, and acquired fields get no `gridRef` (see `01-orientation.md`).

## What works

- Ladder strictly `1 → 5 → 10`; never coarsens beyond 10.
- Every degraded decision (ladder step) has a non-null warning; `enforceLOD` throws if that invariant is ever broken.
- Over-budget 10 m is accepted with a warning instead of throwing or refusing the season.
- `ensureFieldGrid` reuse path avoids per-tick reallocation (`existing.cellM === decision.cellM && existing.field.grid.cells === estCellsFor(decision.cellM)`).

## Fix directions

1. Return `mustWarn: decision.warning !== null` from `enforceLOD` (or make `mustWarn` true whenever `briefingWarning !== null`) so the over-budget 10 m warning cannot be gated away.
2. Make the sizing input reachable (F-01) and/or document that `maxGridMB` is a deployment cap, not an agent lever.
3. Restrict the `overEven10` warning text to state the accepted cell size and residual budget so agents can see the residual overrun (currently the degraded branch only shows the estimate at the selected cellM).

## Evidence

- `probes/probe-02-memory-lod.seed1.ts` / `.out`
- `probes/probe-05-delayed-replay.seed1.ts` / `.out`
- `src/farmbench/engine/spatial/parallel/lod.ts#decideLOD`, `#enforceLOD`, `#lodBriefingWarning`
- `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid`, `#applyGridTickToState`
