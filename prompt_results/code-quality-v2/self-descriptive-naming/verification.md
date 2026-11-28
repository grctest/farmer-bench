# Verification ledger — self-descriptive naming

All commands read-only, run 2026-11-28.

| # | Command / method | Outcome | Evidence label |
|---|---|---|---|
| 1 | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| 2 | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings, 3 infos | runtime-probed |
| 3 | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| 4 | `lat_check` tool | "Check failed"; CLI authoritative | runtime-probed |
| 5 | `command -v bun` | not found | runtime-probed |
| 6 | `bun run types/lint/check`, golden, reference:check | NOT RUN | blocker |
| 7 | Direct source read of N-01…N-04 | all four reproduce | source-verified |
| 8 | Direct source read of 6 effect/predicate functions | all well named; do not rename | source-verified |
| 9 | `api-manifest.json`, `lat.md/code-quality-improvements.md:50` | public renames recorded as not applied | committed-artifact |

No file was edited outside `prompt_results/code-quality-v2/self-descriptive-naming/`. Fixed seed `--seed 1`; no live model provider invoked.
