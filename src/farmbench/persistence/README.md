# Run Persistence

This folder owns durable run records and filesystem artifacts. SQLite is the authoritative per-run store; manifests and archives provide versioned metadata, integrity checks, and portable transfer without re-running a simulation.

State manifests record the explicit run-mode provenance (`rulesetId`,
`difficulty`, `observabilityLevel`, `perturbationProfile`) derived from the
opening state's optional `runConfig` seam. Legacy manifests that omit these
fields still verify; when present they are checked alongside the state and
catalog hashes.

| File                                   | Implemented feature                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| [archive.ts](./archive.ts)             | Creates and validates portable archives with path and content integrity checks. |
| [run-directory.ts](./run-directory.ts) | Resolves managed run paths, creates directories, and manages writer locks.      |
| [run-manager.ts](./run-manager.ts)     | Coordinates run creation, inspection, finalization, and archive lifecycle.      |
| [run-manifest.ts](./run-manifest.ts)   | Reads and writes versioned manifests for run metadata and artifacts.            |
| [run-store.ts](./run-store.ts)         | Stores run state and history in SQLite and applies forward schema migrations.   |

## Plan alignment and progress

This implements [Plan 12 §§5 and 7](../../../plans/12-architecture.md) and [Plan 17 §7](../../../plans/17-implementation-spec.md), primarily M3 with archive/report work in M9 of [Plan 18](../../../plans/18-programming-todo-plan.md). The tracker records transactional phase persistence, migrations, read-only inspection, and archive-integrity paths as tested; full replay inspection and some reporting/orchestration remain partial. The current no-op CLI run does not yet create a complete scored evaluation archive.
