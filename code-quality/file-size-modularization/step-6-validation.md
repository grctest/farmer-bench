# Step 6 — Validation (baseline evidence, unchanged tree)

These runs are the **behavior baseline** a later split must reproduce. They were run on the
unmodified tree; no check was made to pass by editing the repository.

## 6.1 `bun run check` — partial (timeout), all preceding stages passed

`bun run check` chains 19 sub-commands (`package.json:15`). With a 180-second budget it
completed every stage through `release-check` and was then terminated by the timeout while
`reference:check` was running:

```
$ bun run scripts/check-import-cycles.ts
No runtime import cycles found
$ bun run farmbench catalog check
{ "kind": "catalog_check", "schemaVersion": 1, "catalogHash": "55ee8970…ca" }
$ bun run scripts/realities_matrix.ts --check
Realities matrix is current (211 entries).
$ bun run scripts/checklist-audit.ts
Plan 14 checklist coverage: 65/65 items
Plan 14 checklist tool+mechanic coverage: 65/65 items
$ bun run scripts/check-security.ts
Security audit passed: 1616 files, 11 direct dependencies, 10 non-blocking finding(s).
$ bun run scripts/methodology-check.ts
PASS nav-identity / no-arbitrage / margin-rule / thermal-time /
     feed-response / withdrawal-discipline ; "pass": true, "checks": 6
$ bun run scripts/generate-api-manifest.ts --check
public API manifest matches 1000 exports
$ bun run scripts/release-check.ts
Release check passed.
$ bun run scripts/check-reference-year.ts
error: script "check" was terminated by signal SIGTERM (Polite quit request)
PIPE:124
```

Earlier structural stages in the same run (lint, file-size, function-size, types, arch,
orphans, unused-exports, floating-promises, cycles) had already printed their passing output
and are individually re-confirmed in [step-5](step-5-keep-gates-green.md). **Verdict: not a
green full-run in this environment**; the only uncompleted stage is the slow
`reference:check`, which passes standalone (§6.3).

## 6.2 Golden tests — PASS

```
$ bun test tests/golden
bun test v1.3.14 (0d9b296a)
 5 pass
 0 fail
 9 expect() calls
Ran 5 tests across 2 files. [5.91s]
GOLDEN_EXIT:0
```

Golden no-op hashes are the strongest zero-behavior-change signal: after a proposed split,
this output must be identical (same 5 pass / 0 fail and the same committed fixtures). Per
`README.md:50`, any `tests/golden/**` change needs a `Golden-Update: true` trailer and a
changelog comparability note — neither should be needed for a pure module move.

## 6.3 `bun run reference:check` — PASS

```
$ bun run scripts/check-reference-year.ts
Reference year verified (3 seeds, 1 fields, 12 scenarios).
REF_EXIT:0
```

This is the canonical 365-day scripted-year contract (`lat.md/scripts-and-tooling.md:17`):
hash, outcome and profitability drift all fail it. A split that changes tool order
(`financeToolEntries`, `advancedSystemsToolEntries`) or `CALIBRATION_BANDS` row order would
surface here.

## 6.4 `lat check` — FAIL (environment blocker, not a content finding)

- The dedicated `lat_check` tool returns only `Check failed`, with no diagnostics.
- No `lat` CLI exists on `PATH` (`which lat` → not found), and no `lat` package exists in
  `/workspace/.tools/node_modules`, so the failure cannot be reproduced with verbose output.
- `lat_locate "Architecture"` returns `No sections matching query.` even though
  `lat.md/architecture.md` begins with `# Architecture`, confirming that the lat tooling in
  this environment is not resolving this checkout (the same checkout also needs a git
  `safe.directory` override for its own git calls).
- **Consequence**: the `lat.md` wiki-link migration list in
  [step-4 §4.3](step-4-apply-and-reexport.md) is a proposal that must be verified by a
  working `lat check` after implementation. No latency result here should be read as a
  documentation defect in the repository.

## 6.5 Note on the earlier SIGABRT runs

The first attempt ran `golden`, `reference:check` and `lat check` concurrently; both bun
processes aborted with `SIGABRT (core dumped)`. Re-running them **sequentially** produced the
passing outputs above. The aborts are an environment resource artifact of parallel heavy
bun processes, not repository failures; the sequential results are the recorded baseline.

## 6.6 Baseline integrity summary

| Artifact | Value / result |
|---|---|
| Catalog hash | `55ee897086ac89d82a21a4652512bde4261fa894290bc1b0a11394955faaceca` |
| Realities matrix | current (211 entries) |
| Checklist coverage | 65/65 items, 65/65 tool+mechanic |
| API manifest | matches 1,000 exports |
| Golden | 5 pass / 0 fail |
| Reference year | verified (3 seeds, 1 fields, 12 scenarios) |
| Structural gates | 6/6 pass (file-size, function-size, orphans, unused-exports, cycles, arch) |
| `lat check` | fails without diagnostics (environment) |

A later implementation should require equality on every row above after the split, with the
sole expected difference being a smaller file-size baseline and, if the unused-export
baseline is deliberately updated, a different `unused-exports-baseline.json`.
