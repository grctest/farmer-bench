# Operator Guide: Providers, Seasons and Human Play

## Environment

- `FARMBENCH_DATA_DIR` — absolute local data root for runs, results and reports.
- `OPENROUTER_API_KEY` — read from the environment or an OS secret store; never
  pass it on the command line or write it to a bundle.
- `FARMBENCH_OLLAMA_BASE_URL` — local Ollama endpoint (default
  `http://localhost:11434`).
- `FARMBENCH_MAX_PARALLEL_RUNS` — concurrency cap for independent attempts.

## Provider preflight

Before a scored run, call the preflight helper with the selected adapter/model.
It checks credentials, model listing, advertised context window, effective
Ollama context metadata and tool-schema compatibility. Unknown context values
are recorded as warnings; missing models, undersized windows and malformed tool
calls fail before the season starts.

## Season run

1. Commit the secret seed set with `commitSeasonSeedSet`.
2. Expand the matrix with `planSeasonAttempts`.
3. Resolve one adapter per model key and call `orchestrateSeason`.
4. Persist the returned attempt manifests with `writeSeasonManifest`.
5. Build `buildSeasonReport` for the leaderboard plus per-model token, cost,
   latency and failure totals.
6. Archive failed attempts; never resume or retry them.

Provider and agent failures are scored at their stop-point NAV. Only an operator
harness error may receive a same-seed replacement attempt.

## Human play

```bash
bun run play --seed human-1
```

The play loop uses the same registered tools and engine as model runs. Commands:
`brief`, `tools`, `call <json>`, `phase`, `day`, `help`, `quit`. Human curriculum
attempts are auto-graded by `runCurriculumAttempt`; human baseline cohorts are
published through `buildHumanBaselineReport` on a separate board.

## Release and security

- `bun run scripts/check-security.ts` — dependency, secret and redaction audit.
- `bun run scripts/release-check.ts` — metadata, required scripts and changelog.
- `bun run release` — local dry-run gate; writes `dist/release.json` without
  publishing.

The multi-model pilot (M10-10) and external domain review (M13-10) remain
operator-authorized gates and are not run automatically.
