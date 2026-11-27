# Validation evidence — raw command output

Environment: `/workspace/farmer-bench`, Bun `1.3.14` (`./node_modules/.bin/bun --version` → `1.3.14`). The workspace is mounted with intermittent I/O faults (`EIO`, `Input/output error`, `CouldntReadCurrentDirectory`), which prevented several checks from running. Nothing was changed to make a check pass.

## Successful: baseline hashes (re-captured twice, identical)

Command: `sha256sum docs/reference/scripted-year-baseline.json src/farmbench/api-manifest.json tests/golden/*.json`

```
d2864e89710c9231d390bc0d64e5152ca64253cf09d9788a238be6d1b79c2d37  docs/reference/scripted-year-baseline.json
6567df8841fd82cbb4f6be756e62c7371095123f2ebecff4e76df66c9a26dc87  src/farmbench/api-manifest.json
d34f9713b7d1ce28fb46977c990ffa56bd68ae61d84fa5d7df19277319c4fd10  tests/golden/noop-run-hashes-001.json
71a5b959c5a5a0043fe5e770d4564234b3cc26d5aa1a5cb7e937eb5ff800e4f1  tests/golden/noop-run-hashes-002.json
0ceb7803a990c5252233a692cedd03561d6eef7133618bcc6346ab1afa2ccf08  tests/golden/noop-run-hashes-003.json
4577a2b77c81bd77aa8325c6e663c728ddf8cb8d25412804b45d7950781949a3  tests/golden/noop-run-hashes-004.json
c1aa42ea34703a06eadee7f01e95b7a9052bc3a55ef79ef021c8e8d397813aa2  tests/golden/noop-run.json
```

## Blocked: `bun run types`

Underlying command `./node_modules/.bin/tsc --noEmit` reported spurious missing-file errors from unreadable test files, e.g.:

```
error TS6053: File '/workspace/farmer-bench/tests/unit/w2-sale-gates.test.ts' not found.
  The file is in the program because:
    Matched by include pattern 'tests/**/*.ts' in '/workspace/farmer-bench/tsconfig.json'
```

`bun run types` itself variously returned `error: Script not found "types"` and `error loading current directory / error: An internal error occurred (CouldntReadCurrentDirectory)`.

## Blocked: `bun run lint` / biome

```
/usr/bin/bash: line 1: ./node_modules/.bin/biome: Input/output error
```
Attempts via `bun x biome check src tests scripts` likewise hit `./node_modules/.bin/bun: Input/output error`.

## Blocked: `bun run reference:check`

```
$ bun run scripts/check-reference-year.ts
error: EIO reading "/workspace/farmer-bench/scripts/reference-year-common.ts"
Bun v1.3.14 (Linux x64)
error: script "reference:check" exited with code 1
```
Other attempts:
```
error: EIO reading "/workspace/farmer-bench/src/farmbench/runner/scripted.ts"
error: Module not found "scripts/check-reference-year.ts"
```
Both scripts exist (`ls -la scripts/check-reference-year.ts scripts/reference-year-common.ts` shows them), so these are mount failures, not missing code.

## Blocked: `bun run api:check`

First attempts returned `error: Script not found "api:check"`; a later attempt resolved the script but the `bun` binary itself faulted:

```
$ bun run scripts/generate-api-manifest.ts --check
/usr/bin/bash: line 1: bun: command not found
error: script "api:check" exited with code 127
```

## Blocked: `bun test`

```
bun test v1.3.14 (0d9b296a)
error: 0 test files matching **{.test,.spec,_test_,_spec_}.{js,ts,jsx,tsx} in --cwd="/workspace/farmer-bench"
```
(`tests/` contains 230 files; the zero-match result is an I/O artifact.) `bun test tests/golden` reported `The following filters did not match any test files` because golden files are JSON fixtures, not `.test.ts` files; the golden test code is `tests/unit/scripts/check-golden-updates.test.ts`.

## Blocked: CLI probe

```
$ bun src/farmbench/cli.ts --help
error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/run.ts"
error: script "farmbench" exited with code 1
```

## Blocked: `lat` tooling

The dedicated `lat_check` tool returned only `Check failed` (no diagnostics) on repeated calls; `lat_locate "Active domains"` and `lat_locate "Glossary"` returned `No sections matching query.`; `lat_search` returned `No results found.` No `lat` CLI binary is on PATH or in `.bin`, so diagnostic detail could not be obtained. This is an environment/tooling blocker; the existing `lat.md/tool-plumbing.md:11` wiki link to `handleParasiteActions` was verified by direct file read instead.

## Blocked: git state inspection

```
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception for this directory, call:
	git config --global --add safe.directory /workspace/farmer-bench
```
Per instructions, git config was **not** modified. No `git status`/`diff` was used.

## Source reads

Many source files intermittently returned `Unknown: FileSystem.open (...)` / `FileSystem.stat` through the read tool and `Input/output error` through `sed`. Source excerpts quoted in the other documents were obtained after retry loops; where a file could not be opened, no claim about it is made in this report.
