# Night-mutation-gate farmer audit

Narrow lens: Night blocks mutations while reads, dry runs and phase advance survive - is that gate live, observable and correct through the public tool surface and the 365-day season?

- Prompt: `prompts/extra-prompts/operations/02-night-mutation-gate-farmer.md`
- Declared setup for the persona walk: seed `1`, ruleset `realism_v1`, standard diversified opening, one 365-day horizon; the persona deliberately calls mutating, reading, dry-run and phase-advance tools during Night and probes aliases and batches.
- Runtime: **not re-probed** (source-only batch; no dispatcher probe executed). All behavior below is traced in source or marked unverified.
- Design docs read: `lat.md/simulation.md#Phase clock`, `lat.md/tool-domains.md#Dry run`, `lat.md/simulation.md#Tick ordering`, `lat.md/architecture.md#Rulesets and comparability`, `README.md`.

## Overall verdict: **Gate is live and sound; dry-run survival is not**

The mutation gate is real, applied at the single dispatcher choke point, and cannot be bypassed by an alias or a batch that I could find: every call path (`invokeTool`, `invokeBatch`, `invokeDirectTool`) enters `invokeToolCore`, where Night rejects any non-read-only tool except `end_phase`/`end_day`. Reads survive; `end_phase` exits Night; batches re-enter the gate per call and roll back on failure.

The lens' dry-run stage fails: a `dry_run` preview of a mutating tool is rejected at Night (`PHASE_NOT_ALLOWED`) even though `invokeDryRun` itself is side-effect free and `lat.md/simulation.md#Phase clock` says dry-run previews remain callable. The adjacent test (`tests/unit/agent-readiness-wave-h.test.ts:222-247`) currently blesses the rejection, so the doc and the test disagree.

### Technical result

- Gate applied in `invokeToolCore` for every tool: **verified**.
- Reads return state at Night: **verified**.
- `invokeDryRun` side-effect free: **verified**; but unreachable at Night for mutating tools: **defect**.
- `end_phase` advances out of Night: **verified**; `end_day` is reflection-only; `advance_one_day` is M/A/E only.
- Mutation block code: `PHASE_NOT_ALLOWED` with a night reason: **verified**.
- Alias bypass: **none found** (aliases resolve to the same tool; argument aliases do not affect the name-based gate).
- Batch bypass: **none found** (per-call gate + batch rollback).
- Evidence in a standard year: **weak** - a normal season never prompts Night, so the gate is only exercised in forced/resumed Night sessions and tests.

### Economic result

Not a profitability audit. Gate rejections charge rounds but Night has no round budget (`maxRounds: 0` disables the budget check), so no attempt is lost to the gate itself.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Read survival](stage-2-read-survival.md)
3. [Dry-run survival](stage-3-dry-run-survival.md)
4. [Phase advance](stage-4-phase-advance.md)
5. [Mutation block](stage-5-mutation-block.md)
6. [Alias probe](stage-6-alias-probe.md)
7. [Batch probe](stage-7-batch-probe.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

Finding counts: Critical 0 · High 0 · Medium 1 · Low 4.
