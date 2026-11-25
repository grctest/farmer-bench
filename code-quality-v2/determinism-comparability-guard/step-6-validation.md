# Step 6 — Validation

Review of the validation gates that should enforce the determinism contract.

## Command-based validation intentionally skipped

Per operator instruction (resource rule), **no commands were executed**: no `bun`/`bun test`, no repeated-seed CLI runs, no benchmarks, no golden tests, no `bun run check`, and no `lat check`. Therefore this report contains no empirical run diffs, hashes, or pass/fail output. This is a deliberate scope decision, not an oversight. The dated-occurrence table in [step-3](step-3-dated-occurrences.md) is a static, source-derived explanation instead.

## Gates identified by reading source (not executed)

| Gate | What it pins | Source |
|---|---|---|
| Golden no-op replay | All 1,460 phase hashes + initial/final hash for `createRun({seed})` | `tests/golden/noop-run.test.ts:38-71` |
| RNG isolation | Reserved-stream registration, cross-stream non-interference, entity-addressed stability | `tests/unit/rng-isolation.test.ts:12-81` |
| Tick completeness | `assertSameSystemSet` rejects subsets/extras; order/duplicate guards | `tests/unit/engine/tick-completeness.test.ts:59-88`, `src/farmbench/engine/tick.ts:113-149` |
| Parallel determinism | 0/1/2/4/8-worker Night close parity, LOD, delta round-trip | `tests/unit/parallel-determinism.test.ts:50-97` |
| Canonical standard parity | Explicit standard + cellM 10 equals default opening hash | `tests/unit/p0-canonical-persistence.test.ts:73-81` |
| Reference-year check | Committed NAVs/profit/lot counts/hashes for fixed seeds, with profitability floor | `scripts/check-reference-year.ts:13-60`, `src/farmbench/validity/calibration.ts` (via `docs/reference/scripted-year-baseline.json`) |
| Architecture / cycles / orphans | Layer direction, no runtime import cycles, no unwired modules, no stray backup artifacts (with one allowlisted stale copy) | `scripts/check-architecture.ts:114-125`, `scripts/check-import-cycles.ts`, `scripts/check-orphan-modules.ts` |

## Coverage gaps found by reading tests

- No test asserts two full fixed-seed runs produce identical **dated occurrence tables** (weather/buyers/events per day). Whole-run golden hashes (`tests/golden/noop-run.test.ts:39-63`) imply state identity but do not label or compare dated occurrences directly (L-6).
- Parallel parity is asserted only through a 6-decimal checksum (`src/farmbench/engine/spatial/parallel/kernels.ts:94-97`; `tests/unit/parallel-determinism.test.ts:52-65`) and only with array-order-aligned field ids, so ULP-level drift and key-prefix collisions are invisible (M-2, L-1).
- `tests/unit/rng-isolation.test.ts:7-9` still describes several reserved streams as "unwired"; several are now wired. This is stale test commentary, not a determinism failure.
- No test covers `createRun({seed, difficulty:'standard'})` parity (L-2), the work-window tool's seed threading (M-1), or a no-`--seed` repeated CLI run (H-1).

## Out-of-scope blockers

- The earlier audit reported an unrelated aggregate-check failure at `tests/unit/agent-readiness-v2-crossfile.test.ts` (apiary opportunity label). It was **not re-verified** here because command execution is prohibited, and its subject belongs to a different quality focus. It is not proposed as a fix in this report.
- `lat check` status was not verified for the same reason. No `lat.md/` files were modified: this audit changed no implemented functionality, architecture, tests or behavior, so the post-task `lat.md/` update requirement does not apply.
- All fixes in `findings-and-fixes.md` are text-only proposals. Implementation, golden regeneration (with `Golden-Update: true` and a `Comparability:` changelog note per `README.md:50`), and re-baselining are a separate, explicitly authorized follow-up.
