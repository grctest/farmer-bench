# Stage 7 — Per-tick invariant: where the hub runs and what it catches

## Call sites

| Site | Symbol | Cadence |
|---|---|---|
| Run creation | `src/farmbench/engine/facade.ts#createRun` line 218 | once, full hub |
| Phase end (pre-tick) | `facade.ts#endPhase` lines 329–335 | only when `validateAlways` or `clock.phase === 'night'` |
| Tick (post-systems) | `src/farmbench/engine/tick.ts#runTick` lines 116–118 | only when `options.validate` is true; `endPhase` forwards the Night-only decision (facade line 340–342) |
| Every phase tick, cheap tier | `tick.ts` line 109 → `assertSummaryInvariants` | always |
| Every tool call | `src/farmbench/runner/dispatcher.ts#invokeToolCore` lines 1618–1639 | full hub after any state-changing (or state-returning) tool |
| Snapshot read | `persistence/snapshot-storage.ts` line 354, `persistence/run-store.ts` line 1054, `persistence/run-manifest.ts` line 114 | every persisted read |
| Effect application | `engine/effects.ts#applyEffects` line 115 | every effect batch |
| Scheduler pass | `engine/scheduler/index.ts` line 1578 | each scheduler run |
| Repair tool | `tools/registry/machinery-repair.ts` line 463 | after a repair mutation |
| verify-run | `cli/commands/verify-run.ts` line 28 | on operator verification |
| Opening build | `engine/scenario.ts#buildStartingState` line 831 | once |

The design is sound: the full hub runs after every tool mutation and on every Night tick, and the persisted-read path re-validates what a replay will trust. `lat.md/simulation.md#Tick ordering` and `lat.md/invariants.md` describe this accurately.

## What the always-on tier checks

`src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` (lines 243–273) checks only `schemaVersion`, ledger cash against `finance.cashCents`, that cash is a safe integer, and that `clock.yearIndex`, `clock.ticks`, `finance.debtCents` and `finance.operatingLineCents` are non-negative safe integers. It does **not** check id uniqueness. Between Night closes, with `FARMBENCH_VALIDATE` unset, id uniqueness on the *tick* path rests on the dispatcher's post-invoke check, not on `runTick`'s own gate.

## Does a duplicate-id violation surface or get swallowed?

Three cases:

1. **Tool handler mints a duplicate.** `invokeToolCore` calls `assertStateInvariants(nextState)` before committing. The failure is turned into a rejected envelope with `VALIDATION_ERROR`, `reason: 'INVARIANT_VIOLATION'` and the TypeError message (lines 1626–1639). The agent sees it in the tool result, and the state is not committed. **Surfaced.**
2. **Night system mints a duplicate.** `endPhase` runs `runTick` with `validate: true` at Night; `runTick`'s post-system `assertStateInvariants` throws (tick lines 116–118). That throw happens inside the dispatcher's `advanceInteractivePhase` (`runner/phase-advance.ts` lines 229–271), outside the `try/catch` that wraps only `tool.invoke` (dispatcher lines 1555–1574). It propagates out of `invokeBatch`; the provider session records it as `harness_error` (documented in `lat.md/providers.md#Session loop`). The run does not commit the bad state, but the attempt is classified as a harness failure rather than an agent-visible rejection. **Surfaced as a harness error.**
3. **A recycled id whose old referent is no longer in the checked lists.** Nothing fails. The hub sees only the current state, so `SCHED-3` re-minted after the old `SCHED-3` settled is a perfectly valid single row. **Swallowed by construction.**

The notice-stable-id check is a fourth case: it runs only under `FARMBENCH_VALIDATE_SUMMARY=1` and only for a synthetic key (`tick.ts` lines 18–19, 110–115), so it does not police the notices that exist.

## Prompt-probe substitute

The prompt asks for a fixed-seed season that snapshots id sets at each validated tick and calls `assertStateInvariants`. Per the runner brief, no simulation was run. The static equivalent is the call-site table above plus the allocator traces in stages 3–4: every validated tick path either reaches the full hub or the dispatcher post-check, and the duplicate classes that reach either are exactly the ones present in the current state.

## Per-tick verdict

The invariant gate is live, fail-fast and correctly wired. It cannot detect identity reuse across time because it has no history to compare against; that is a design limit, not a wiring bug.
