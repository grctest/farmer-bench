# 02 — Single tick builder & single invoke core; finance split

Sources: BENCH-2, BENCH-3 · SMELL-4.

## Goal

Exactly one physics: one canonical tick assembly, one tool-invoke core. Eliminate the
"two benchmarks" (`direct` vs `dispatcher`) and "three tick sets" (facade vs dispatcher
vs `createStandardSystems`) classes of incomparability.

## Background (as-is)

- `runner/scripted.ts:751-870` (`invokeDirectTool`, `direct.end_day`, duplicated reflection
  `:836-860`) vs `runner/dispatcher.ts:760-992,399-463` (`invokeToolCore` with observation,
  `applyObservability`, `commitPhase`, scratchpad clearing, `phaseMetrics`, `evidence.injectionFollowed`).
  `executionPath: 'direct'|'dispatcher'` changes hashes, NAV, reflection eligibility, persistence.
- `engine/tick.ts:8-24,45-86` — `CANONICAL_SYSTEM_ORDER` lists 15 systems; `validateSystemOrder`
  rejects misorder/duplicates/unknowns but allows any subset. Three assemblers diverge:
  `facade.endPhase` default, `dispatcher.createSession` (+`resources`, inspection-probability→finance),
  `systems.createStandardSystems` (supports `supplyShocks`/`climate` no caller wires).
- `engine/finance-system.ts:82-1327` — ~1246-line `run` closure (household, insurance billing,
  payroll penalties, structures wear, covenants) calling `computeNav` twice per tick (`:1295,1311`).

## End state

1. `advanceOnce(session, name, args, { persist, observe })` is the sole invoke implementation;
   `invokeDirectTool` / `invokeToolCore` are thin flags over it. Same seed + same ops ⇒ identical
   `stateHash`, or an explicit diff failure (new cross-path equivalence test).
2. `createStandardSystems(runMode)` is the sole tick assembler; `runTick` takes an expected-set
   and asserts exact set membership (not just order). `facade.endPhase` and dispatcher sessions
   both go through it. No silent subset ticks.
3. `finance/` split into `household.ts`, `insurance-billing.ts`, `payroll.ts`, `covenants.ts`
   (+ `index.ts` composing `financeSubsystems`), each independently unit-testable. Per-tick NAV
   polling removed from the hot path (recompute only where the covenant decision needs it; task 10
   may cache later with proof).

## Step plan

1. Write the cross-path equivalence test first (same scripted ops via direct + dispatcher ⇒ same hash).
   Confirm it fails, capturing the current divergence as the regression baseline.
2. Extract shared `advanceOnce`: unify arg validation, `tool.invoke`, reflection handling, round/failure
   accounting, observation/persistence gating. Convert both `end_day`/`end_phase` blocks to call it.
   Keep `persist`/`observe` flags at the boundary; physics identical in both modes.
3. Introduce `RunMode → expected TickSystemName[]` table; add `assertSameSet` to `runTick` path
   (new function, keep `validateSystemOrder` for ordering). Migrate `facade.endPhase`,
   `dispatcher.createSession`, and any `createStandardSystems` callers to the single builder.
   Add a set-equality test per run mode (standard vs realism tiers, shock/competitor on/off).
4. Split `finance-system.ts` mechanically: extract each night-subsystem with its current logic verbatim,
   then remove duplicate NAV scans. Add per-subsystem unit tests (payroll without booting household, etc.).
5. Run full `bun test` + golden suites; document any intentional hash changes with comparability trailers.

## Acceptance criteria

- [ ] Cross-path equivalence test green (identical `stateHash` for identical ops, both paths).
- [ ] Exact-set tick test green per run mode; subset-tick construction throws.
- [ ] Three assemblers reduced to one (`grep createStandardSystems|endPhase` shows single definition site used by both).
- [ ] Finance subsystems independently instantiable/testable; no `computeNav` per-tick polling in the hot path.
- [ ] `bun run check` + `bun test` green.

## Fidelity guardrails

- Unification must not delete physics from either path to make them match (no "meet in the middle"
  by dropping observation effects or persistence semantics). The surviving behavior is the
  higher-fidelity union, even if slower.
- Finance split is behavior-preserving: move code verbatim first, optimize second (task 10, with proof).

## Risks / notes

- Hash comparability will break during migration (expected). Sequence golden updates after task 01
  so NAV + tick changes land together with one trailer.
