# Step 6 — Validation evidence

| Check | Command | Result | Label |
|---|---|---|---|
| Tests | `bun test` | NOT RUN — no `bun` | blocker |
| Coverage | `bun run test:coverage` | NOT RUN — no `bun` | blocker |
| Types | `bun run types` / `node_modules/.bin/tsc --noEmit` | canonical not run; `tsc --noEmit` exit 0 | runtime-probed + blocker |
| Graph | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| Lint | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings, 3 infos | runtime-probed |
| Symbol-reference scan | `grep -rl` over `tests/**` | 0 / 0 / 0 for `persistScoredRun`, `applyHarvestCompletion`, `invokeToolCore` | runtime-probed |

`lat.md/tests/tests.md` requires code mentions for spec leaves, so the new `crop-completion.test.ts` (0 `@lat:` comments) would fail a spec-mention audit if a leaf were added without a matching comment. No coverage percentage is claimed. [source-verified]
