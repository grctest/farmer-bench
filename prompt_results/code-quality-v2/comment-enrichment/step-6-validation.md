# Step 6 — Validation

Step 6 of the prompt: run `bun run lint`, `bun run types` and `lat check` to
confirm formatting, types and backlinks still pass; the prompt's Deliverables
also require `bun run check`.

## 6.1 Outcome

**No validation gate could be certified in this environment.** All failures are
environmental I/O errors or missing tooling, not comment defects. Raw output is
in [validation-evidence.md](validation-evidence.md).

| Command | Result | Cause |
|---|---|---|
| `bun run lint` | exit 1 | Biome 2.6.4 reports `internalError/io` / `Input/output error (os error 5)` while reading `src`, `tests`, `scripts`, `biome.json`. |
| `bun run types` | exit 2 | `tsc --noEmit` reports `TS6053 File … not found` for 16 files that are listed by the FS but unreadable with EIO (e.g. `cli/commands/verify-run.ts`, `engine/calibration-registry.ts`). |
| `bun run check` | exit 126 | Fails immediately at lint: `/workspace/farmer-bench/node_modules/.bin/biome: Input/output error`. |
| `bun scripts/check-docs-coverage.ts` | exit 1 | `EIO: i/o error, open 'src/farmbench/tools/registry'`. |
| `lat check` (MCP) | "Check failed" | Lat tooling unavailable; `lat_locate` / `lat_search` also return empty. No `lat` CLI or `node_modules/.bin/lat` exists. |
| shell `grep` / `sed` over the tree | intermittent EIO | Same filesystem defect; `read` tool succeeded on every file it was asked for. |

## 6.2 Drift since the prior audit (positive)

- The prior audit reported CRLF-vs-LF format errors in five core files
  (`calendar.ts`, `canonical.ts`, `errors.ts`, `money.ts`, `units.ts`) under
  `biome.json:8` `"lineEnding": "lf"`. A fresh check shows **all five are now LF**
  (`grep -qU $'\r'` found no CR). The prior F-10 mechanical prerequisite is
  resolved; the current lint failure is a different, environmental problem.
- `bun run types` in the prior audit passed (exit 0); today it fails only because
  of unreadable files (TS6053), not type errors. No `TS2xxx` diagnostics were
  observed.

## 6.3 What this means for the refactor

- Backlink correctness was verified by direct heading grep instead of
  `lat check` — see [step-5-backlinks-intact.md](step-5-backlinks-intact.md).
- Comment coverage could not be measured; see
  [step-3-preserve-coverage.md](step-3-preserve-coverage.md).
- Because the audit is read-only, there is no changed comment to regress. The
  proposed fixes in [findings-and-fixes.md](findings-and-fixes.md) should be
  re-validated with lint, types, `lat check` and `bun run check` **after** the
  environment/tooling is repaired and after the implementation request.

## 6.4 Recommended re-validation sequence (for the later implementation)

1. Repair the filesystem/tooling so `biome check src tests scripts` and
   `tsc --noEmit` can read all files.
2. `bun run lint` → expect 0 errors.
3. `bun run types` → expect exit 0.
4. `lat check` → expect all graph/docs validations to pass (requires Lat tooling).
5. `bun run docs-coverage --min=95` once F-13 is implemented.
6. `bun run check` last — it starts with lint, so it cannot pass while lint is red.
