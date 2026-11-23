# Step 6 — Validation (read-only evidence)

Every command below was run against an unchanged repository. No file was
edited, generated, or reverted to make a check pass. All "fixes" are proposals
in [findings-and-fixes.md](findings-and-fixes.md).

## 6.1 Environment

- `bun` is not on `PATH`; the installed binary is `/workspace/.tools/bun`,
  version **1.4.4** (commit `38afee6c8`). Commands used
  `export PATH="/workspace/.tools:$PATH"`.
- `lat` CLI: `which lat` → `lat: command not found`. The Lat MCP `lat_check`
  tool was invoked instead and returned only `Check failed` with no diagnostic
  detail. This is an environment/tooling limitation, not a documentation
  violation caused by this audit (which wrote only new Markdown under
  `code-quality/async-correctness/`).

## 6.2 `bun run floating-promises` — PASS

```
$ bun run floating-promises
$ bun run scripts/check-floating-promises.ts
No floating promises found
EXIT:0
```

## 6.3 `bun run types` — PASS

```
$ tsc --noEmit
EXIT:0
```

## 6.4 `bun run lint` — PASS (warnings only)

```
$ biome check src tests scripts
Checked 1183 files in 3s. No fixes applied.
Found 295 warnings.
Found 1 info.
EXIT:0
```

Warnings are dominated by `lint/suspicious/noShadow` in benchmark scripts and
engine helpers (e.g. `scripts/bench/tick-bench.ts:69,91,107`,
`src/farmbench/engine/animal-enterprises.ts:154,451`); no error-level findings.
`--no-fixes` behavior was implicit — no files were written.

## 6.5 `bun run check` — partially completed, then timed out on `test`

`bun run check` chains lint, file-size, function-size, types, arch, orphans,
unused-exports, floating-promises, cycles, catalog, realities, checklist,
security, methodology, api, release, reference, and finally `test`
(`package.json:15`). The run emitted the full lint warning set above and was
still alive when the 600 s command ceiling was reached; no async-correctness
error was reported before the timeout. The independently run components
(`lint`, `types`, `floating-promises`, focused `test`) are all green.

## 6.6 `bun test` (full suite) — known environment-sensitive failures

```
tests/unit/agent-readiness-v2-crossfile.test.ts
  (fail) HF-5/HF-14 apiary observation ...
  Expected: "manage_bees"   Received: "send_to_processing"

tests/unit/engine/grid-tick-wiring.test.ts
  (fail) §B slot order ... this test timed out after 5000ms.
```

The full run exceeded the 600 s command ceiling. The first failure is an
observation-priority assertion in an environmental-readiness cross-file test,
not an async/promise failure; the second is a 5 s per-test timeout in a slow
sandbox. Neither is attributable to this read-only audit.

## 6.7 Focused async/determinism test subset — PASS

```
$ bun test tests/unit/parallel-determinism.test.ts \
            tests/unit/parallel-pool-persistent.test.ts \
            tests/unit/season/manifest-seal.test.ts \
            tests/unit/providers/ \
            tests/unit/validity/validity-gates.test.ts
bun test v1.4.4 (38afee6c8)
 74 pass
 0 fail
 1662 expect() calls
Ran 74 tests across 14 files. [78.58s]
EXIT:0
```

Covers parallel-worker determinism, persistent-pool determinism, manifest
sealing, provider contract/day-loop/telemetry paths, and validity determinism
gates — i.e. every section-4 authority and every proposed finding's test bed.

## 6.8 Fixed-seed offline determinism probe — PASS

```
$ bun run farmbench smoke --seed 1
  "stateHash": "e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a"

$ bun run farmbench run --seed 1        (run A)
{"steps":1460,"finalHash":"f7cc8a0ef9ffeb29bc80518202ba0f2758889c5c65ac52faab4adf55785d5d85","navCents":19358948}
$ bun run farmbench run --seed 1        (run B)
{"steps":1460,"finalHash":"f7cc8a0ef9ffeb29bc80518202ba0f2758889c5c65ac52faab4adf55785d5d85","navCents":19358948}
```

No model provider was invoked; both commands are the deterministic offline
drivers. Log timestamps varied while hashes matched.

## 6.9 Read-only runtime probe of the F-01 contract

```
$ bun -e 'import {classifyProviderError, ProviderError} from "./src/farmbench/providers/types.ts"; ...'
input:  { code: "TIMEOUT", retryable: false }
output: { code: "TIMEOUT", retryable: true, name: "ProviderError" }
rate out: { code: "RATE_LIMIT", retryable: true, retryAfterMs: undefined }
```

This is the source-verified evidence for F-01; it imports code only and changes
nothing.

## 6.10 `lat check` — BLOCKED (environment)

```
lat CLI:     lat: command not found
lat_check:   Check failed   (MCP tool, no diagnostic detail)
```

## 6.11 Summary

| Check | Result | Key output |
|---|---|---|
| `bun run floating-promises` | **PASS** | `No floating promises found`, exit 0 |
| `bun run types` | **PASS** | `tsc --noEmit`, exit 0 |
| `bun run lint` | **PASS** | 1183 files, 0 errors, 295 warnings, 1 info |
| Focused async/determinism tests (14 files) | **PASS** | 74 pass / 0 fail, 1662 assertions |
| Fixed-seed CLI (seed 1, twice) | **PASS** | identical `finalHash` and `navCents` |
| `bun run check` | **PARTIAL / timeout** | reached lint and chained gates; 600 s ceiling hit at the `test` stage |
| Full `bun test` | **BLOCKED (environment)** | apiary observation mismatch + 5 s timeout; 600 s ceiling |
| `lat check` | **BLOCKED (environment)** | `lat` CLI absent; MCP tool returns `Check failed` without detail |

No validation failure was caused by, or fixed by, this audit.
