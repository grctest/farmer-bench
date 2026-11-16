# Agent tools

Agents act only through a phase-gated tool registry executed by transactional dispatcher sessions.

Tools are the sole mutation path for provider-driven runs. The registry declares what exists, the dispatcher decides what is allowed now, and observations decide what the agent sees. See [[simulation#Phase clock]] for phase budgets.

## Tool registry

One immutable catalog declares every tool, its phase, schema, and visibility.

[[src/farmbench/tools/registry.ts#TOOL_REGISTRY]] is built once from per-domain entries and sorted into canonical order. [[src/farmbench/tools/registry.ts#findTool]] resolves by name, [[src/farmbench/tools/registry.ts#availableToolsForState]] filters by phase and farm state, and [[src/farmbench/tools/registry.ts#providerVisibleTools]] hides gated placeholders from providers. [[src/farmbench/tools/registry.ts#exportToolSchemas]] projects the provider-facing schema view.

## Dispatcher sessions

Sessions carry mutable run context across rounds with idempotent, budgeted invocation.

[[src/farmbench/runner/dispatcher.ts#createSession]] binds a run, systems, capacity, horizon, and caches into a [[src/farmbench/runner/dispatcher.ts#ToolSession]]. [[src/farmbench/runner/dispatcher.ts#invokeTool]] enforces round budgets, bankruptcy gates, validation, idempotency, and transcript recording per call. [[src/farmbench/runner/dispatcher.ts#invokeBatch]] runs multi-call rounds transactionally with rollback. Telemetry flows through [[src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry]].

## Observations

Compact agent views expose farm truth without leaking internal or operator-only state.

[[src/farmbench/engine/observe.ts#buildObservation]] projects fields, herds, work orders, alerts, deadlines, notices, postings, and the previous-day result into one [[src/farmbench/engine/observe.ts#Observation]]. Notice volume is capped, terminal work orders are filtered, and NAV follows the terminal-basis rule. The provider loop rebuilds this view per round and trims it to the discovered context window.
