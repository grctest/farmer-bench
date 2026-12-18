# Stage 7 — Hub assertion

**Question:** does `assertStateInvariants` actually invoke the ledger balance check on each posting, rather than only on demand?

**Docs:** `lat.md/invariants.md#Invariant hub`, `lat.md/simulation.md#Farm state and invariants`, `lat.md/validity.md#Publication gates`.

## What works

- **After every mutating tool call.** `src/farmbench/runner/dispatcher.ts#invokeToolCore` runs `assertStateInvariants(nextState)` before committing any handler result, whenever the tool is not read-only or the state changed (lines 1618–1640). A failure is returned as a `VALIDATION_ERROR` envelope with `reason: 'INVARIANT_VIOLATION'` and the message; the state is not committed.
- **After every tick.** `src/farmbench/engine/tick.ts#runTick` always runs `assertSummaryInvariants(current)` (line 109), which includes the cash equality, and runs the full hub when `validate` is true (line 117). `facade.endPhase` sets `validate` true on the Night close or when `validateAlways` is set (`facade.ts` lines 329–335), and passes it into `runTick` (lines 339–342).
- **At both ends of a Night tick.** `endPhase` runs the full hub on the incoming state before ticking when validation is on (lines 332–335), and `runTick` runs it again after the systems.
- **On persisted reads and restores.** `src/farmbench/persistence/snapshot-storage.ts` line 354 and `src/farmbench/persistence/run-store.ts` line 1054 call the hub; `restoreRun` calls it at `facade.ts` line 278, and `verify-run` at `src/farmbench/cli/commands/verify-run.ts` line 28.
- **After effect batches.** `src/farmbench/engine/effects.ts#applyEffects` runs the hub after applying its effects (line 115), and `applyEffect` for a `post` mirrors cash first (lines 126–141).
- **After other public state writers.** `src/farmbench/engine/scheduler/index.ts` line 1578, `src/farmbench/tools/registry/machinery-repair.ts` line 463, `src/farmbench/engine/scenario.ts` line 831 and `facade.applyFieldZones` line 382 call the hub explicitly.
- The check is not advisory: a `TypeError` from the hub becomes a rejected tool call in the dispatcher and a failed tick in the engine. It cannot be waived by a tool argument.

## What is broken or missing

- `postLedgerEntry` itself does not know about `finance.cashCents`; the equality is enforced only at the boundaries above. Between a posting and the caller's cash mirror the pair can be transiently unequal, and any future caller outside those boundaries (a script, a dashboard route, a new tick system) would not be checked.
- The summary tier runs the equality but not the rest of the journal projection (see stage 6), and the full hub is skipped on day-phase ticks unless `validateAlways` is set; the cash equality is the one ledger check deliberately kept in the cheap tier.

## Evidence

- source-verified: `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/facade.ts#endPhase`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertSummaryInvariants`; `src/farmbench/engine/effects.ts#applyEffects`.
- committed-artifact: `tests/unit/engine/every-tick-validation.test.ts` asserts that cash drift is rejected in morning/afternoon/evening ticks, with `validate: false`, and through `endPhase`.
