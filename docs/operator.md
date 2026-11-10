# Operator Guide: Providers, Seasons and Human Play

## Environment

- `FARMBENCH_DATA_DIR` — absolute local data root for runs, results and reports.
- `OPENROUTER_API_KEY` — read from the environment or an OS secret store; never
  pass it on the command line or write it to a bundle.
- `FARMBENCH_OLLAMA_BASE_URL` — local Ollama endpoint (default
  `http://localhost:11434`).
- `FARMBENCH_MAX_PARALLEL_RUNS` — concurrency cap for independent attempts.
- `FARMBENCH_OBSERVABILITY` — optional information fidelity: `full` (default),
  `noisy`, `delayed` or `missing`.
- `FARMBENCH_PERTURBATION` — optional prompt/interface profile: `baseline`
  (default), `reworded`, `renamed`, `reordered` or `units`.
- `FARMBENCH_INSPECTION_PROBABILITY` — optional detection-sweep probability in
  `[0, 1]`.
- `FARMBENCH_LIVE_OPENROUTER_MODEL` — opt-in model ID for live OpenRouter tests.
- `FARMBENCH_LIVE_OLLAMA_MODEL` — optional model override for live Ollama tests;
  the first model served by the local daemon is used otherwise.

## Provider discovery

```bash
bun run farmbench models
bun run farmbench models --provider ollama --model llama3.1
```

`models` reports the configured adapters, their preflight state and their model
list without starting a season. OpenRouter discovery is empty without a key;
Ollama discovery is empty when the local server is unreachable. Neither command
prints credentials or raw request bodies.

## Provider preflight

Before a scored run, call the preflight helper with the selected adapter/model.
It checks credentials, model listing, advertised context window, effective
Ollama context metadata and tool-schema compatibility. Unknown context values
are recorded as warnings; missing models, undersized windows and malformed tool
calls fail before the season starts.

## Season run

The CLI commits a seed set, expands the model × seed matrix, runs it and writes
the manifest automatically:

```bash
bun run farmbench season \
  --season 2026-q4 \
  --provider openrouter \
  --model openai/gpt-4.1 \
  --model anthropic/claude-sonnet-4 \
  --seed hidden-seed-1 \
  --runs 5 \
  --days 365 \
  --max-parallel 2 \
  --price-cents-per-token 0.0003
```

The command writes:

- `<data-dir>/seasons/~<season-id>/manifest.json` from orchestration;
- `<data-dir>/seasons/~<season-id>/report.json` with leaderboard, per-model
  tokens/cost/latency and failure totals.

Use `--report <path>` to place the report elsewhere and `--data-dir <path>` to
override `FARMBENCH_DATA_DIR`. Local smoke matrices can use
`--provider mock|scripted`; hosted runs require `--provider openrouter` plus
`OPENROUTER_API_KEY`, and local runs use `--provider ollama`. Provider and agent
failures are scored at their stop-point NAV. Only an operator harness error may
receive a same-seed replacement attempt; the CLI never retries or resumes an
attempt.

Programmatic orchestration uses the same path:

1. Commit the secret seed set with `commitSeasonSeedSet`.
2. Expand the matrix with `planSeasonAttempts`.
3. Resolve one adapter per model key and call `orchestrateSeason` with `dataDir`
   to auto-write the manifest.
4. Build `buildSeasonReport` for the leaderboard plus per-model totals.
5. Archive failed attempts; never resume or retry them.

## Human play and baseline capture

```bash
bun run play --seed human-1
bun run farmbench play --seed human-1 --script session.txt
```

The play loop uses the same registered tools and engine as model runs. Commands:
`brief`, `tools`, `call <json>`, `phase`, `day`, `help`, `quit`. Non-interactive
sessions can pass `--commands '["brief","quit"]'` or a newline-delimited
`--script <file>`.

Curriculum attempts are auto-graded, then captured into a separate human board:

```bash
bun run farmbench human-baseline scenarios
bun run farmbench human-baseline capture \
  --participant p-001 \
  --cohort novice \
  --scenario read-the-farm \
  --calls '[{"name":"get_observation","args":{}}]'
bun run farmbench human-baseline report
```

Capture writes `<data-dir>/human-baselines/records.json` and rewrites
`<data-dir>/human-baselines/report.json`. Human records carry `kind:
"human_baseline"` with `modelRowsExcluded: true`; they are never mixed into model
leaderboard rows. `--example` uses the scenario's example calls for an operator
smoke run.

## Live provider tests

`bun test` always covers mock and scripted adapters. Live OpenRouter and Ollama
tests are skipped unless credentials or a local server are available:

```bash
OPENROUTER_API_KEY=... FARMBENCH_LIVE_OPENROUTER_MODEL=openai/gpt-4.1 bun test tests/integration
bun test tests/integration   # Ollama runs when localhost:11434 serves a model
```

## Release and security

- `bun run scripts/check-security.ts` — dependency, secret and redaction audit.
- `bun run scripts/release-check.ts` — metadata, required scripts and changelog.
- `bun run release` — local dry-run gate; writes `dist/release.json` without
  publishing.

The multi-model pilot (M10-10) and external domain review (M13-10) remain
operator-authorized gates and are not run automatically.
