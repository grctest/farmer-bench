# Step 6 — Validation evidence

| Check | Command | Result | Label |
|---|---|---|---|
| Types | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| Lint/format | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings (many "consider renaming this variable" suggestions), 3 infos | runtime-probed |
| Graph | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| Aggregate | `bun run check` | NOT RUN — no `bun` | blocker |
| Golden / reference-year | `bun test tests/golden`, `bun run reference:check` | NOT RUN — no `bun`; artifacts inspected only | blocker / committed-artifact |

Behavior invariance is argued structurally: the four proposals are parameter/local renames with no value, key-order or export change, so golden hashes and the reference year cannot move. No measurement is claimed because the canonical gates could not run. [source-verified]
