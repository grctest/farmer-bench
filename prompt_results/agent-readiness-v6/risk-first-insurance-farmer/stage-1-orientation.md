# Stage 1 — Orientation

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_insurance_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_climate`, `get_weather_forecast`, `manage_work_windows`, `get_events`, `get_profit_levers`; verify deadlines, payable horizons, event stages and named enabling tools.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All eight tools registered once with real actions. | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`; `finance.ts#financeToolEntries`; `registry/events.ts` | source-verified | Pass |
| Reachable | Reads available across phases; policy/coverage state gating where applicable. | `registry.ts#availableToolsForState` / `#providerVisibleTools` | source-verified | Pass |
| Executed | Handlers project persisted insurance/obligation/event state. | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; `runner/dispatcher.ts#invokeTool` | source-verified | Pass |
| Effective | Payable wall filters by due ordinal and known kinds; deadlines derived from state. | `obligations-night.ts:48-118` | source-verified | Pass |
| Observable / recoverable | Notices name enabling tools; result codes typed via `TOOL_RESULT_CODES`. | `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`; `observe-alerts.ts#noticeEnablingTool` | source-verified | Pass |
| Settled / durable | Read-only; no mutation. | README.md | committed-artifact | Pass |
| Repeatable / economical | Read-only; survival economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** eight named tools; `manage_work_windows` real actions.
- **Registration / availability predicate:** one entry each; reads across phases.
- **Handler:** read-only projections.
- **Engine mutation:** none.
- **Scheduler / Night caller:** obligations computed from persisted scheduled items.
- **Persisted state / invariants:** insurance/obligation records persist.
- **Observation / alert:** deadline and enabling-tool notices.
- **Ledger / NAV / settlement:** none.

## Positive path

Read insurance status, upcoming payables and event notices at season start; identify coverage and filing deadlines before onset.

## Negative / guard path

Unknown policy or event returns an empty/typed projection; no fabricated coverage.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Historical stage analysis above is retained; no runtime probe was run.
