# Agent tools

Agents act only through a phase-gated tool registry executed by transactional dispatcher sessions.

Tools are the sole mutation path for provider-driven runs. The registry declares what exists, the dispatcher decides what is allowed now, and observations decide what the agent sees. See [[simulation#Phase clock]] for phase budgets.

## Tool registry

One immutable catalog declares every tool, its phase, schema, and visibility.

[[src/farmbench/tools/registry.ts#TOOL_REGISTRY]] is built once from per-domain entries and sorted into canonical order. [[src/farmbench/tools/registry.ts#findTool]] resolves by name, [[src/farmbench/tools/registry.ts#availableToolsForState]] filters by phase and farm state, and [[src/farmbench/tools/registry.ts#providerVisibleTools]] hides gated placeholders from providers. [[src/farmbench/tools/registry.ts#exportToolSchemas]] projects the provider-facing schema view.

## Dispatcher sessions

Sessions carry mutable run context across rounds with idempotent, budgeted invocation.

[[src/farmbench/runner/dispatcher.ts#createSession]] binds a run, systems, capacity, horizon, and caches into a [[src/farmbench/runner/dispatcher.ts#ToolSession]]. [[src/farmbench/runner/dispatcher.ts#invokeTool]] enforces round budgets, bankruptcy gates, validation, idempotency, and transcript recording per call; the idempotency key combines an optional `callId` with a content hash of tool name, arguments, phase and round so a reused id with different arguments cannot replay a stale result. [[src/farmbench/runner/dispatcher.ts#invokeBatch]] runs multi-call rounds transactionally with rollback. Telemetry flows through [[src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry]].

## Observations

Compact agent views expose farm truth without leaking internal or operator-only state, including a `readiness` view for delegation and `pendingInputs` for undelivered orders.

A compact `readiness` view reports each employed hand's role, skill, fatigue and certifications alongside per-herd care-due reasons, so delegation and daily chores do not need hidden-state lookups; `pendingInputs` lists paid-but-undelivered input orders with their due day so agents do not plant before seed arrives.

[[src/farmbench/engine/observe.ts#buildObservation]] projects fields, herds, owner work capability when an injury is active, a 14-day payable/cash-runway view, work orders, alerts, deadlines, notices, postings, and the previous-day result into one [[src/farmbench/engine/observe.ts#Observation]]. Notice volume is capped, terminal work orders are filtered, proposed orders surface as `work_order` alerts naming `activate_work_order` with its machine and operator, and NAV follows the terminal-basis rule. The provider loop rebuilds this view per round and trims it to the discovered context window. A bounded `opportunities` list (up to four) comes from [[src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities]], the same catalog the `get_profit_levers` tool publishes; each entry carries `tool`, `label` and `requires` so a text-only agent can act on it. Deadlines also include state-backed contract, insurance, certification, lease and compliance dates on a 60-day horizon, while obligations and scheduled items stay within three days. Phase-lock rejections report `lockedUntilPhase` so an agent knows a 3-strike call lock clears at the next phase. A `paused_operator` order with reason `machine breakdown` surfaces an alert naming both `repair_machine` and `activate_work_order`, so a stalled operation has an explicit recovery path without changing the no-auto-resume rule.
