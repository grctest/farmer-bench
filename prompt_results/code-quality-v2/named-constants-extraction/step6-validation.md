# Step 6 — Validation evidence

## Run (read-only)

| Command | Result |
|---|---|
| `./node_modules/.bin/lat check` | `All checks passed in 29.7s` (exit 0) |
| `./node_modules/.bin/tsc --noEmit` | exit 0, no output |
| `./node_modules/.bin/biome check src tests scripts` | exit 0 with 464 non-fatal warnings |
| AST comparison-literal scan (616 files) | 1,295 candidates; rule-bearing subset documented in step 1 |

## Not run (blockers)

`bun` is not installed (`command -v bun` → MISSING), so the prompt's requested `bun run types`, `bun run lint`, `bun run check` and `bun run reference:check` could not be executed. `tsc --noEmit` and `biome check` were run as read-only equivalents of the type and lint gates. `docs/reference/scripted-year-baseline.json` and `tests/golden/**` were **not** recomputed; no claim of unchanged golden/reference values is based on a runtime probe.

## Because nothing was extracted

The current tree is unchanged, so post-extraction validation is not possible in this analysis-only pass. The command ledger above is the baseline. A future implementation must run `bun run check`, `bun run reference:check`, `bun run golden` and `lat check` together, since an extraction that merely renames a literal should produce byte-identical reference artifacts.
