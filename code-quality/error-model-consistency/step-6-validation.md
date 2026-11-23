# Step 6 — Validation (read-only, actual output)

All commands below were run from `/workspace/farmer-bench` without editing any
repository file. No check was made to pass by changing code, config, or docs.

## 6.1 Environment

- `bun` is not on `PATH`. A working Bun **1.3.14** was used from
  `/workspace/farmer-bench/node_modules/@oven/bun-linux-x64-baseline/bin/bun`.
  (A second installation at `/workspace/.tools/bun`, version 1.4.4, is used by
  sibling audits; both are read-only invocations.)
- `lat` is not installed and is not on `PATH`. `bun x lat` resolved an unrelated
  npm package and produced `error: could not determine executable to run for
  package lat`; it did **not** modify `bun.lock` (mtime remained
  `2026-11-21 02:52:43`). The `lat_check` MCP tool returned only
  `Check failed` with no stdout/stderr diagnostics. `lat.md/` is clean in git
  status, so this failure is environmental, not caused by this audit.
- `git` reports "dubious ownership" for this workspace; observed via
  `git -c safe.directory=/workspace/farmer-bench status --short`. I did not
  modify git config. This blocks the file-size step of `bun run check` and is
  also environmental.

## 6.2 `bun run types` — PASS

```
$ bun run types
$ tsc --noEmit
EXIT:0
```

## 6.3 `bun run lint` — PASS (warnings only)

```
$ bun run lint
Checked 1183 files in 3s. No fixes applied.
Found 295 warnings.
Found 1 info.
EXIT:0
```

The warnings are dominated by `lint/suspicious/noShadow` in benchmark scripts;
no error-level lint findings. No files were written.

## 6.4 `bun run arch` — PASS

```
$ bun run arch
$ bun run scripts/check-architecture.ts
Architecture boundaries passed (281 engine file(s)).
EXIT:0
```

## 6.5 Error-model unit tests — PASS

```
$ bun test tests/unit/core/errors.test.ts
bun test v1.3.14 (0d9b296a)
 4 pass
 0 fail
 21 expect() calls
Ran 4 tests across 1 file. [872.00ms]
EXIT:0
```

Covers `FarmBenchError`, `ERROR_CODES`/`ERROR_MESSAGES`, `HarnessFault`,
`harnessFaultFrom`, `appendHarnessFault`/`MAX_HARNESS_FAULTS`, and
`errorMessage` normalization of `null`/`undefined`/number throws
(`tests/unit/core/errors.test.ts:16-93`).

## 6.6 Tool-boundary suite — PASS

```
$ bun test tests/unit/tools/boundary.test.ts
bun test v1.3.14 (0d9b296a)
 14 pass
 0 fail
 1443 expect() calls
Ran 14 tests across 1 file. [3.68s]
EXIT:0
```

Covers exception classification, arg validation, registry-wide throw sweep,
result-code inventory, alias table, and envelope guards. Note that
`boundary.test.ts:57-65` currently *pins* the `HARNESS_ERROR` behavior that F-01
identifies as wrong; the fix must update this test, not preserve it.

## 6.7 `bun run check` — BLOCKED (environment)

```
$ bun run check
EXIT:1
  ... (lint section: 295 warnings, 1 info — passed) ...
$ bun run scripts/check-file-length.ts
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception for this directory, call:
	git config --global --add safe.directory /workspace/farmer-bench
error: Command failed: git ls-files -z --cached --others --exclude-standard
  at /workspace/farmer-bench/scripts/check-file-length.ts:21:18
error: script "file-size" exited with code 1
error: script "check" exited with code 1
```

The failure occurs in `scripts/check-file-length.ts:21` before `types`, `test`,
or any error-model check runs. It is a git sandbox/ownership issue, not a
code-quality failure. Fixing it would require modifying git config, which this
read-only audit must not do.

## 6.8 `lat check` — BLOCKED (environment)

```
lat_check (MCP tool) -> "Check failed"   (no stdout/stderr detail)
lat CLI on PATH        -> absent
bun x lat check        -> "could not determine executable to run for package lat"
```

`lat.md/` shows no git modifications from this audit. No lat.md section, wiki
link, or `@lat:` code comment was added or changed.

## 6.9 Summary

| Check | Result | Key output |
|---|---|---|
| `bun run types` | **PASS** | `tsc --noEmit`, exit 0, no diagnostics |
| `bun run lint` | **PASS** | 1183 files, 0 errors, 295 warnings, 1 info, exit 0 |
| `bun run arch` | **PASS** | 281 engine files, exit 0 |
| `bun test tests/unit/core/errors.test.ts` | **PASS** | 4 pass / 0 fail, 21 assertions |
| `bun test tests/unit/tools/boundary.test.ts` | **PASS** | 14 pass / 0 fail, 1443 assertions |
| `bun run check` | **BLOCKED (environment)** | `file-size` step: git "dubious ownership" at `scripts/check-file-length.ts:21`, exit 1 |
| `lat check` | **BLOCKED (environment)** | CLI absent; MCP tool returns `Check failed` with no detail |

No validation failure in this section was caused by, or fixed by, this audit.
The audit wrote only Markdown documents into
`code-quality/error-model-consistency/`.
