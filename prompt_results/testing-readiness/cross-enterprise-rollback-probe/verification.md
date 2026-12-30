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
