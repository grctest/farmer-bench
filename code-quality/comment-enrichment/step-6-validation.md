# Step 6 — Validation (read-only evidence)

All commands were read-only. No file was modified to make a check pass. `bun`
is not on PATH in the audit shell; the binary at `/workspace/.tools/bun` was
used. `lat` is not available as a CLI and the lat MCP tool is non-functional
here.

## `bun run types` — PASS

```sh
$ /workspace/.tools/bun run types
$ tsc --noEmit
TYPES_EXIT=0
```

## `bun run lint` — FAIL (baseline, unrelated to any edit made here)

```sh
$ /workspace/.tools/bun run lint
$ biome check src tests scripts
Checked 1183 files in 3s. No fixes applied.
Found 42 errors.
LINT_EXIT=1
```

Diagnostic breakdown captured to `/tmp/opencode/lint.out`:

- `9` format diagnostics across **5 source files**, all CRLF-vs-LF:
  `src/farmbench/core/calendar.ts`, `src/farmbench/core/canonical.ts`,
  `src/farmbench/core/errors.ts`, `src/farmbench/core/money.ts`,
  `src/farmbench/core/units.ts`. `biome.json:8` sets `"lineEnding": "lf"`;
  each of these five files currently contains CR characters (verified with
  `grep -qU $'\r'`). Formatter diff shows the whole file being rewritten to LF.
- `15` `lint/suspicious/noShadow` diagnostics (configured as `"warn"` at
  `biome.json:27`) in benchmark scripts (`scripts/bench/*`),
  `src/farmbench/engine/automation*.ts`, and
  `tests/unit/zz-todo-v3-contracts.test.ts`.

Interpretation: this is a **pre-existing baseline failure**. It is especially
relevant because 4 of the 5 CRLF files (`money`, `units`, `calendar`, `errors`)
are section-4 symbol owners in this audit and the 5th (`canonical`) is the
hash-order authority. Any later implementation of F-01/F-02/F-07/F-08 in those
files must normalize CRLF→LF (a mechanical format fix, not a comment edit) or
lint will remain red. This audit did not normalize them.

## `lat check` — could not execute

- Shell: `lat: command not found`; no `lat` binary exists under `/workspace`,
  `/home/opencode`, `/usr/local/bin`, or npm global packages.
- Lat MCP tools: `lat_check` returns `Check failed` with no diagnostics;
  `lat_locate("Design decisions")`, `lat_locate("Error taxonomy")`,
  `lat_section("Tool result codes")`, `lat_refs("ERROR_CODES")` and
  `lat_search(...)` all return empty/not-found even for sections that verifiably
  exist in `lat.md/`.

Substitute verification performed: all 11 section-4 backlink targets were
confirmed present by direct heading grep (see
[step-5-backlinks-intact.md](step-5-backlinks-intact.md)). Result: **backlink
audit PASS; `lat check` UNVERIFIED due to environment tooling failure**.

## `bun run check` — not run to completion

`bun run check` chains 19 subcommands including the full `bun test` suite. It
begins with `bun run lint`, which already fails at baseline (above), so the
chain cannot pass without modifying the repository. It was not run further, to
honour the read-only/analysis-only rule (no fixing files to make checks green).

## What a later implementation must re-run

1. `bun run lint` — must reach 0 errors; normalize CRLF→LF in the five core
   files touched by F-01/F-02/F-07/F-08.
2. `bun run types` — already green; must stay green (comment-only edits).
3. `lat check` — must pass in an environment where the CLI works; backlinks
   must remain adjacent and unchanged.
4. `bun run check` — full gate (lint, file-size, function-size, types, arch,
   orphans, unused-exports, floating-promises, cycles, catalog, realities,
   checklist, security, methodology, api, release, reference, test).

## Coverage evidence (comment counts unchanged)

No repository file was written, so coverage and backlink counts are identical
to baseline: ~18,095 comment-related lines in `src/`, zero deletions proposed,
and the five CRLF files remain as found. The proposed net effect of every fix
is neutral-to-positive (step 3).
