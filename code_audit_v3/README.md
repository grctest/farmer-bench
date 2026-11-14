# FarmBench Code Audit v3

Deep static audit of `src/farmbench` focused on benchmark validity, technical
debt, correctness, performance, and robustness. Planning, todo, and prior
audit documents were deliberately not consulted.

Start with [summary.md](./summary.md) for the executive assessment and
prioritized remediation order.

| Document | Contents |
|---|---|
| [summary.md](./summary.md) | Scope, severity legend, top findings, ROI sequencing |
| [code_smells.md](./code_smells.md) | SOLID/DRY/KISS, duplication, giant functions, naming, layering |
| [benchmark_improvements.md](./benchmark_improvements.md) | Execution flow, persistence, measurement accuracy, data collection, statistics |
| [integration_gaps.md](./integration_gaps.md) | Implemented-but-unwired features and concrete wiring points |
| [best_practices.md](./best_practices.md) | TypeScript/API/module practices and existing strengths |
| [performance_concurrency.md](./performance_concurrency.md) | Hot paths, memory growth, snapshots, async/parallel execution |
| [error_handling.md](./error_handling.md) | Failure containment, silent errors, edge cases, artifact integrity |

Severity is defined in [summary.md](./summary.md#severity-legend). All code
references use `path:line` relative to the repository root.
