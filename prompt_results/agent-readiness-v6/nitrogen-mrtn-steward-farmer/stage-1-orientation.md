# Stage 1 — Orientation (nitrogen-MRTN steward farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Soil N/P/K, nitrate vs total N, pH/lime, mineralization/denitrification and credit-relevant history are distinguishable through read tools before choosing a rate.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_field_status` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| `get_soil_status` / `get_soil_report` (`*`) | `observability.ts` / `observe.ts#observeToolEntries` | source-verified |
| `get_nutrient_status` / `get_nitrogen_balance` (`*`) | `observability.ts#observabilityToolEntries` | source-verified |
| Soil math | `soil.ts#nutrientSufficiency/#dailyNitrogenMineralizationKgHa/#dailyDenitrificationLossKgHa/#nutrientMassBalance` | source-verified |
| Dispatcher/schema gates | `registry.ts#TOOL_REGISTRY/*`; `tool-validation.ts#validateToolArgs`; `dispatcher.ts#invokeTool` | source-verified |

## Complete trace

- **Public tool/action & schema:** four read tools, `phase:'*'`, single-registered, provider-visible.
- **Registration & availability:** `observability.ts#observabilityToolEntries` / `observe.ts#observeToolEntries`; no phase lock.
- **Handler:** read state soil/nutrient fields; no mutation.
- **Engine mutation:** none.
- **Scheduler/Night caller:** mineralization/denitrification advanced by Night soil systems.
- **Persisted state/invariants:** pool balances persist; `assertStateInvariants` checks non-negative pools.
- **Observation/alert:** `buildObservation` surfaces nutrient status and enabling tools.
- **Ledger/NAV settlement:** none (read-only).
- **Exact source symbols:** `soil.ts#nutrientSufficiency/#nutrientMassBalance`, `observability.ts#observabilityToolEntries`, `observe.ts#observeToolEntries`.

**No finding.** Nitrate/total-N and credit history are distinguishable in current source.
