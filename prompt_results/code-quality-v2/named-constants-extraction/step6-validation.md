# Step 6 — Validation (read-only evidence)

All commands below were run read-only from `/workspace/farmer-bench` unless
noted. No repository file was modified to make a check pass. Because the
working tree exhibits transient filesystem `Input/output error` (EIO) on many
paths, several gates could not complete; raw outputs are recorded verbatim.

## Environment

```
$ export PATH="$PWD/node_modules/.bin:$PATH"; bun --version
1.3.14
```
`package.json:16-18` confirms the script definitions used below:
```
16:  "file-size": "bun run scripts/check-file-length.ts",
17:  "lint": "biome check src tests scripts",
18:  "types": "tsc --noEmit",
```
`package.json:15` does define `check` (full gate chain ending in
`reference:check` and `test`), despite one run reporting `Script not found`.

## `bun run lint` — FAILED (environment EIO)

```
$ bun run lint
$ biome check src tests scripts
/workspace/farmer-bench internalError/io  INTERNAL
  × Input/output error (os error 5)
  ! This diagnostic was derived from an internal Biome error.
configuration
  × Biome exited because the configuration resulted in errors. Please fix them.
error: script "lint" exited with code 1
```

## `bun run types` — FAILED (environment EIO / cwd read)

Attempt 1:
```
$ tsc --noEmit
error loading current directory
error: An internal error occurred (CouldntReadCurrentDirectory)
exit=1
```
Attempt 2:
```
$ tsc --noEmit
env: 'node': Input/output error
error: script "types" exited with code 126
```
Attempt 3:
```
/usr/bin/bash: line 1: /workspace/farmer-bench/node_modules/.bin/bun: Input/output error
```

## `bun run reference:check` — FAILED (environment EIO / cwd read)

```
$ bun run scripts/check-reference-year.ts
error loading current directory
error: An internal error occurred (CouldntReadCurrentDirectory)
error: script "reference:check" exited with code 1
```
No reference-year or golden-hash result could be re-proven in this environment.
**No source was changed by this audit, so current committed values/hashes are
unchanged by definition**; implementers must re-run this gate and require the
prior passing output (`Reference year verified (3 seeds, 1 fields, 12 scenarios).`)
after applying any proposal.

## `bun run check` — FAILED (environment)

```
$ bun run check
error: Script not found "check"
exit=1
```
(package.json:15 defines it; the failure is a cwd/package read artifact of the
same EIO condition.)

## `lat check` — FAILED (no diagnostics)

Tool invocation:
```
lat_check -> "Check failed"
```
CLI invocation:
```
$ lat check
/usr/bin/bash: line 1: lat: command not found
exit=127
```
`ls node_modules/.bin | grep -i lat` produced no output. `lat locate "Apiary"`
and `lat locate "Livestock and apiary"` both returned "No sections matching
query". No `lat.md/` file was edited.

## Git / filesystem probes (read-only)

```
$ git status --short
fatal: detected dubious ownership in repository at '/workspace/farmer-bench'
$ git -c safe.directory=/workspace/farmer-bench status --short
fatal: unable to access '.git/config': Input/output error
$ file src/farmbench/core/calendar.ts
src/farmbench/core/calendar.ts: JavaScript source, ASCII text
```
(Unlike the earlier audit's CRLF environment, this pass saw ASCII/LF for the
file sampled; line numbers taken from the `read` tool are used throughout.)

## Stray artifact evidence (NCE-08)

```
$ ls -la src/farmbench/engine/agronomy.ts*
-rw-r--r-- ... 45854 Nov 24 06:42 src/farmbench/engine/agronomy.ts
-rw-r--r-- ... 45249 Nov 22 04:00 src/farmbench/engine/agronomy.ts.new
$ diff -q src/farmbench/engine/agronomy.ts src/farmbench/engine/agronomy.ts.new
Files src/farmbench/engine/agronomy.ts and src/farmbench/engine/agronomy.ts.new differ
$ md5sum ...
b6a4bde4964e6ad6db01bf2b0dcf74eb  src/farmbench/engine/agronomy.ts
029d60ca78305e1d40b0787402b13da9  src/farmbench/engine/agronomy.ts.new
```

## Literal inventory evidence (NCE-01/02)

```
grep tool: pattern "365" in src/farmbench -> "Found 100 matches (more matches available)"
per-file tally (partial, truncated by EIO), top entries:
  21 tools/registry/finance.ts
  14 engine/certifications.ts
  10 engine/lease-engine.ts
   9 engine/markets.ts
   8 engine/marketing-plan.ts
   8 engine/livestock-husbandry.ts
   6 engine/bees.ts
   5 engine/input-market.ts
grep tool: pattern "1460|TICKS_PER_CROP_YEAR|PHASES_PER_DAY|DAYS_PER_CROP_YEAR ="
  catalog/schemas.ts:550: duration_ticks: Type.Integer({ minimum: 1, maximum: 1460 }),
  runner/dispatcher-scripted.ts:46: const requestedSteps = years * 1460;
  engine/livestock-cohorts.ts:121: return yearIndex * 1_460 + (day - 1) * 4 + phaseIdx(phase);
  engine/spatial/grid-tick.ts:116: export const GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR;
```

## Summary of gate results

| Command | Result | Cause |
|---|---|---|
| `bun --version` | PASS on first attempt (1.3.14) | later attempts EIO on the binary |
| `bun run lint` | FAIL | Biome `Input/output error (os error 5)` |
| `bun run types` | FAIL | cwd read error / `env: 'node': Input/output error` |
| `bun run check` | FAIL | `Script not found` (cwd/package read artifact) |
| `bun run reference:check` | FAIL | cwd read error; golden not re-proven here |
| `lat check` | FAIL | generic `Check failed`; CLI absent from PATH |
| `bun test` | NOT COMPLETED | `bun` binary EIO when invoked outside cwd |

No command failure was resolved by editing the repository.
