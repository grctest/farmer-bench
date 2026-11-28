# Step 6 — Validation evidence

| Check | Command | Result | Label |
|---|---|---|---|
| Function-size gate | Faithful reimplementation of `scripts/check-function-length.ts` | **12 violations > 800 lines**; gate would exit 1 | runtime-probed (reimplementation) |
| Aggregate | `bun run check` | NOT RUN — no `bun` | blocker |
| Golden | `bun test tests/golden` | NOT RUN — no `bun` | blocker |
| Reference year | `bun run reference:check` | NOT RUN — no `bun` | blocker |
| Graph | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| Types | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| Lint | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings, 3 infos | runtime-probed |

`lat.md/code-quality-improvements.md:33,50` independently records the size-gate failure and the deferred splits [committed-artifact]. No behavior-change measurement is claimed: no code was edited and the canonical gates could not run. [source-verified]
