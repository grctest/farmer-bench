# FarmBench

FarmBench is a long-horizon farming simulation benchmark for AI agents. The project is in early implementation: the Bun/TypeScript toolchain, deterministic core primitives (units, money, RNG, canonical hashing), the CLI smoke command, validated settings, and the crop/calendar/product/equipment/parcel catalogs are in place. The state model, simulation systems, tool surface, and model evaluation loop are not implemented yet, so it is not yet a playable or scored farm simulation.

## Requirements

- Bun 1.3.14 or newer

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

Operator logs are JSON Lines on stderr and redact configured provider credentials. Run data is stored under the data directory in provider/model/run-specific folders; an exclusive `run.lock` prevents concurrent writers. If a process is terminated before releasing its lock, remove that run's stale lock file only after confirming the process is no longer active.

## Development

```sh
bun install
bun run check
bun run farmbench --help
bun run catalog
bun run run-smoke
```

`bun run catalog` loads every catalog, validates cross-references, and prints the canonical content hash. The `smoke` command only verifies deterministic phase-clock and CLI plumbing. Neither calls a model or simulates farm mechanics.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development conventions and the [changelog](CHANGELOG.md) for implementation progress.
