# Verification - guard-collision farmer

## Verified

- Read the prompt, `lat.md/runner-internals.md`, `lat.md/tools.md#Dispatcher
  sessions`, `lat.md/error-model.md`, `lat.md/design-decisions.md#Evidence over
  claims` and the root `README.md`.
- Read `runner/invoke-guards.ts`, `runner/limits.ts`, `runner/dispatcher.ts`
  (`invokeToolCore` and the guard block), `runner/scripted.ts`
  (`invokeDirectTool`), `runner/failure-classification.ts`,
  `tools/tool-codes.ts` (aliases, boundary codes, canonicalisation),
  `engine/facade.ts#endPhase`, `engine/tick.ts#runTick` and
  `engine/scoring.ts#bankruptcyReason`.
- Runtime matrix on cloned seed-1 sessions: each collision case invoked once
  through `invokeDirectTool` and once through `invokeTool`, comparing codes,
  canonical state hashes and round counters.
- Recoverability: a rejected call followed by a valid read.

## Not verified

- No full `bun test` suite, no golden tests, no check chain, no benchmark
  script, no live provider (forbidden by the brief and by the prompt's
  no-live-provider rule).
- Owner-injury capability and prerequisite-domain guards were read, not
  runtime-probed.
- `assertStateInvariants` was exercised only indirectly (state hashes were
  unchanged after rejects); no corrupt-state fixture was constructed.

## Commands used

```sh
cd /workspace/farmer-bench
bun /tmp/opencode/probe47b.ts   # direct vs dispatcher matrix
bun /tmp/opencode/probe47c.ts   # bankrupt morning: mutation / read / end_phase
```

No source, test, catalog, configuration or `lat.md` file was modified.
