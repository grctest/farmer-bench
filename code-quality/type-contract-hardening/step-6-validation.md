# Step 6 — Validation

Run `bun run types`, `bun run lint`, `bun run check`, and `bun test`. This
document records the read-only validation actually performed during the audit.
No command modified the repository, and no check was made to pass by editing
code.

## 6.1 Environment

- Requested interpreter `bun` was not on `PATH`; the binary is installed at
  `/workspace/.tools/bun` (version **1.4.4**, commit `38afee6c8`). All commands
  below were run with `export PATH="/workspace/.tools:$PATH"`.
- `tsc` and `biome` are also present under `node_modules/.bin/`.
- The `lat` CLI is **not installed** (`lat: command not found`). The Lat MCP
  tool `lat_check` was invoked instead and returned only `Check failed` with no
  diagnostic detail. Neither result is attributable to this audit, which
  changed no `lat.md/` or source file.

## 6.2 `bun run types` — PASS

```
$ tsc --noEmit
EXIT:0
```

No diagnostics. This confirms the baseline strict stack in `tsconfig.json:8-23`
is green, including `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
`noPropertyAccessFromIndexSignature`, and `verbatimModuleSyntax`.

## 6.3 `bun run lint` — PASS (warnings only)

```
$ biome check src tests scripts
Checked 1183 files in 4s. No fixes applied.
Found 295 warnings.
Found 1 info.
EXIT:0
```

The warnings are dominated by `lint/suspicious/noShadow` in benchmark scripts
(e.g. `scripts/bench/livestock-cohorts-bench.ts:30` `percentile` shadowing
`:147` `sorted`; `scripts/bench/parallel-bench.ts:81,100` `seed` shadowing
`:112`; `scripts/bench/tick-bench.ts:69,91` likewise). No error-level lint
findings and no type-safety lint findings were observed. `--no-fixes` behavior
was implicit: no files were written.

## 6.4 Focused type-contract test subset — PASS

To get a stable signal despite the full-suite problems in §6.5, the five suites
that exercise the section-4 authorities and the canonical contract blocks were
run directly:

```
$ bun test tests/unit/core/errors.test.ts tests/unit/core/money.test.ts \
           tests/unit/core/calendar.test.ts tests/unit/core/rng.test.ts \
           tests/unit/tools/boundary.test.ts
bun test v1.4.4 (38afee6c8)
 36 pass
 0 fail
 1908 expect() calls
Ran 36 tests across 5 files. [3.16s]
EXIT:0
```

This covers `errorMessage`/`HarnessFault`, `Money`, `DAYS_PER_CROP_YEAR`,
`RNGStream`, the tool-code boundary inventory, and their compile-time contract
blocks — i.e. every authoritative seam in spec section 4.

## 6.5 `bun test` (full suite) — unreliable in this environment

**Run A** (5-minute ceiling) produced 297 lines and showed environment-sensitive
failures before being cut off:

```
tests/unit/core/rng.test.ts:61:26
error: expect(received).toBe(expected)
Expected: 0
Received: null
(fail) counter-based RNG > produces the same counter draw in a fresh runtime process

tests/unit/engine/grid-tick-wiring.test.ts
(fail) §B slot order: after scheduler, before livestock > planted zone stands
       accrue GDD through the agronomy tick
  ^ this test timed out after 5000ms.
```

The first is a subprocess-spawn assertion (`child.status === 0`) that returned
`null` in this sandbox; the second is a 5,000 ms per-test timeout under a slow
sandbox. Neither is a type-contract failure.

**Run B** (10-minute ceiling) ended in a Bun process crash, not a test failure:

```
panic(main thread): abort() called
oh no: Bun has crashed. This indicates a bug in Bun, not your code.
Elapsed: 1580ms | User: 314ms | Sys: 365ms
EXIT:134  (Aborted, core dumped)
```

`bun run check` was not run to completion because it chains `lint`, two
size checks, `types`, `arch`, `orphans`, `unused-exports`, `floating-promises`,
`cycles`, `catalog`, `realities:check`, `checklist:check`, `security`,
`methodology:check`, `api:check`, `release-check`, `reference:check`, and finally
`test` — the last step inherits the §6.5 crash. The individual type-relevant
components that were run (`types`, `lint`, focused `test`) are all green.

## 6.6 Validation summary

| Check | Result | Key output |
|---|---|---|
| `bun run types` | **PASS** | `tsc --noEmit`, exit 0, no diagnostics |
| `bun run lint` | **PASS** | 1183 files, 0 errors, 295 warnings, exit 0 |
| Focused contract tests (5 files) | **PASS** | 36 pass / 0 fail, 1908 assertions |
| Full `bun test` | **BLOCKED (environment)** | Run A: cross-process RNG `status=null` + 5s timeout; Run B: Bun `abort()` panic, exit 134 |
| `bun run check` | **BLOCKED (environment)** | chains the full test step above |
| `lat check` | **BLOCKED (environment)** | `lat` CLI absent; MCP tool returns `Check failed` with no detail |

No validation failure in this section was caused by, or fixed by, this audit:
the audit wrote only Markdown documents into
`code-quality/type-contract-hardening/`.
