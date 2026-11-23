# Step 6 — Validation

All commands below were run **read-only** against the unmodified tree. Bun is not on `PATH` in this environment; `/workspace/.tools/bun` is Bun 1.3.14, matching `package.json` (`packageManager: bun@1.3.14`, `engines.bun 1.3.14`). Long outputs were piped through `tail` because `/tmp` is a full 200 MB tmpfs.

## Function size (primary gate)

```
$ /workspace/.tools/bun run function-size
$ bun run scripts/check-function-length.ts
Function-length gate passed (574 files, 0 ratcheted exceptions).
EXIT=0
```

Independent AST re-measurement (same rule as the script): 8,834 functions across 574 files; 0 functions > 800 lines; maximum 791. See [step-1-identify-oversized-functions.md](step-1-identify-oversized-functions.md).

## Golden tests

```
$ /workspace/.tools/bun run golden
$ bun test tests/golden
bun test v1.3.14 (0d9b296a)

 5 pass
 0 fail
 9 expect() calls
Ran 5 tests across 2 files. [5.54s]
EXIT=0
```

Golden fixtures are unchanged; no `Golden-Update: true` trailer or `CHANGELOG.md` comparability note is needed (README.md:50).

## Reference year

```
$ /workspace/.tools/bun run reference:check
$ bun run scripts/check-reference-year.ts
Reference year verified (3 seeds, 1 fields, 12 scenarios).
EXIT=0
```

This confirms opening/terminal NAVs, profit cents, and harvested-lot counts in `docs/reference/scripted-year-baseline.json` still match a fresh dispatcher run — the strongest available evidence that no ordering or physics changed.

## Aggregate check and its stages

```
$ /workspace/.tools/bun run check
...
$ bun run scripts/check-file-length.ts
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception for this directory, call:
	git config --global --add safe.directory /workspace/farmer-bench
error: Command failed: git ls-files -z --cached --others --exclude-standard
error: script "file-size" exited with code 1
error: script "check" exited with code 1
EXIT=1
```

The failure is environmental: `scripts/check-file-length.ts:21` shells out to `git ls-files`, and the checkout is owned by a different user. No repository file was changed to work around it. Every other stage was run individually and returned 0:

| Stage | rc | Key output |
|---|---|---|
| `lint` | 0 | Checked 1183 files; 295 warnings, 1 info (no errors) |
| `function-size` | 0 | Function-length gate passed (574 files, 0 ratcheted exceptions) |
| `types` | 0 | `tsc --noEmit` clean |
| `arch` | 0 | Architecture boundaries passed (281 engine files) |
| `orphans` | 0 | Orphan-module check passed (281 engine files) |
| `unused-exports` | 0 | Checked 244 accepted unused exports (5 removed; run --update) |
| `floating-promises` | 0 | No floating promises found |
| `cycles` | 0 | No runtime import cycles found |
| `catalog` | 0 | catalogHash `55ee897086ac89d82a21a4652512bde4261fa894290bc1b0a11394955faaceca` |
| `realities:check` | 0 | Realities matrix is current (211 entries) |
| `checklist:check` | 0 | Plan 14 checklist coverage 65/65; tool+mechanic coverage 65/65 |
| `security` | 0 | Security audit passed: 1616 files, 11 direct dependencies, 10 non-blocking findings |
| `methodology:check` | 0 | checks: 6 |
| `api:check` | 0 | public API manifest matches 1000 exports |
| `release-check` | 0 | Release check passed |
| `reference:check` | 0 | Reference year verified (3 seeds, 1 fields, 12 scenarios) |

Full `bun test` was attempted with a 600 s timeout and was terminated by the tool before completion; this is a timeout, not a reported failure. Golden, reference-year, and the stage-by-stage run all completed successfully.

## lat check

The `lat_check` tool returned `Check failed` with no detailed diagnostics in this environment. The failure is **pre-existing and unrelated to this audit**: sibling audit `code-quality/lat-md-backlink-coverage/findings-and-fixes.md` F-01 records six stale `[[src/...#symbol]]` links (in `lat.md/weather.md:29`, `lat.md/machinery-labor.md:29`, `lat.md/tool-domains.md:47`) and F-05 records a dangling repository-path link in `lat.md/agent-readiness.md:49`. No `lat.md/` file was edited here. The `lat` CLI itself is not on `PATH` and no `lat` package is installed in `node_modules`, so detailed output could not be captured locally.

## Summary

| Check | Result |
|---|---|
| `bun run function-size` | **PASS** — 574 files, 0 exceptions, max function 791 lines |
| `bun run golden` | **PASS** — 5/5 tests |
| `bun run reference:check` | **PASS** — 3 seeds, 1 field, 12 scenarios |
| All `check` stages except `file-size` | **PASS** — 16/16 |
| `bun run check` (aggregate) | **FAIL (environment)** — git dubious ownership in `file-size` |
| `bun test` (full) | **INCONCLUSIVE** — exceeded 600 s tool timeout |
| `lat check` | **FAIL (pre-existing)** — stale links documented by sibling audit |

None of these results required or produced a repository change. After a future implementation, re-run this matrix from a trusted worktree with a longer test timeout and compare hashes/goldens byte-for-byte.
