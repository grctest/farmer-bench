# Fail-fast invariant hub farmer

Audit of FarmBench under one lens: every mutation boundary funnels through the
fail-fast invariant hub (`assertStateInvariants`). Evidence setup: seed 42,
current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime status: **not re-probed** (no dispatcher probe was authorized for this
run); all findings are source-verified unless labelled otherwise.

## Overall verdict

**Partially functional -> Partially functional** (unchanged; enhancement pass confirmed all three Low findings). The hub is genuinely live and enforced at the
agent-visible mutation boundaries (tool dispatch, Night close, persisted read,
restore, effects, scheduler), and it delegates to the full per-domain validator
set. It is not literally run on every phase tick in the run loop (Night-only by
default), the cheap summary tier is dormant unless an env flag is set, and the
typed canonical-envelope helpers have no production caller. None of these is
cosmetic corruption: the dispatcher re-checks every agent tool result.

Technical result: hub wiring is complete for agent operations; three Low gaps
are cadence/dormancy/unwired-helper issues, not missing domain validators.
Economic result: not assessed at runtime (no probe); no source evidence that the
hub blocks a profitable year.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

See `findings-and-fixes.md`.

## Enhancement pass

- F-FF-01 confirmed: summary tier gated by `FARMBENCH_VALIDATE_SUMMARY` at `src/farmbench/engine/tick.ts:109-115`; the flag is a module-level const (`:17-18`).
- F-FF-02 confirmed: `toCanonical`/`parseCanonicalEnvelope` and the `model-canonical.ts` wrappers have no production caller; the persisted read uses `canonicalStringify` (`src/farmbench/persistence/snapshot-storage.ts:332-349`).
- F-FF-03 confirmed: Night-only hub in the run loop (`src/farmbench/engine/facade.ts:333-339`).
- Counts: **3 confirmed / 0 corrected / 0 invalidated / 0 new**. Runtime not re-probed.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Tool commit boundary](stage-2-tool-commit-boundary.md)
3. [Night tick boundary](stage-3-night-tick-boundary.md)
4. [Canonical envelope construction](stage-4-canonical-envelope.md)
5. [Persisted read boundary](stage-5-persisted-read.md)
6. [Delegated validators](stage-6-delegated-validators.md)
7. [Fail-fast enforcement](stage-7-fail-fast-enforcement.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

## Primary sources

- `lat.md/invariants.md#Invariant hub`, `lat.md/state-model.md#Canonical envelopes`,
  `lat.md/error-model.md`, `lat.md/engine-support.md`.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants`
- `src/farmbench/engine/state/canonical.ts#toCanonical` / `#parseCanonicalEnvelope`
- `src/farmbench/runner/dispatcher.ts:1518-1535`
- `src/farmbench/engine/facade.ts:333-351`
- `src/farmbench/engine/tick.ts:87-120`
- `src/farmbench/persistence/snapshot-storage.ts:328-350`
- `src/farmbench/engine/observe.ts#buildObservation`

## What was not done

No `bun test`, no check chain, no model provider, no lat CLI, no dispatcher
probe. Runtime claims are explicitly marked "not re-probed".
