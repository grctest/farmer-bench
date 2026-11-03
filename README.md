# FarmBench

FarmBench is a long-horizon farming simulation benchmark for AI agents. The project is in early implementation; this first slice establishes the Bun/TypeScript toolchain and a deterministic clock/CLI smoke test. It is not yet a playable or scored farm simulation.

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
bun run run-smoke
```

The `smoke` command only verifies deterministic phase-clock and CLI plumbing. It does not call a model or simulate farm mechanics.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development conventions and the [changelog](CHANGELOG.md) for implementation progress.
