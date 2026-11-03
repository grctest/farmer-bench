# Contributing

FarmBench is an early-stage Bun/TypeScript project. The plans in `plans/` are the current source of truth for simulation and benchmark behavior.

## Development commands

- `bun install --frozen-lockfile` installs the locked dependencies.
- `bun run check` runs lint, type checks, architecture checks, and tests.
- `bun run run-smoke` checks CLI and deterministic clock plumbing; it is not a scored simulation.
- `bun run docs` generates TypeScript API documentation.

Format with Biome (`bunx biome check --write src tests scripts`). Add tests for behavior changes and keep deterministic golden vectors when changing serialized or random outputs.

## Architecture

Keep the simulation engine deterministic and independent of provider, filesystem, and network integrations. Settings are read only in `src/farmbench/settings.ts`; operator logs must not be exposed to the agent. Do not log provider credentials or persist them in run archives.

## Architecture decision records

Record significant technical choices as `docs/adr/NNNN-short-title.md`, using [the ADR template](docs/adr/0000-template.md). Include the problem, decision, and consequences; link relevant implementation plans and tests.
