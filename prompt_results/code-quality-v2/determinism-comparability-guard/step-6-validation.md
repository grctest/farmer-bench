# Step 6 — Validation

Replay and RNG isolation are green; the two whole-run comparability gates are red.

## Commands and results

| Command | Result | Evidence |
|---|---|---|
| fixed-seed replay probe (seed `1`, 12 phases, twice) | PASS — 13 rows, 0 mismatches | runtime-probed |
| `bun test tests/unit/rng-isolation.test.ts` | 4 pass, 0 fail | runtime-probed |
| `bun test tests/unit/parallel-determinism.test.ts` | 2 pass, 0 fail | runtime-probed |
| `bun test tests/unit/parallel-rollup-cache.test.ts` | 6 pass, 0 fail | runtime-probed |
| `bun run golden` | FAIL — catalog hash expected `e0adb84b…`, received `408500d4…` | runtime-probed |
| `bun run reference:check` | FAIL — seed 2 hash/NAV/profit + doc figure drift | runtime-probed |
| `bun run check` | FAIL at `file-size` | runtime-probed |

## Proposed validation order

1. Replace the `localeCompare` tie-break (D1) and add a code-unit tie assertion.
2. Decide and apply the CLI default-seed change (D2) with operator sign-off.
3. Review the catalog-hash change behind the golden drift (D4) and regenerate fixtures with the golden-update trailer and comparability note if the physics change is intended.
4. Review the seed-2 reference drift (D3) before regenerating the baseline.
5. Re-run repeated fixed-seed runs, `bun run reference:check`, golden, determinism tests, and `bun run check`.

Do not update `tests/golden/**` or the reference-year baseline without the project's golden-update trailer and comparability note.
