# Step 6 — Validation (actual command output)

This is the validation record requested by the prompt: `bun run function-size`, `bun run check`, golden, `bun run reference:check`, plus supporting gates and `lat check`. Every command below was **read-only**. Commands were retried because the filesystem intermittently returns `EIO`; retries are counted explicitly. No repo state was changed to make a check pass, and no live model provider was invoked.

## 6.1 Environment

```
$ bun --version
1.3.14
```
`bun` resolves via `node_modules/.bin/bun -> ../bun/bin/bun.exe`; absolute path `/workspace/farmer-bench/node_modules/bun/bin/bun.exe` was used for retry loops because the symlink occasionally gave `Input/output error`.

## 6.2 `bun run function-size` — BLOCKED (EIO)

70+ attempts (one loop of 8, one of 40, one of 30) never completed. Representative outputs:

```
$ bun run function-size
$ bun run scripts/check-function-length.ts
error: Cannot find package 'typescript' from '/workspace/farmer-bench/scripts/check-function-length.ts'
Bun v1.3.14 (Linux x64)
error: script "function-size" exited with code 1
```

```
error: EIO reading "/workspace/farmer-bench/node_modules/typescript/lib/typescript.js"
Bun v1.3.14 (Linux x64)
error: script "function-size" exited with code 1
```

```
EIO: i/o error, open 'src/farmbench/validity'
    path: "src/farmbench/validity", syscall: "open", errno: -5, code: "EIO"
      at /workspace/farmer-bench/scripts/check-function-length.ts:11:47
error: script "function-size" exited with code 1
```

```
$ stat node_modules/typescript/lib/typescript.js
Size: 9144216 ... regular file     # file exists; EIO is transient
```

**Substitute evidence** (AST-equivalent scanner, exact gate rule, per-file retry):

```
files=595 functions=9515
791  src/farmbench/tools/registry/storage.ts  <anonymous>  237-1027
785  src/farmbench/tools/registry-work-order-planting.ts  createPlantingWorkOrder  189-973
781  src/farmbench/engine/bees.ts  createApiarySystem  708-1488
773  src/farmbench/runner/scripted.ts  runScriptedFarmYears  167-939
772  src/farmbench/tools/livestock/registry-livestock-sales.ts  sellLivestockProduct  190-961
768  src/farmbench/engine/bees.ts  <anonymous>  719-1486
758  src/farmbench/engine/observe-views.ts  buildObservationContext  909-1666
752  src/farmbench/tools/registry-work-order-activation.ts  activateOperationWorkOrder  60-811
744  src/farmbench/engine/agronomy.ts  createAgronomySystem  569-1312
736  src/farmbench/engine/agronomy.ts  <anonymous>  575-1310
704  src/farmbench/engine/livestock-tick.ts  advanceHerdForTick  492-1195
OVER_800=0
GE_700=11
```

Conclusion: **the size rule is satisfied today**; the canonical command itself is not reliably runnable in this environment.

## 6.3 `bun run check` — BLOCKED

```
$ bun run check
/usr/bin/bash: line 1: /workspace/farmer-bench/node_modules/bun/bin/bun.exe: Input/output error
rc=126
```
```
attempt 2 rc=1
error: Script not found "check"
```

Individual stages were probed; `file-size` is a deterministic environment blocker:

```
$ bun run scripts/check-file-length.ts
stderr: "fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
To add an exception for this directory, call:
	git config --global --add safe.directory /workspace/farmer-bench\n",
    at /workspace/farmer-bench/scripts/check-file-length.ts:32:18
```

`git status --short` and `git log --oneline -8` produced the same `dubious ownership` error, so history could not be inspected. **No git config change was made.**

Other stages (up to 8 attempts each):

```
$ bun run types
$ tsc --noEmit
/usr/bin/bash: /workspace/farmer-bench/node_modules/.bin/tsc: /usr/bin/env: bad interpreter: Input/output error
error: script "types" exited with code 126

$ bun run lint
error: Script not found "lint"

$ bun run arch
PASS attempt 1 rc=0   (output: x86_64)
```

The `arch` "pass" is suspect (expected script output, not a bare `x86_64`); it is recorded verbatim and not treated as proof.

## 6.4 Golden tests — BLOCKED (EIO)

`bun run golden` (`bun test tests/golden`) reported filter mismatches because the file walk was truncated by EIO:

```
The following filters did not match any test files in --cwd="/workspace/farmer-bench":
 tests/golden
145 files were searched [96.00ms]
error: script "golden" exited with code 1
```

Using `././` paths reached the files but reads failed:

```
$ bun test ././tests/golden/noop-run.test.ts ././tests/golden/core.test.ts
# Unhandled error between tests
error: EIO reading "/workspace/farmer-bench/tests/golden/noop-run.test.ts"
# Unhandled error between tests
error: EIO reading "/workspace/farmer-bench/tests/golden/core.test.ts"
 0 pass
 2 fail
 2 errors
Ran 2 tests across 2 files. [21.00ms]
```

`tests/golden/` contains `core.test.ts`, `noop-run.test.ts`, and four hash fixtures. Their mtime is recent:

```
2026-11-24 19:20:44 ... noop-run-hashes-001.json
2026-11-24 19:20:44 ... noop-run-hashes-002.json
2026-11-24 19:20:44 ... noop-run-hashes-003.json
2026-11-24 19:20:44 ... noop-run-hashes-004.json
2026-11-24 19:20:44 ... noop-run.json
```

`CHANGELOG.md:3-8` documents an Unreleased comparability impact and sanctioned golden/reference regeneration, so this is context, not a function-size regression.

## 6.5 `bun run reference:check` — BLOCKED (EIO)

60 attempts via `bun run scripts/check-reference-year.ts` never completed; failures were EIO on random source files:

```
error: EIO reading "/workspace/farmer-bench/src/farmbench/engine/scoring.ts"
Bun v1.3.14 (Linux x64)
```
```
error: EIO reading "/workspace/farmer-bench/src/farmbench/engine/ecosystem-markets.ts"
Bun v1.3.14 (Linux x64)
```

No output was produced that could confirm or refute reference-year agreement. The prior audit recorded `Reference year verified (3 seeds, 1 fields, 12 scenarios).` — that result was **not** reproducible here.

## 6.6 `lat check` — FAILED

`lat` is not on `PATH` (`lat: command not found`), and no `lat` binary exists under `node_modules/.bin`. The dedicated `lat check` tool returned only:

```
Check failed
```

Per `AGENTS.md` this is required after every task, so it was attempted; no `lat.md/` file was changed by this audit, so there is nothing for this pass to add. The failure is a pre-existing/environment condition (the prior `lat-md-backlink-coverage` audit catalogued stale links separately).

## 6.7 Additional environment notes

```
$ df -h /tmp /workspace
tmpfs           200M  200M     0 100% /tmp
C:\             931G  912G  19G  98% /workspace
```
`/tmp/opencode` is a shared full tmpfs; large probe outputs were avoided. A transient `printf: write error: No space left on device` occurred when redirecting one scan result to a temp file; the scan was re-run and piped directly instead.

## 6.8 Summary of validation status

| Command | Result | Cause |
|---|---|---|
| `bun run function-size` | blocked (70+ attempts) | transient `EIO` on `typescript.js` / `src` dirs |
| AST-equivalent scanner | **pass**: 0 over 800, 11 ≥700 | retries per read |
| `bun run check` | blocked | `file-size` git ownership + `EIO` + script-resolution failures |
| `bun run golden` | blocked | filter mismatch / `EIO reading` test files |
| `bun run reference:check` | blocked (60 attempts) | `EIO` on random source files |
| `bun run types` / `lint` | blocked | `EIO` on `tsc` shebang / package.json script resolution |
| `bun run arch` | `rc=0` but suspect output | recorded verbatim |
| `lat check` | failed | no CLI on PATH; tool reports `Check failed` |

Because no source was changed, "behavior unchanged" is trivially true for this audit; the table shows that the canonical post-implementation verification path is **not currently available**, which is itself an out-of-scope blocker (B-01/B-02/B-03 in `findings-and-fixes.md`).
