# Findings and fixes: dispatcher / phase-budget stress

Ranked by severity. No runtime probe was authorized; all findings are
source-verified.

## DPF-01 (Low) — `lockedUntilPhase` is a constant, not the clearing phase

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts:1070` and `:1248`
  (`lockedUntilPhase: 'next phase'`); `#phaseLockRecovery` at `:150-158`.
- **Why:** the 3-strike rejection already computes the concrete
  `clearingPhase` and `expectedRecoveryTick`, but the field named
  `lockedUntilPhase` is a literal string. An agent reading only that field
  cannot tell *when* the lock clears, which contradicts the documented promise
  that the field reports the clearing phase (`lat.md/tools.md:31`).
- **Correction (rationale, severity unchanged at Low):** `lat.md/tools.md:31`
  actually promises only that the lock "clears at the next phase", which the
  literal `'next phase'` satisfies; `lat.md/runner-internals.md:29` says
  three-strike failures publish `clearingPhase` and `expectedRecoveryTick`,
  which the payload already does. The defect is redundancy/vagueness of the
  field, not a contract violation.
- **Re-verified:** both literals at `dispatcher.ts:1070,1248`;
  `phaseLockRecovery` at `:150-158`; no consumer in `src` or `tests` matches the
  literal `'next phase'`, so replacing it with `clearingPhase` is not a
  breaking change (source-verified).
- **Exact fix:** replace both literals with
  `lockedUntilPhase: phaseLockRecovery(session).clearingPhase` (or spread the
  recovery object and delete the literal).
- **Regression (positive):** assert
  `envelope.data.lockedUntilPhase === phaseLockRecovery(session).clearingPhase`
  for a lock raised at evening (expect `night` or the next `morning`).
- **Regression (negative):** a non-locked rejection has no
  `lockedUntilPhase` field.

## DPF-02 (Low) — Rolled-back successful calls are relabeled `VALIDATION_ERROR`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts:1784-1793`.
- **Why:** when a batch rolls back, calls that succeeded before the failing
  index are returned with `ok: false`, `status: 'rejected'` and
  `code: 'VALIDATION_ERROR'`, even though the original failure may have had a
  different code. The `failedIndex` and `reason: 'ROLLED_BACK'` are present, so
  it is recoverable, but the code no longer reflects the actual rejection.
- **Re-verified:** `dispatcher.ts:1784-1795`; only indices before `failedIndex`
  are relabeled, and the failing call keeps its own code (source-verified).
- **Collision:** the same rollback block is `F-12-02` in
  `prompt_results/testing-readiness/determinism-and-ruleset-equivalence-auditor/`.
  If F-12-02's per-call savepoint option is adopted, the set of calls this
  finding relabels shrinks; the two fixes must be coordinated.
- **Exact fix:** preserve the failing call's code for the rollback marker, or
  set `code: 'ROLLED_BACK'` and register it in `tool-codes.ts`, rather than
  reusing `VALIDATION_ERROR`.
- **Regression (positive):** a batch whose second call fails with
  `PHASE_NOT_ALLOWED` reports the rollback with that code (or `ROLLED_BACK`) and
  `failedIndex === 1`.
- **Regression (negative):** a fully successful batch returns each call's own
  original code.

## DPF-03 (Low) — No runtime dispatcher probe in this environment

- **Evidence class:** process gap.
- **File/symbol:** n/a.
- **Why:** the brief forbids running tests or a dispatcher probe, so budget
  saturation, telemetry contents and actual lock clearing were not observed.
- **Exact fix:** authorize a deterministic seeded dispatcher probe and capture
  transcripts per phase.
- **Regression (positive):** the probe fills a phase to its round limit and
  asserts the next call returns `ROUND_BUDGET_EXHAUSTED`.
- **Regression (negative):** a call under the limit still dispatches.

---

## New findings (enhancement pass)

## NEW-01 (Low) — Dry-run previews of mutating tools are rejected at Night

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`:1105`,
  `:1153-1173`); `src/farmbench/tools/registry-types.ts#isReadOnlyTool` (`:128-131`);
  `src/farmbench/tools/dry-run.ts#withDryRun` (`:60-77`).
- **Why:** the Night gate exempts only read-only tools and `end_phase`/`end_day`
  (`!rejectionRead`), where `rejectionRead = isReadOnlyTool(tool)`. `dry_run` is implemented
  inside the tool's `invoke` wrapper, so a preview of a mutating tool is still classified as
  mutating and returns `PHASE_NOT_ALLOWED` at Night. The stress prompt expects dry-run
  previews to stay callable at Night. Read-only `get_*` tools do stay callable.
- **Exact fix:**
  `const rejectionRead = isReadOnlyTool(tool) || (asRecord(args)['dry_run'] === true && toolAcceptsDryRun(name));`
  and use the same predicate for round charging.
- **Regression (positive):** `sell_spot` with `dry_run: true` at Night returns a preview
  envelope, not `PHASE_NOT_ALLOWED`.
- **Regression (negative):** `sell_spot` without `dry_run` at Night still returns
  `PHASE_NOT_ALLOWED`, and the dry-run still leaves state unchanged.

## Enhancement pass summary

| Finding | Disposition | Evidence |
| --- | --- | --- |
| DPF-01 | Corrected (rationale; Low kept) | `dispatcher.ts:1070,1248,150-158`; `lat.md/tools.md:31` |
| DPF-02 | Confirmed | `dispatcher.ts:1784-1795` |
| DPF-03 | Confirmed (process gap) | no runtime probe authorized |
| NEW-01 | New (Low) | `dispatcher.ts:1105,1153-1173`; `registry-types.ts:128-131`; `dry-run.ts:60-77` |

Counts: confirmed 2, corrected 1, invalidated 0, new 1. Evidence class: source-verified;
runtime not re-probed.
