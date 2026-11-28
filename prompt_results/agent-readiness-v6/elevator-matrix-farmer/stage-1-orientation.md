# Stage 1 — Orientation (elevator-matrix farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Lot moisture/grade, buyer alternatives, net revenue, queue state, freight and next enabling tools are visible before hauling.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_elevator_matrix` (`*`) | `logistics.ts#get_elevator_matrix:757` | source-verified |
| `get_storage_status` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_field_status` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_inventory` (`*`) | `observe.ts#observeToolEntries` | source-verified |
| `get_profit_levers` (`*`) | `profit-levers.ts` | source-verified |
| Dispatcher/schema gates | `registry.ts#TOOL_REGISTRY/*`; `tool-validation.ts#validateToolArgs`; `dispatcher.ts#invokeTool` | source-verified |

## Complete trace

- **Public tool/action & schema:** five read tools, `phase:'*'`, single-registered provider-visible.
- **Registration & availability:** owners listed above; no phase lock.
- **Handler:** read-only; `get_elevator_matrix` calls internal `rankHaulDestinations` (`logistics.ts:798`) and engine alternatives (`elevator.ts:585`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a for reads.
- **Persisted state/invariants:** reads lots, storage, fields; no write.
- **Observation/alert:** `buildObservation` surfaces queue/freight and enabling tools.
- **Ledger/NAV settlement:** none (read-only).
- **Exact source symbols:** `logistics.ts#get_elevator_matrix`, `elevator.ts#elevatorBuyerAlternatives`, `observability.ts#observabilityToolEntries`.

**No finding.** Note the prompt's doc map cites `tool-catalog.md` sections; registrations are source-verified as above.
