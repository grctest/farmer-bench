# Stage 1 — Orientation (flower value-added)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, `get_upcoming_obligations`: can the agent see raw/finished lots, line ids, daily capacity, shelf life, spoilage, prices, and the next enabling tool?

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries:17` (`get_value_added_status:80`); `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` (`get_postharvest_status`); `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:16`; `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` (`get_upcoming_obligations`) | source-verified | Read tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802` | source-verified | Provider-visible. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Read path. |
| Handler | `src/farmbench/tools/registry/value-added-processing.ts:80`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Status publishes static line profiles and `redirect: ['sell_direct']`. |
| Engine mutation | none (read-only) | source-verified | — |
| Scheduler / Night caller | not applicable | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:863` | source-verified | Line/batch bounds. |
| Observation | `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts:1412`, `#postharvestAlerts:1448` | source-verified | Spoilage/expiry alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78` | source-verified | No flower finished-good NAV line. |
| Line profiles | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:38-140` | source-verified | Cheese/butter/canning/freezing/curing only. |

## Positive path

Orientation is live: `get_value_added_status:80` publishes the static `PROCESSING_LINES` profiles with daily capacity, yield ratio, shelf life and grade, plus a `redirect: ['sell_direct']` hint; `valueAddedAlerts:1412` and `postharvestAlerts:1448` publish expiry/spoilage; `get_upcoming_obligations` shows the payable wall. A generic value-added agent can orient.

## Negative / guard path

No flower product is discoverable: `PROCESSING_LINES:38-140` lists only food lines, `valueAddedToolEntries:17` has no flower lever, and `buildObservation:2280` has no bouquet/wreath/dried opportunity. There is no flower finished-good price to display, so the agent cannot learn the strategy before harvesting stems.

## Findings

- **FV-02 (Critical):** no bouquet/wreath/dried profiles — see [findings-and-fixes.md](findings-and-fixes.md).
- **FV-07 (Medium):** no flower raw/finished line or price in status/levers.
