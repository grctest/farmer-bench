# Stage 3 - State population

Do tools that copy catalog data into state store only ids, never object references?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | tool handlers in `tools/registry/*` |
| Reachable | Yes | source-verified | dispatcher routes registered tools |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Mostly | source-verified | facade guard + detach at phase end |
| Observable/recoverable | Partial | source-doc | a leaked ref is only reported as a count |

## Stage trace

- Tool/schema: all state-mutating tools return a new `FarmState`.
- Registration/availability: `assertRegisteredToolsInstalled` at session boot (`dispatcher.ts:384`).
- Handler: each tool returns `{ state, code, data }`.
- Engine mutation: tools produce next state; `endPhase` runs the tick systems.
- Scheduler/Night caller: `runner/phase-advance.ts:116` calls `endPhase`.
- Persisted state/invariants: `assertStateInvariants` then `assertNoCatalogReferences` at run creation (`facade.ts:218-219`), restore (`269`, `279`) and phase end (`307`, `349`).
- Observation/alert: a violation throws `TypeError` naming the shared-reference count (`catalog-reference.ts:89-91`).
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/engine/state/catalog-reference.ts`.
- Evidence class: source-verified.

## Assessment

State population is guarded at the facade boundary and detached at `endPhase` (`facade.ts:343-349`), so productive systems that build records from catalog leaves (notably events) are cleaned before the guard re-checks. The weakness is detection precision and the persistence boundary - see findings FB09-H1 and FB09-M1.
