# Step 6 — Validation evidence

## Run (read-only)

| Command | Result |
|---|---|
| `./node_modules/.bin/lat check` | `All checks passed in 29.7s` (exit 0) |
| `./node_modules/.bin/tsc --noEmit` | exit 0, no output |
| `./node_modules/.bin/biome check src tests scripts` | exit 0 with 464 non-fatal warnings |
| AST reimplementation of `scripts/check-function-length.ts` | **12 violations >800 lines**; gate would exit 1 |

## Not run

`bun run function-size`, `bun run check`, `bun run golden`, `bun run reference:check`, `bun test` — `bun` is not installed. The 12-violation result is a source-verified static measurement using the gate's own rule (`node.getStart()`/`node.getEnd()` line span, `MAX_FUNCTION_LINES = 800`, empty exception maps) over 616 files; it is not a runtime probe of `bun run function-size`.

`tests/golden/noop-run-hashes-*.json` and `docs/reference/scripted-year-baseline.json` were not recomputed, so no claim about their post-refactor values is made. The requirement that they stay unchanged is recorded in [step-4-preserve-order-and-draws.md](step-4-preserve-order-and-draws.md).

## Interpretation

The current tree is red on the function-size rule even though `lat check`, `tsc` and Biome pass. Size gates are independent of those validators (`lat.md/testing.md#Architecture and size gates`), so a green graph/type result must not be read as evidence that the refactor work is complete. No extraction was applied here; the command ledger is the baseline for the future implementation pass.
