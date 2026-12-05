# 97 Stage 1 — Orientation

Seed `1` / single ruleset / canonical opening farm / 365d. Runtime not re-probed; claims **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `get_value_added_status` (phase `*`, readOnly) + `get_postharvest_status` registered once via `valueAddedToolEntries`/`cropAnimalExpansionToolEntries` in `src/farmbench/tools/registry.ts:161,194`; `TOOL_REGISTRY` uniqueness asserted at construction (:640-650); `providerVisibleTools` = non-placeholder (:771-773) |
| Reachable | Pass | `availableToolsForState` phase/domain filter only (:745-764); status tools phase `*` |
| Executed | Pass (read) | Handlers read `state.extendedSystems?.valueAdded` directly (`src/farmbench/tools/registry/value-added-processing.ts:159-205`) |
| Effective | Partial | Finished lots show register price + expected revenue, but no per-line **remaining daily capacity**; agent must reconstruct from `batches[].processedKg/producedDay` (VA-10) |
| Observable/recoverable | Partial | Spoiled lots carry `enablingTool: 'dispose_expired_finished_good'` (:182-187); no capacity-exhausted enabling hint on the status tool |
| Settled/durable | n/a (read) | — |
| Repeatable | Pass | Read-only, idempotent |

Trace: registry `TOOL_REGISTRY` (`registry.ts:584`) → `exportToolSchemas` (:837) → dispatcher `invokeTool` (`src/farmbench/runner/dispatcher.ts:1600-1601`) → handler `get_value_added_status` → reads `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`, batches. `get_observation`/`get_profit_levers`/`get_upcoming_obligations` are generic (lat `tools.md`, `finance.md` obligations wall); no flower-specific lever was verified, and none is claimed here.

Finding: VA-10 (capacity not disclosed on value-added status).
