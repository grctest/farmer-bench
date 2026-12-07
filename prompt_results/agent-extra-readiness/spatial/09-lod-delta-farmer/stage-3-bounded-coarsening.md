# Stage 3 — Bounded coarsening

Drive `decideLOD`; does it only step `1 → 5 → 10`, never beyond the ladder, and always mark a
degraded decision?

**Verdict: Functional.** The ladder is bounded and a degraded decision always carries a
non-null warning; `enforceLOD` refuses to drop it.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `decideLOD`, `enforceLOD`, `SpatialCellM` exported (`lod.ts:13-30, 71-119`). |
| Reachable | `ensureFieldGrid` calls `decideLOD`, or `enforceLOD` under strict mode (`grid-tick.ts:439-442`). |
| Executed | Every tick per gridded field. |
| Effective | Loop starts at requested `cellM` and stops at the first fitting size or at 10 m (`lod.ts:93-118`). |
| Observable | `decision.warning` stored on the entry and emitted as a notice (stage 4). |
| Settled | `cellM` persisted in world entry and snapshot. |
| Repeatable | Pure. |

## Stage trace

- **Tool/schema:** `--cellM` / `--strict-lod` run flags (`cli/args.ts:154`), surfaced through
  `get_grid_status`.
- **Registration/availability:** strict enforcement is opt-in via
  `strictLODEnforcementEnabledFor` (`run-config.ts:350-354`), OR-ed with a per-call option
  (`grid-tick.ts:1069-1071`).
- **Handler:** `decideLOD` / `enforceLOD`.
- **Engine mutation:** allocation `cellM` chosen in `ensureFieldGrid` (`grid-tick.ts:454-460`).
- **Scheduler/Night caller:** tick entry through `applyGridTickToState`.
- **Persisted state/invariants:** `GridFieldEntry.cellM`.
- **Observation/alert:** notice (stage 4).
- **Ledger/NAV:** indirect via quality factor.
- **Source symbols:** `lod.ts#decideLOD`, `lod.ts#enforceLOD`.
- **Evidence class:** source-verified.

Note: a still-over-budget 10 m decision is accepted with a warning by design (`lod.ts:105`); the
interaction of that acceptance with the reuse guard is F09-01.
