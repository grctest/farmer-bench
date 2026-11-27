# Step 6 — Validation evidence

## Run (read-only)

| Command | Result |
|---|---|
| `./node_modules/.bin/lat check` | `All checks passed in 29.7s` (exit 0) |
| `./node_modules/.bin/tsc --noEmit` | exit 0, no output |
| `./node_modules/.bin/biome check src tests scripts` | exit 0 with 464 non-fatal warnings |
| Node reimplementation of `scripts/check-file-length.ts` | **2 new oversized files + 2 files grown past baseline** → gate would exit 1 |

## Not run

`bun run file-size`, `bun run orphans`, `bun run unused-exports`, `bun run cycles`, `bun run arch`, `bun run api:barrels`, `bun run check`, `bun run golden`, `bun run reference:check` — `bun` is not installed. `tsc --noEmit` and `lat check` are not substitutes for the graph gates: a cycle, an orphan module or an upward import can pass both.

Golden fixtures and `docs/reference/scripted-year-baseline.json` were not recomputed. No claim of unchanged behavior or hashes is based on a runtime probe; the expectation follows from the move-verbatim + re-export plan in [step-4-apply-and-reexport.md](step-4-apply-and-reexport.md).

## Interpretation

The file-size gate is red today for three independent reasons (two generated audit-output files excluded by no prefix, two source files one line over baseline), before any modularization work begins. The planned splits reduce the largest source modules but must be paired with an audit-output prefix fix and a deliberate rebaseline/shrink of the two source files. No file was split in this audit; the ledger above is the baseline.
