# Step 6 — Validation evidence

## Run (read-only)

| Command | Result |
|---|---|
| `./node_modules/.bin/lat check` | `All checks passed in 29.7s` (exit 0) — **runtime-probed** |
| `./node_modules/.bin/tsc --noEmit` | exit 0 — **runtime-probed** |
| `./node_modules/.bin/biome check src tests scripts` | exit 0 with 464 non-fatal warning lines — **runtime-probed** |
| Node reimplementation of `scripts/check-function-length.ts` | 12 functions >800 lines → gate would fail — **source-verified static scan** |
| Node reimplementation of `scripts/check-file-length.ts` | 2 new oversized audit-output files; 2 source files +1 line over baseline → gate would fail — **source-verified static scan** |

## Not run (environment blocker)

`bun` is absent (`command -v bun` → MISSING). Consequently the prompt's requested `bun run check`, `bun run farmbench --help`, `bun run farmbench catalog check`, `bun run farmbench smoke --seed 1`, and `bun run farmbench run --seed 1` were **not executed**. Their behavior was read from `cli.ts`, `cli/commands/run.ts`, `cli/commands/smoke.ts` and `package.json` only; no runtime probe or seed-dependent result is claimed.

## What this means for the reconciliation

- Green `lat check` confirms current link continuity and section hygiene; it says nothing about truthfulness of prose.
- The two structural gate failures found by faithful reimplementation are real current state but are outside documentation prose; they are recorded as findings D-05/D-06 for the owners of those gates, not "fixed" by loosening a gate or deleting a test.
- Because no doc was edited, a post-edit validation run is not possible in this analysis-only pass; the command ledger above is the baseline for that later run.
