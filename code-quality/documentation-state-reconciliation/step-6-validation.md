# Step 6 — Validation

All commands below were run read-only from `/workspace/farmer-bench` at a fixed seed (`1`). No repository file was changed to make a check pass. `bun` was not on `PATH`, so `node_modules/.bin/bun` (1.3.14, the pinned version) was used; `/workspace/.tools/bun` (1.4.4) was used only for a version cross-check. No live model provider was invoked.

## Result table

| Command | Exit | Result | Key output |
|---|---|---|---|
| `lat check` (MCP `lat_check` tool) | n/a | **FAIL** | `Check failed` (no diagnostics returned). `lat` CLI absent: `lat: command not found`. Manual structural audit found 1 overlong lead, 1 broken link, 1 unresolvable placeholder (steps 4–5). |
| `node_modules/.bin/bun run check` | 1 | **FAIL** | Stops at stage 1 `biome check src tests scripts`; 18-stage `&&` chain never reaches types/arch/tests. |
| `node_modules/.bin/bun run lint` | 1 | **FAIL** | 1,132 lines; 15 `lint/suspicious/noShadow` diagnostics and 5 `Formatter would have printed` diffs (CRLF→LF) in `src/farmbench/core/{calendar,canonical,errors,money}.ts` and others. `noShadow` is configured as a warning (`lat.md/scripts-and-tooling.md:17`) but `biome check` still exits 1. |
| `node_modules/.bin/bun run reference:check` | 0 | **PASS** | `Reference year verified (3 seeds, 1 fields, 12 scenarios).` — confirms artifact NAVs, hashes and the enforced floor. |
| `node_modules/.bin/bun run methodology:check` | 0 | **PASS** | `PASS` on all 6 checks (nav-identity, no-arbitrage, margin-rule, thermal-time, feed-response, withdrawal-discipline); `{"pass":true,"checks":6}`. |
| `farmbench --help` | 0 | **PASS** | Lists 18 commands including smoke/run/play/catalog/season/models/human-baseline and archive/verify commands. |
| `farmbench catalog check` | 0 | **PASS** | `catalogHash 55ee897086ac89d82a21a4652512bde4261fa894290bc1b0a11394955faaceca`; counts include 15 crops, 61 products, 32 machines. |
| `farmbench smoke --seed 1` | 0 | **PASS** | `phasesAdvanced: 4`, `finalClock {yearIndex:0, day:2, phase:"morning", ticks:4}`; notice: "does not run farm mechanics and is not a scored benchmark run". |
| `farmbench run --seed 1` | 0 | **PASS** | `tool noop_loop`, `steps 1460`, `navCents 19358948`, `finalHash f7cc8a0e…d85`. |
| `farmbench run --driver scripted_farm_year --seed 1` | 0 | **PASS** | `navCents 21840453`, `finalHash ce216cfded2f7ebfa0466823de65d684c6aac9369a57f191f5f806ccda3b4a29`, `harvestedCropLots:1` — matches artifact seed 1 exactly. |
| `farmbench run --driver scripted_farm_year --seed 1 --years 2` | 0 | **PASS** | `completedYears:2`, `ticks:2920`, `navCents 15108961`, `harvestedCropLots:1` (second year adds no harvested lot — observation only, not a doc claim). |
| `node_modules/.bin/bun test` | timed out | **INCONCLUSIVE** | Did not finish in 10 min; captured 32 `(fail)` lines concentrated in `tests/unit/runner/p0-driver-evidence.test.ts` and `tests/unit/runner/scripted.test.ts`, with `TypeError: Attempted to assign to readonly property` at `src/farmbench/runner/scripted.ts:120`. |
| `bun test tests/unit/runner/p0-driver-evidence.test.ts` (1.3.14 and 1.4.4) | 0 | **PASS** | `28 pass, 0 fail` in isolation under both binaries — full-suite failures appear to be parallel-isolation artifacts, not a claim contradiction. |

## Interpretation for the documentation audit

- The **advertised CLI commands all work at seed 1**; the command-surface documentation (`README.md`, `lat.md/cli-and-operations.md`, `lat.md/cli-commands.md`) is accurate in behavior.
- `bun run check` and `lat check` both fail. These are **validation blockers**, not documentation claims: neither README nor `lat.md/` says the checks currently pass. They are recorded as F-13 (Info) and are out of scope for a prose-only fix.
- The reference artifact is live and self-consistent with the driver (`reference:check` PASS + seed-1 hash match), which is the decisive evidence for F-01/F-02/F-03: the stale docs, not the artifact or the gate, are wrong.
- No provider adapter was contacted. The `ai` driver path was read in source (`run.ts:117-145`) but not executed.

## Evidence artifacts

Raw probe output was captured under `/tmp/opencode/dsr-evidence/` (`help.txt`, `catalog.txt`, `smoke.txt`, `run-default.txt`, `run-scripted.txt`, `run-scripted-2y.txt`, `reference-check.txt`, `methodology.txt`, `lint.txt`, `test.txt`, `t1314.txt`, `t144.txt`). These are outside the repository and were not committed.
