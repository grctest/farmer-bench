# FarmBench Runtime

This directory contains the shipped TypeScript runtime for FarmBench: a local Bun CLI, deterministic simulation engine, validated catalogs, agent-facing tools, model adapters, and run persistence. It is an in-process application, not a server.

## Files

| File                                   | Purpose                                                                                                                                                                                |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [cli.ts](./cli.ts)                     | Parses and executes operator commands for catalog checks, smoke runs, benchmark runs, play sessions, models/season/human-baseline ops, archives, verification, timelines, and reports. |
| [index.ts](./index.ts)                 | Re-exports the supported programmatic API for consumers.                                                                                                                               |
| [public-engine.ts](./public-engine.ts) | Re-exports the engine surface of the public API (barrel consumed by `index.ts`).                                                                                                       |
| [logging.ts](./logging.ts)             | Emits structured application logs under configured levels and redaction rules.                                                                                                         |
| [settings.ts](./settings.ts)           | Resolves and validates environment-backed runtime settings.                                                                                                                            |
| [version.ts](./version.ts)             | Supplies the package version used by runtime metadata and the CLI.                                                                                                                     |

## Modules

| Folder                                  | Responsibility                                                                                                                                                                                |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [catalog/](./catalog/README.md)         | Runtime schemas, loaders, cross-catalog validation, and shipped reference data.                                                                                                               |
| [core/](./core/README.md)               | Deterministic IDs, numbers, units, errors, calendar, hashing, and RNG primitives.                                                                                                             |
| [engine/](./engine/README.md)           | Farm state, domain rules, deterministic ticks, scheduling, and scoring.                                                                                                                       |
| [persistence/](./persistence/README.md) | SQLite run records, managed run directories, manifests, and portable archives.                                                                                                                |
| [providers/](./providers/README.md)     | Provider-neutral request types plus mock, scripted, Ollama, and OpenRouter adapters.                                                                                                          |
| [runner/](./runner/README.md)           | Tool/provider dispatch, lifecycle drivers, scenarios, difficulty/observability/perturbation, conduct/personas, replay/timeline, and result records.                                           |
| [season/](./season/README.md)           | Shared-seed season orchestration, attempt manifests, leaderboards, and human-baseline reports.                                                                                                |
| [tools/](./tools/README.md)             | Canonical agent-facing tool registry and domain handlers.                                                                                                                                     |
| `validity/`                             | Publication-validity checks: calibration bands, V1–V9 gates, exploit/baseline/counterfactual evidence, and methodology/nightly/performance harnesses (see source headers in `validity/*.ts`). |

## Implementation status and plan alignment

The runtime is a complete model-evaluation workflow: `farmbench season` performs preflighted model inference, persists managed runs and transcripts, seals provenance, archives artifacts, and publishes ranked reports. `farmbench run` remains the deterministic local driver path (no model inference), while the season path is the AI benchmark surface.

The architecture and boundaries are described in [Plan 12](../../plans/12-architecture.md). [Plan 17](../../plans/17-implementation-spec.md) defines implementation contracts, [Plan 18](../../plans/18-programming-todo-plan.md) tracks acceptance evidence and remaining work, and [Plan 24](../../plans/24-canonical-spec.md) is authoritative for frozen engine behavior.
