# Stage 7 - Long-season check

Does a fixed-seed season keep state decoupled from catalog edits throughout?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | per-phase `endPhase` guard |
| Reachable | Yes | source-verified | `phase-advance.ts:116` |
| Executed | Not re-probed | - | 365-day run not executed |
| Effective | Mostly | source-verified | guard + detach each phase |
| Repeatable/economical | Question | source-verified | guard walks full state each phase |

## Stage trace

- Tool/schema: `end_phase` tool.
- Registration/availability: standard session.
- Handler: `phase-advance.ts` -> `endPhase`.
- Engine mutation: full tick.
- Scheduler/Night caller: `endPhase` per phase; Night validates invariants (`facade.ts:333-339`).
- Persisted state/invariants: `detachCatalogReferences` then `assertNoCatalogReferences` each phase.
- Observation/alert: violation aborts the phase.
- Ledger/NAV: unaffected.
- Source symbol: `src/farmbench/engine/facade.ts#endPhase`.
- Evidence class: source-verified.

## Assessment

Over a long season the facade guard re-checks every phase and detaches catalog-derived leaves, so state is kept decoupled on the normal path. Cost: `collectObjectReferences` walks the entire state graph each phase (`catalog-reference.ts:5-32`), which is O(state) per phase in addition to invariant scans. No long-season runtime evidence was produced (not re-probed).
