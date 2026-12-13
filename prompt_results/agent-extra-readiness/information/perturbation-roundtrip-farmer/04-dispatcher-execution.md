# Stage 4 — Dispatcher execution

Does the canonical call reach `invokeTool` and mutate real farm state?

**Yes in the provider loop.** `providers/session.ts#runProviderDay` maps every raw model call
through `translatePerturbedCall` and computes argument hashes from the canonical form
(`providers/session.ts:959-966`), then invokes the batch through the dispatcher
(`invokeBatch`). The dispatcher's `invokeToolCore` resolves the canonical name with
`findTool` and applies the normal guards (`runner/dispatcher.ts:1026-...`), so a renamed call
is executed exactly like a baseline call.

The play surface does the same for human-entered calls before `invokeBatch`
(`runner/play.ts:220-230`).

## Scripted paths

- `runDispatcherNoopYears` accepts a `perturbation` option (`runner/dispatcher-scripted.ts:17-22`)
  but only records it as provenance (`dispatcher-scripted.ts:64-89`); it creates the
  session without it (`dispatcher-scripted.ts:91-96`) and invokes only
  `end_phase`/`end_day`. No call is ever translated.
- `runScriptedFarmYears` is not given the perturbation at all in the `run` CLI
  (`cli/commands/run.ts:292-307`): only observability and a state transform are forwarded.

So there is no deterministic, provider-free path that exercises translation through the
dispatcher. The only live end-to-end path is a model-backed provider day.

## Assessment

The wiring is correct where it exists; the gap is that no scripted probe can observe it.
A regression in `translatePerturbedCall` would be caught only by the pure unit test
(`tests/unit/runner/agent-surface.test.ts:216-245`), not by a dispatcher run.

**Runtime not re-probed.**
