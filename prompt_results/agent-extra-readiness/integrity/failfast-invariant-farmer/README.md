# Fail-fast invariant farmer audit

Agentic-readiness audit of FarmBench through one lens: **every mutation boundary funnels through the fail-fast invariant hub**. Source-only audit of the current `realism_v1` tree; fixed setup seed 1, 365-day horizon. Runtime was **not re-probed** (no dispatcher probe, no test suite, no model provider) per the overnight re-run rules, so every finding cites a file/symbol pair with its live-caller chain rather than an observed run.

## Overall verdict

**Partially functional.** The hub is a real single entry point (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `invariants.ts:121-211`) and it is wired to the tick, the per-call dispatcher commit, the facade (create/restore/phase), effects, scheduler commits and snapshot reads. The gaps are not "no hub"; they are (a) several delegated validators that are weaker than the writer they guard, and (b) boundaries adjacent to the hub that skip it or misattribute its failures.

Counts: **Critical 0, High 1, Medium 4, Low 6** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Functional |
| 2. Tool commit boundary | [02-tool-commit-boundary.md](02-tool-commit-boundary.md) | Functional (`F-08`) |
| 3. Night tick boundary | [03-night-tick-boundary.md](03-night-tick-boundary.md) | Functional with residual risk (`F-06`) |
| 4. Canonical envelope construction | [04-canonical-envelope.md](04-canonical-envelope.md) | Documented opt-in, no production caller (`F-07`) |
| 5. Persisted read boundary | [05-persisted-read-boundary.md](05-persisted-read-boundary.md) | Functional |
| 6. Delegated validators | [06-delegated-validators.md](06-delegated-validators.md) | Partially functional (`F-01`, `F-02`, `F-03`, `F-04`, `F-05`, `F-11`) |
| 7. Fail-fast enforcement | [07-failfast-enforcement.md](07-failfast-enforcement.md) | Functional with attribution gap (`F-08`, `F-09`) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Source-verified; runtime not re-probed |

Method, evidence classes and environment limits: [verification.md](verification.md).

## Hub call graph (source-verified)

`assertStateInvariants` live callers in `src/`:

- `src/farmbench/engine/tick.ts:117` (`runTick`, after every tick unless `validate: false`)
- `src/farmbench/engine/facade.ts:218` (create run), `:278` (restore run), `:337` (endPhase, when `validate` is true)
- `src/farmbench/runner/dispatcher.ts:1540` (after every tool invocation that is not read-only or that changed state)
- `src/farmbench/engine/effects.ts:115` (`applyEffects`, after each effect batch)
- `src/farmbench/engine/scheduler/index.ts:1549` (work-order commit)
- `src/farmbench/engine/scenario.ts:826` (opening build)
- `src/farmbench/persistence/snapshot-storage.ts:344` (snapshot read)
- `src/farmbench/persistence/run-manifest.ts:84` (manifest verify)
- `src/farmbench/cli/commands/verify-run.ts:28` (CLI verify)
- `src/farmbench/tools/registry/machinery-repair.ts:461` (defence in depth inside one tool)

`assertSummaryInvariants` (the cheap tier) is called only from `tick.ts:110`, behind the `FARMBENCH_VALIDATE_SUMMARY === '1'` environment flag (`tick.ts:17-18`).
