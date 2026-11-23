# Stage 6 — Tick-set assertion

Trace `assertSameSystemSet`: is it invoked on real tick runs to catch a drifting system set?

## What the design promises

`lat.md/design-decisions.md#Comparability contracts` says `src/farmbench/engine/tick.ts#assertSameSystemSet` rejects missing or extra systems so silent physics drift fails loudly. `lat.md/architecture.md#Rulesets and comparability` repeats that `runTick` throws on system-set divergence.

## The live-caller chain (verified)

The assertion is reachable from every dispatcher phase advance:

```
invokeTool(session, 'end_phase'|'advance_one_day'|'end_day')
  -> src/farmbench/runner/dispatcher.ts (advance_one_day special case :1213-1252)
  -> src/farmbench/runner/phase-advance.ts:105
       endPhase(run, session.systems, session.expectedSystems)
  -> src/farmbench/engine/facade.ts:281-287
       runTick(run.state, resolvedSystems, {seed}, resolvedExpected, {validate})
  -> src/farmbench/engine/tick.ts:79-81
       if (expected !== undefined) assertSameSystemSet(systems, expected)
  -> src/farmbench/engine/tick.ts:105-119  (throws TypeError on mismatch)
```

`session.systems` and `session.expectedSystems` are both built at `dispatcher.ts:414-415`. The facade's default path (no explicit systems) also supplies an expected set via `standardSystemNames(defaultOptions)` at `facade.ts:263-265`, so direct `endPhase(run)` calls are covered too. Only callers that deliberately pass `systems` *without* `expected` bypass the check — none of the production paths in the chain above do.

`runTick` additionally calls `validateSystemOrder` (`tick.ts:82`, implemented `:122-141`), which rejects unknown, duplicate or out-of-order systems against `CANONICAL_SYSTEM_ORDER` (`:18-35`). That check runs unconditionally, independent of `expected`.

## Probe evidence

| Checkpoint | `assertSameSystemSet(session.systems, session.expectedSystems)` |
|---|---|
| Opening | no throw |
| After each of the three activations | no throw |
| Mid-season day 181 before activation | no throw |
| Immediately after bee activation | no throw |
| After second enterprise | no throw |
| End of 1460-tick year | no throw |

`session.expectedSystems` equals `session.systems.map(name)` at every checkpoint, and `standardSystemNames` recomputed from the catalog after activation equals the opening value. This is a genuine live gate with a real caller chain, not a published-but-unwired helper — a good answer to the prompt's "is it invoked on real tick runs?" question.

## What is broken or missing

The assertion is **name-only**: `assertSameSystemSet` maps systems to `system.name` and compares set membership (`tick.ts:109-117`). Its own comment (`:102-103`) declares this intentional so differently-configured instances of the same slot (climate overrides, shock hooks) still satisfy the contract. The consequence is that the gate detects *addition or removal* of a system slot but not substitution of a same-named system with different physics. Domain activation cannot cause that substitution because the options are catalog-derived and fixed at session creation (Stage 5), but the guarantee is narrower than "identical physics".

A second, minor exposure: `runTick` only calls `assertSameSystemSet` when the caller supplies `expected`. The nightly harness and performance paths call `endPhase(firstRun)` / `endPhase(baseRun)` without explicit systems or expected (`validity/nightly-harness.ts:185-186`, `validity/performance.ts:164`). Those still get the facade-derived expected set, so they are covered; the comment at `facade.ts:226` ("Explicitly supplied systems keep order-validation only") is the only true bypass, and no production caller uses it for tier-critical runs.

## How to fix

Attach a deterministic config fingerprint to each system at construction (e.g. hash of the relevant `StandardSystemOptions` slice) and extend `assertSameSystemSet` to compare `name:fingerprint` pairs. Keep the existing order validation. Optionally make `runTick` require `expected` for any non-empty `systems` array so an explicit caller cannot silently skip the set check.
