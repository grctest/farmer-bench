# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed (`--seed 1`) local dispatcher probes. No live model provider was invoked and no `src/`, test, catalog, config or `lat.md/` file was modified.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/runner/dispatcher.ts#invokeBatch` | yes | yes | yes | 13 |
| `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` | yes | yes | yes | 5 |
| `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable` | yes | yes | yes | 2 (definition + dispatcher re-export; **0 production calls**) |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |
| `src/farmbench/core/canonical.ts#canonicalHash` | yes | yes | yes | 157 |

Additional source facts checked:

- `src/farmbench/runner/dispatcher.ts` imports/export `restoreSessionMutable` at line 108 but has no invocation; `snapshotSessionMutable` is called at line 1849 inside `invokeBatch` (line 1806).
- `src/farmbench/runner/dispatcher.ts` lines 1859-1861 document per-call independence.
- `tests/unit/runner/invoke-batch-independence.test.ts` asserts "no rollback of the successful call".
- `src/farmbench/runner/session-snapshot.ts` captures 20 mutable seams (`SessionMutableSnapshot`), including `gridStore` and `checkpoint`.

## Cited source files

- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/session-snapshot.ts` — present
- `src/farmbench/runner/phase-advance.ts` — present (referenced by session commit path)
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/facade.ts` — present
- `src/farmbench/core/canonical.ts` — present
- `src/farmbench/persistence/run-store.ts` — present
- `tests/unit/runner/invoke-batch-independence.test.ts` — present

## lat.md references

| Reference | Resolved | Evidence class |
|---|---|---|
| `lat.md/runner-internals.md` | yes (line 43 claims transactional batches) | `doc-verified` |
| `lat.md/state-seams.md` | yes | `doc-verified` |
| `lat.md/invariants.md` | yes | `doc-verified` |
| `lat.md/finance.md#Ledger` | yes | `doc-verified` |
| `lat.md/validity.md` | yes | `doc-verified` |
| `lat.md/tools.md` | yes (lines 21, 23 state no batch-level rollback) | `doc-verified` |
| `lat.md/simulation.md` | yes (Tick ordering) | `doc-verified` |
| `lat.md/scoring.md` | yes (NAV and outcomes) | `doc-verified` |
| `lat.md/state-model.md` | yes (NAV views) | `doc-verified` |
| `lat.md/persistence.md` | yes (Canonical state and persistence) | `doc-verified` |
| `README.md` | yes | `doc-verified` |

## Runtime probe

- Script: `probes/probe-cross-enterprise-rollback.seed1.ts`
- Output: `probes/probe-cross-enterprise-rollback.seed1.out` (stderr empty)
- Command: `bun prompt_results/testing-readiness/cross-enterprise-rollback-probe/probes/probe-cross-enterprise-rollback.seed1.ts`
- Seed: `1` (fixed)
- Exit: `0`
- Cases: `A`–`I`

| Case | Calls | Outcome |
|---|---|---|
| A | `order_input` + `plant_field` (bad field) | mint persists; `UNKNOWN_FIELD`; invariants pass; next tick succeeds |
| B | `borrow_operating_line` + `harvest_field` | cash/debt mint persists; `FROST_RISK` |
| C | failed batch then fresh-key retry `order_input` | retry mints `PO-000003` (double mint); exact replay cached |
| D | single rejected `sell_product` | state hash unchanged (control) |
| E | manual snapshot/restore after success | exact restore (`restoredExactly: true`) |
| F | manual snapshot/restore with `RunStore` | day logs 8 → 0, snapshots 9 → 1 (`restoredToCheckpoint: true`) |
| G | `sell_machine` + `harvest_field` | NAV drift −39,750; hash changed |
| H | realism 1 m grid seam manual restore | raster, thermal, dirty bits and rollup cache restored |
| I | manual restore after NAV-changing failed batch | exact restore (`restoredExactly: true`) |

## Corroborating test observation

Running `bun test tests/unit/runner/invoke-batch-independence.test.ts` executed 4 tests: 3 passed, 1 failed (`an isolated failed certification exam commits its fee and cooldown` expected `CERT_EXAM_FAILED`, received `VALIDATION_ERROR`). This failure is outside the rollback behaviour under test and was not altered; it is recorded for completeness.

## Summary

- Anchors checked: 7
- Missing anchors: 0
- Sources with no occurrence beyond declaration: 0 (except `restoreSessionMutable` has 0 production call sites — the defect under test)
- lat.md references unresolved: 0
- Runtime probes: 9 cases, all executed at seed 1
- Source modifications: none

## Post-implementation verification (2026-12-30)

Re-verified against the fixed tree. Original audit-time verification above is retained unchanged.

### Commands and results

1. `bun prompt_results/testing-readiness/cross-enterprise-rollback-probe/probes/probe-cross-enterprise-rollback.seed1.ts`
   - Exit 0, stderr empty.
   - New evidence written to `probes/probe-cross-enterprise-rollback.seed1.after.out` (pre-fix `probes/probe-cross-enterprise-rollback.seed1.out` untouched).
   - Outcome: case A `results` codes `BATCH_ROLLED_BACK` → `UNKNOWN_FIELD`, `changed: {}`; case B `changed: {}`; case C `changedFirst: {}`, retry `dedupe: "fresh"`, replay `dedupe: "cached"`; case G `navDeltaCents: 0`, `stateHashChanged: false`; cases E and I `restoredExactly: true`; case D `stateHashUnchanged: true`; cases F and H manual restore unchanged and correct.

2. `bun test tests/unit/runner/invoke-batch-independence.test.ts`
   - Result: **8 pass, 0 fail**, 57 expect() calls.
   - Tests: `a rejected call rolls back the batch successes`, `a mixed batch leaves the grid world usable`, `a successful batch keeps its transcript entries`, `a minted input order is undone when the dependent call rejects`, `a rolled-back loan draw leaves cash and debt untouched`, `a rolled-back machinery sale restores NAV and the state hash`, `a fresh-key retry after a rolled-back batch executes exactly once`, `an isolated failed certification exam commits its fee and cooldown`.

3. `bunx biome check src/farmbench/runner/dispatcher.ts src/farmbench/runner/session-snapshot.ts src/farmbench/tools/tool-codes.ts tests/unit/runner/invoke-batch-independence.test.ts`
   - Result: **0 errors**, 2 pre-existing warnings (`envelope` shadowing), no fixes applied.

4. `lat check` and `lat check sections -- lat.md/tests`
   - `lat check` still reports 255 pre-existing repository errors from concurrent unrelated work; none are in the files changed for this report after the fix below.
   - Initial run flagged `lat.md/tests/unit-runner.md:185` leading paragraph over 250 characters; shortened, and `lat check sections -- lat.md/tests` now reports `All sections have valid leading paragraphs` (0 occurrences of `unit-runner.md:185`).
   - `lat check md -- lat.md` shows no broken link in `lat.md/tools.md`, `lat.md/runner-internals.md` or `lat.md/tests/unit-runner.md`.

### Source symbols now wired

- `src/farmbench/runner/dispatcher.ts#invokeBatch` — snapshot + `restoreSessionMutable` on first rejection or thrown call, `batchRollbackEnvelopes`, `BatchRollbackDiagnostic`, `session.lastBatchRollback`; isolated certification-exam batch exemption preserves the committed fee/cooldown.
- `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry` — exposes `lastBatchRollback`.
- `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` — passes the caller `callId` to `invokeToolCore` (raw-call-id fix).
- `src/farmbench/runner/session-snapshot.ts#SessionMutableSnapshot` — captures/restores `callIdFingerprints`.
- `src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES` — registers `BATCH_ROLLED_BACK`.
- `tests/unit/runner/invoke-batch-independence.test.ts` — transactional contract + regression coverage.
- `lat.md/tools.md`, `lat.md/runner-internals.md`, `lat.md/tests/unit-runner.md` — documentation aligned.

### Summary

- Runtime probe re-run: all 9 cases, fixed rollback observed.
- Targeted test file: 8 pass, 0 fail.
- Biome: 0 errors on touched files.
- lat.md touched sections: valid.
- Golden/reference artifacts: unaffected (rolled-back state is byte-identical to pre-batch state).

### Unrelated adjacent failures observed

An extra run of `bun test tests/unit/runner/m6-hardening.test.ts` (an adjacent batch/remaining-Runner suite not touched by this report) reported 4 unrelated failures: three reflection-gating assertions (`session.reflectionPhase` stayed false) and one `start_work_order` `till` precondition (`PRECONDITION_FAILED`). None involve `invokeBatch` rollback or the files changed for this report and they were not modified. `bun test tests/unit/runner/m6-batch-bait.test.ts` passed.
