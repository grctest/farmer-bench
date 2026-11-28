# Night mutation gate — audit

Lens: Night blocks mutations while reads, dry runs and phase advance survive; aliases and batches cannot slip past the gate.

**Verdict: PARTIAL — the dispatcher gate is live and fixed-seed probes confirm reads/phase-advance survive and mutations are refused with `PHASE_NOT_ALLOWED`; but dry-run previews of mutation tools are blocked at Night, contradicting the docs.** Two stale premises and one scope note resolved this run.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified + runtime-probed) |
| 2. Read survival | [02-read-survival.md](02-read-survival.md) | PASS (runtime-probed) |
| 3. Dry-run survival | [03-dry-run-survival.md](03-dry-run-survival.md) | FAIL (source-verified + runtime-probed) |
| 4. Phase advance | [04-phase-advance.md](04-phase-advance.md) | PASS (runtime-probed) |
| 5. Mutation block | [05-mutation-block.md](05-mutation-block.md) | PASS (runtime-probed) |
| 6. Alias probe | [06-alias-probe.md](06-alias-probe.md) | PASS (source-verified; stale premise resolved) |
| 7. Batch probe | [07-batch-probe.md](07-batch-probe.md) | PASS (source-verified; stale premise resolved) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | PARTIAL (runtime-probed) |

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact symbol fixes.

## Now-fixed / stale claims resolved this run

- **NG-02 resolved:** aliases cannot bypass the gate — `findTool(name)` is the only dispatcher lookup; `src/farmbench/runner/perturbation.ts#canonicalToolName` strips `_v2` before dispatch.
- **NG-03 resolved:** batches re-enter the gate per call — `invokeBatch` calls `invokeToolInternal` for every atomic call (`dispatcher.ts:1666-1670`), which re-enters `invokeToolCore`.
- **NG-04 resolved:** bun is available at `/workspace/.bun/bin/bun` (v1.4.5); a fixed-seed Night session captured the gate codes.

## Design docs read

`README.md`; `lat.md/simulation.md#Phase clock`; `lat.md/tool-domains.md#Dry run`; `lat.md/tools.md#Dispatcher sessions` / `#Observations`; `lat.md/runner-internals.md#Guards, limits, and validation` / `#Session snapshots and perturbation` / `#Observation and result caching`; `lat.md/finance.md#Night settlement`; `lat.md/providers.md#Session loop` / `#Fidelity and perturbation`; `lat.md/core-primitives.md#Calendar`; `lat.md/architecture.md#Rulesets and comparability`; `lat.md/scheduler.md`; `lat.md/spatial-internals.md#Cell addressing and hashing`; plus remaining non-test `lat.md/*.md` docs.

## Evidence convention

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5, `seed=1`, session clock forced to `phase:'night'`, `createRun → createSession → invokeTool`. No live model provider invoked.
- **committed-artifact** — Night call-code table in stage 8.
