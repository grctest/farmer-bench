# System order

`runTick` guards ordering and duplicates unconditionally; exact-set equality is opt-in via `expected` (production callers pass it).

- **S** `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` is the single order authority; `#runTick` (`:71`) calls `#assertSameSystemSet(systems, expected)` only when `expected !== undefined` (`:87–88`), then always runs `#validateSystemOrder` (`:121`). `#assertSameSystemSet` (`:113`) reports missing/extra names.
- **S** production callers supply the expected set: `src/farmbench/engine/facade.ts#endPhase` uses the cached `standardSystemNames`, `src/farmbench/runner/dispatcher.ts` and `src/farmbench/runner/phase-advance.ts` pass session systems. `lat.md/simulation.md#Tick ordering` states the guard unqualified; finding DA-1 (Medium) recommends requiring `expected` or defaulting it to `standardSystemNames({})` for direct callers.
- **R** no deliberate divergence probe (missing/extra/duplicate/out-of-order) was re-run in this pass; the 1,460-tick no-op completed without a system-set error, which is a positive control but not a negative-gate test.

Verdict: production paths are exact-set guarded; the library API leaves completeness opt-in.
