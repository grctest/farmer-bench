# FarmBench Runtime

This directory contains the shipped TypeScript runtime for FarmBench: a local Bun CLI, deterministic simulation engine, validated catalogs, agent-facing tools, model adapters, and run persistence. It is an in-process application, not a server.

## Files

| File                         | Purpose                                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [cli.ts](./cli.ts)           | Parses and executes operator commands for catalog checks, smoke runs, benchmark runs, archives, reports, and related workflows. |
| [index.ts](./index.ts)       | Re-exports the supported programmatic API for consumers.                                                                        |
| [logging.ts](./logging.ts)   | Emits structured application logs under configured levels and redaction rules.                                                  |
| [settings.ts](./settings.ts) | Resolves and validates environment-backed runtime settings.                                                                     |
| [version.ts](./version.ts)   | Supplies the package version used by runtime metadata and the CLI.                                                              |

## Modules

| Folder                                  | Responsibility                                                                    |
| --------------------------------------- | --------------------------------------------------------------------------------- |
| [catalog/](./catalog/README.md)         | Runtime schemas, loaders, cross-catalog validation, and shipped reference data.   |
| [core/](./core/README.md)               | Deterministic IDs, numbers, units, errors, calendar, hashing, and RNG primitives. |
| [engine/](./engine/README.md)           | Farm state, domain rules, deterministic ticks, scheduling, and scoring.           |
| [persistence/](./persistence/README.md) | SQLite run records, managed run directories, manifests, and portable archives.    |
| [providers/](./providers/README.md)     | Provider-neutral request types and mock, Ollama, and OpenRouter adapters.         |
| [runner/](./runner/README.md)           | Tool/provider dispatch, scripted execution, and result records.                   |
| [tools/](./tools/README.md)             | Canonical agent-facing tool registry and domain handlers.                         |

## Implementation status and plan alignment

The runtime has working catalog validation, deterministic engine primitives and systems, tool definitions, SQLite persistence, archive handling, and provider adapters. These components are not yet a complete AI benchmark workflow: `farmbench run` defaults to a no-op simulation, while its optional `scripted_farm_year` driver exercises a limited crop-and-layer horizon through public tools. Neither path performs model inference or constitutes an AI evaluation.

The architecture and boundaries are described in [Plan 12](../../plans/12-architecture.md). [Plan 17](../../plans/17-implementation-spec.md) defines implementation contracts, [Plan 18](../../plans/18-programming-todo-plan.md) tracks acceptance evidence and remaining work, and [Plan 24](../../plans/24-canonical-spec.md) is authoritative for frozen engine behavior.
