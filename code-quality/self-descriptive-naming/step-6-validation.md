# Step 6 — Validation

Spec §3.6 requires `bun run types`, `bun run lint`, `bun run check`, and `lat check`, plus confirmation that golden hashes and the reference year are unchanged. **Nothing was modified**, so these runs are a baseline snapshot of current behavior; every result below was produced before any deliverable was written. Bun used was `node_modules/.bin/bun` v1.3.14 (`bun` is not on the default PATH).

| Command | Result | Key output |
|---|---|---|
| `bun run types` | **PASS** (exit 0) | `$ tsc --noEmit` |
| `bun run lint` | **PASS** (exit 0) | `Checked 1183 files in 2s. No fixes applied. Found 295 warnings. Found 1 info.` |
| `bun run arch` | **PASS** (exit 0) | `Architecture boundaries passed (281 engine file(s)).` |
| `bun run catalog` | **PASS** (exit 0) | `"catalogHash": "55ee897086ac89d82a21a4652512bde4261fa894290bc1b0a11394955faaceca"` |
| `bun run reference:check` | **PASS** (exit 0) | `Reference year verified (3 seeds, 1 fields, 12 scenarios).` |
| `bun run api:check` | **PASS** (exit 0) | `public API manifest matches 1000 exports` |
| `bun test tests/golden` | **PASS** (exit 0) | `5 pass / 0 fail / 9 expect() calls`, `Ran 5 tests across 2 files. [4.15s]` |
| `bun run file-size`, `function-size`, `orphans`, `unused-exports`, `floating-promises`, `cycles` | **PASS** (exit 0 each) | structural gates, run with an env-only git `safe.directory` override (see below) |
| `bun run realities:check`, `checklist:check`, `security`, `methodology:check`, `release-check` | **PASS** (exit 0 each) | validity/release gates |
| `bun run check` | **BLOCKED — environment** | First stops in `scripts/check-file-length.ts:21` at `execFileSync('git', ['ls-files', ...])` with `fatal: detected dubious ownership in repository at '/workspace/farmer-bench'`. With `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0=/workspace/farmer-bench` (environment variables only — no git config file changed) it clears every structural gate but the full command exceeded the 600 s probe window |
| `bun test` (full suite) | **BLOCKED — environment** | `SQLiteError: database or disk is full` / `SQLITE_FULL` in `tests/unit/cli/with-single-run.test.ts:37,68` → `openRunStore` → `PRAGMA journal_mode = WAL`; run timed out (exit 124). `df -h`: `/tmp` tmpfs `200M 200M 0 100%` |
| `lat check` | **FAIL — tooling unavailable** | Tool returns only `Check failed`; `lat locate` returns `No sections matching query`; no `lat` CLI binary on PATH or in `node_modules/.bin`; `bunx lat.md check` cannot fetch (`ENOSPC`) because `/tmp` is full |

## Golden and reference-year evidence (unchanged)

```text
a5bd2ec6acc6ca0af2683aef7be90f475eb1a364ce846b3fe0ed4986716aee18  docs/reference/scripted-year-baseline.json
16cf25e2d5be0847959eda5a5a29ee69733626d5bf3f1745b43b99e4c83f3c24  tests/golden/noop-run-hashes-001.json
5f318f5cfa8538088a0ef12716ad2a36542f8992af0292c803f80e2372d9ad1b  tests/golden/noop-run-hashes-002.json
88792c86d6002c4eed2ce0ec8b90ad68381b2e5481d96050310c31d40537d442  tests/golden/noop-run-hashes-003.json
4092cbe0771cf6af51ce75195b164f5a336b012f90e8a71f68825a68a17ee33b  tests/golden/noop-run-hashes-004.json
1144b4b83f81e06ff02000d76eaf88d0645aed40045a1bd9b5b392f7e171e45c  tests/golden/noop-run.json
```

`docs/reference/scripted-year-baseline.json` records 365-day scripted-year runs on seeds `1`, `2`, `3` with `profitCents` `706453`, `1650877`, `2032827` (all `profitable: true`), one harvested crop lot each, and final hashes `ce216cfd…`, `0b7a0c35…`, `ef2783a4…`. `bun run reference:check` independently recomputed them successfully. These values are the "unchanged" benchmark for any later rename implementation.

## Notes on transient results

- The **first** `bun run lint` in this session reported 42 errors / 295 warnings, all `format` diagnostics showing CRLF characters (`␍`) in core files, while a later byte check showed those files contain LF only. Concurrent activity in the workspace was normalizing line endings; repeated runs (twice) returned PASS with 0 errors. The authoritative result is the repeated PASS.
- One `bun run api:check` invocation exited 1 with an empty output file under parallel load; an immediate re-run returned the PASS output above. No repo file was changed between them.
- `git status --short` (with the env-only override) showed numerous pre-existing modifications from parallel agents (probe scripts, `lat.md/.cache/**`, other `code-quality/<focus>/` folders, prompt specs). None of those files were read-modified or written by this audit; deliverables were written only to `code-quality/self-descriptive-naming/`.

## Required re-validation after implementation

When the proposed renames are eventually applied, re-run: `bun run types`, `bun run lint`, `bun run check` (with a healthy git ownership setup), `lat check`, `bun run api:check`, `bun run reference:check`, `bun test tests/golden`, and fixed-seed CLI probes (`--seed 1`). All hashes above must remain identical; any drift means a behavior change slipped into a rename.
