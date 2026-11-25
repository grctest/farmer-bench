# FarmBench

FarmBench is a long-horizon farming simulation benchmark for AI agents. The repository contains deterministic core primitives, validated catalogs, a farm state model, phase-based simulation systems, work orders, a tool dispatcher, SQLite run storage, and provider adapters. The published 365-day reference result (`docs/reference/scripted-year-baseline.json`) shows the shipped scripted driver profitable on seed 3 and unprofitable on seeds 1–2 (seeds 1–3: −2,095,172 / −3,531,137 / +1,315,119 cents); the published `profitable` flags are checked against recomputed profit, so false profitability claims fail closed. `bun run reference:check` re-verifies the committed NAVs, lot counts, profitability flags and hashes on every `check`. FarmBench is still a partial benchmark: the scripted driver is a deterministic regression driver, not a general agent evaluation or a complete playability proof.

`farmbench run` defaults to advancing a no-op run through the dispatcher for one 365-day year. `farmbench run --driver scripted_farm_year` runs the existing deterministic crop-and-layer script through public tools and reports its score. This scripted driver is a partial lifecycle test—not the full canonical `survivalist` driver, a completed benchmark, or an AI evaluation. A reproducible 365-day result for fixed seeds is published in `docs/reference/scripted-year-baseline.json` (`bun run reference:year` regenerates it); it is reproducibility evidence with profitability flags checked against recomputed profit, not an AI-evaluation result. The separate `smoke` command only checks CLI and phase-clock plumbing. `farmbench run --driver ai --provider <id> --model <key>` delegates a one-attempt model season to `farmbench season`; the deterministic drivers stay provider-free.

The engine now has an initial catalog-backed seasonal crop lifecycle through the public planting and harvest tools. Its crop quality and yield factors are intentionally partial and uncalibrated; the no-op CLI run does not exercise this lifecycle.

Implementation status and acceptance gates are tracked in the [programming plan](plans/18-programming-todo-plan.md); [canonical-spec.md](plans/24-canonical-spec.md) is authoritative for engine behavior. See the [planning index](plans/README.md) for the design and evaluation protocol.

## Rulesets

- `standard` (default): legacy whole-field/herd behavior. This is the leaderboard default until an explicit promotion vote; see [docs/rulesets.md](docs/rulesets.md).
- `realism_v1` (opt-in): sub-field spatial truth (up to 6 zones/field + 1 m grid reference) and cohort/individual livestock detail, gated behind `--ruleset realism_v1` (with `--cellM 1|5|10` and `--livestock-detail herd|cohort|individual` overrides). `standard` runs are bit-identical with or without the realism code present: absent zone/grid/cohort keys are legacy-identical by contract (`realism/contracts.md`). Never mix rulesets on one leaderboard.

## Requirements

- Bun 1.3.14 (the pinned version in `package.json`)

## Configuration

FarmBench reads configuration from environment variables through its validated settings module:

| Variable | Default |
|---|---|
| `FARMBENCH_DATA_DIR` | Platform user data directory |
| `FARMBENCH_SEED_MODE` | `random` |
| `FARMBENCH_LOG_LEVEL` | `info` |
| `OPENROUTER_API_KEY` | Unset; required only for OpenRouter inference |
| `FARMBENCH_OLLAMA_BASE_URL` | `http://localhost:11434` |
| `FARMBENCH_MAX_PARALLEL_RUNS` | `1` |

Settings validate the data directory, seed mode, logging level, provider configuration, and run concurrency. Structured logging redacts configured provider credentials. The persistence layer provides managed run directories and exclusive writer locks; the current no-op `run` CLI command does not create a scored run archive.

## Development

```sh
bun install --frozen-lockfile
bun run check
bun run farmbench --help
bun run farmbench catalog check
bun run farmbench smoke --seed 1
bun run farmbench run --seed 1
bun run farmbench run --driver scripted_farm_year --seed 1
bun run farmbench run --driver scripted_farm_year --seed 1 --years 2
```

`bun run check` runs the full gate chain defined in `package.json#scripts.check`: lint, file/function-size, types, architecture, orphan/unused-export/floating-promise/cycle checks, catalog validation, realities and checklist audits, security, methodology, API and release checks, the reference-year check, and tests. These commands do not invoke model providers. `farmbench catalog check` validates catalog cross-references and prints the content hash. The `noop_loop` and `scripted_farm_year` `farmbench run` drivers are deterministic simulation/regression tools, not AI evaluations. `farmbench season` runs committed model seasons and `farmbench run --driver ai` delegates a single attempt to it, but provider adapters are not yet integrated into a complete N×M evaluation workflow. Do not run live model evaluations without explicit operator authorization.

When changing `tests/golden/**`, include the commit trailer `Golden-Update: true` and add an Unreleased `CHANGELOG.md` bullet stating the comparability impact, for example `Comparability: unchanged`. The golden update gate checks both requirements on pull requests.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development conventions, the [ADR template](docs/adr/0000-template.md) for design decisions, and the [changelog](CHANGELOG.md) for recent changes.
