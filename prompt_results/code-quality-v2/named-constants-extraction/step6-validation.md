# Step 6 — Validation evidence

| Check | Command | Result | Label |
|---|---|---|---|
| Types | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| Lint/format | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings, 3 infos | runtime-probed |
| Graph | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| Aggregate | `bun run check`, `bun run reference:check` | NOT RUN — no `bun` | blocker |

Value invariance for the one landed extraction (`catalog/crops.ts`) is source-verified: the literal `365` was replaced by the identically valued owner constant, and the error message uses `String(DAYS_PER_CROP_YEAR)` so its observable text is unchanged. No golden hash or reference-year result was recomputed; the canonical gate could not run. [source-verified]
