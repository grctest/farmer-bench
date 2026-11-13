# Todo — sequenced work packages (all approved, in scope)

Source findings: `code_audit/benchmark_improvements.md`, `code_audit/best_practices.md`,
`code_audit/code_smells.md`, `code_audit/performance.md`. Security (`deferred/security.md`)
is parked and out of scope.

## Project policies (apply to every task)

1. **Bun is the runtime, full stop.** No Node-portability work. `Bun.file`, `Bun.Glob`,
   `tsconfig.types: ["bun"]` are intentional.
2. **No comments are deleted.** Tautological comments are enriched in place
   (purpose / ownership / sync-contract). See `09-docs-enrichment.md`.
3. **Realism and accuracy over speed.** Slower-but-correct wins. Performance work
   in `10-*.md` is fidelity-preserving only: prove bit-identical (or explicitly
   bounded) results before accepting any speedup. Never skip systems, coarsen
   timesteps, or approximate economics to save cycles.
4. **Crypto unification:** all hashing converges on `@noble/hashes`
   (`sha256` + existing `blake2b`); `Bun.CryptoHasher` is phased out. See `08-*.md`.

## Execution order (run one after the other)

| # | File | What | Why this order |
|---|---|---|---|
| 1 | `01-scoring-settlement-fidelity.md` | Terminal settlement math, haircut table, dual-basis scoring | P0 validity — every leaderboard figure depends on this |
| 2 | `02-single-tick-single-invoke-core.md` | One tick builder, one invoke core, finance split | Eliminates "two physics" class of bugs; unlocks 3–4 |
| 3 | `03-transactional-store-evidence-replay.md` | Txn store, persisted transcript, batch atomicity, replay diffs | Makes failures reproducible; required before gate work |
| 4 | `04-leaderboard-gates-season-fairness.md` | Leaderboard math, exploit/dominance/calibration gates, season knob threading | Builds on trustworthy scores + reproducible runs |
| 5 | `05-cli-decomposition.md` | Split `cli.ts`, shared arg parser, `withSingleRun` | Reduces blast radius before registry/state surgery |
| 6 | `06-tool-registry-consolidation.md` | One `tools/<domain>/` layout, key normalization, placeholder dedup | Depends on 05 CLI boundaries; unblocks tool validation work |
| 7 | `07-state-model-immutability-facade.md` | `FarmState` split, deep-immutability gate, facade curation, REALISM module | Structural; do after callers are organized (05–06) |
| 8 | `08-validation-errors-types-crypto.md` | Typed errors, cast removal, single validator, crypto unification, SDK seams | Cross-cutting hygiene; lands cleanly once structure is stable |
| 9 | `09-docs-enrichment.md` | Enrich-in-place JSDoc (no deletions), module headers | Do late so docs describe the refactored structure |
| 10 | `10-performance-fidelity-preserving.md` | Hot-path optimization with equivalence proofs | Do last: optimize the correct system, never the buggy one |

## Coverage matrix (every approved finding → owning task)

- SMELL-1, SMELL-7, SMELL-8 → 05 · SMELL-6, SMELL-9, SMELL-11 → 06
- SMELL-2, SMELL-5 → 01 · SMELL-4 → 02 · SMELL-3, SMELL-10 → 07 · SMELL-12 → 10
- BENCH-1, BENCH-4, BENCH-5 → 01 · BENCH-2, BENCH-3 → 02
- BENCH-6, BENCH-7 → 03 · BENCH-8, BENCH-9, BENCH-10 → 04
- PRAC-1, PRAC-2, PRAC-5, PRAC-6, PRAC-7, PRAC-8, PRAC-9 → 08
- PRAC-3, PRAC-4 → 07 · PRAC-10 → 09
- PERF-1..PERF-9 → 10 (PERF-3/PERF-5 coordinate with 03; fidelity proof required)

## Per-task contract

Each file contains: Goal, Background (as-is with file:line), End state, Step plan,
Acceptance criteria, Verification (`bun run check`, `bun test`, targeted suites),
Fidelity guardrails, and Risks. A task is done only when its acceptance criteria
and `bun run check` pass. Do not start N+1 until N is green.
