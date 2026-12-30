# Gate 6 — Observable and actionable

- **Verdict: Partially functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** does new-year observation disclose carried cause, severity, ids, deadline and enabling tool?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `get_observation`, `get_notices`, `get_soil_report`, `get_field_status`, `get_perennial_status`, `get_upcoming_obligations`, `get_market_standing`, `get_livestock_movements`, `get_herd_status`; all `*` phase read tools. |
| Registration / availability | `tools/registry/observe.ts` (`get_observation`, `get_notices`, `get_soil_report`), `tools/registry/observability.ts` (`get_field_status`), `tools/registry/perennial-blocks.ts` (`get_perennial_status`), `tools/registry/finance.ts` (`get_upcoming_obligations`). |
| Handler | `engine/observe.ts#buildObservation` → `engine/observe-views.ts` + `engine/observe-alerts.ts`. |
| Engine mutation | Read-only observation; it does not write state. |
| Scheduler / Night caller | `observation` is a reporting slot in `CANONICAL_SYSTEM_ORDER`; `buildObservation` also recomputes on each tool call. |
| Persisted state read | All alert fields are derived from persisted state (see gates 2/4); no alert is authoritative by itself. |
| Observation / alert | `weed:<field>:seedbank`, `weed:<field>:carryover`, `weed_projection:*` (advisory), `soil:deep_compaction_carryover:<field>`, `perennial:prune/thin/frost/disease/harvest:<field>`, `perennial:<field>:payback` (advisory), `withdrawal:<herd>`, `biosecurity:standstill:<herd>`, `contract:blacklist:<buyer>`, named deadlines via `daysUntilYearDay`, notices via `NoticeObservation`. |
| Recovery action | Each alert names a registered `enablingTool` (e.g. `scout_field`, `get_soil_report`, `prune_perennial_block`, `get_upcoming_obligations`, `get_market_standing`, `get_herd_status`). |
| Buyer / disposal gate | Alerts point at `get_market_standing`/`get_herd_status` which disclose the same gate truth used by sale tools. |
| Ledger / NAV settlement | Deadline rows carry `daysUntil` computed across year boundaries; projection ids are filtered from `namedDeadlines`. |
| Exact source symbols | `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts#deepCompactionCarryoverAlerts`, `#perennialPaybackAlerts`, `#namedDeadlines`, `#daysUntilYearDay`, `#weedManagementAlerts`, `#noticeEnablingTool`, `#resolveEnablingTool`; `engine/observe-views.ts` (notice mapping); `engine/state/record-state.ts#NoticeState`. |

## Disclosure checks

| Check | Result |
|---|---|
| Alert ids are stable and typed across observations | Yes (`mergeAlertsById`, `finalizeAlert`) |
| `enablingTool` is registered (phantom-free) | Yes — `noticeEnablingTool` maps aliases via `enabling-tool-aliases.ts` and validates via `validateRegisteredToolReference`/`enablingToolCoverageReport` |
| Advisory projection has a distinct id and `settlementInput: false` | Yes for `weed_projection:*` and `perennial:<field>:payback`; **but** `soil:deep_compaction_carryover:<field>` is marked `settlementInput: true`/`persisted-state` while its `carriedFactor` is never written (F-03) |
| Prior-year notice cannot read as a current deadline | Top-level `NoticeObservation.yearIndex` comes from `notice.yearIndex`; `namedDeadlines` uses `daysUntilYearDay(dueYearIndex, dueDay, yearIndex, day)`. **Gaps:** nested `date` uses current year (F-04), and a missing notice `yearIndex` falls back to current clock year (F-05) |
| Severity escalates and is disclosed | Yes: weed stage → medium/high; perennial late >30 → high; deep-compaction `low`; overdue obligations high; `namedDeadlines` severity by `daysUntil` |
| Deadline carries year index | Yes — `DeadlineObservation.dueYearIndex`; `daysUntilYearDay` handles year wrap |

## Gaps

- F-03: the deep-compaction alert discloses a 0.9 carried factor that the persisted field does not hold.
- F-04: `resolveDate` for notices is called with the current clock year instead of the notice year.
- F-05: notice `yearIndex` is not validated on load and observation falls back to the current year.
- No alert was found for the honey storage-age reset (F-02), so a next-year honey grade drop is not explained by an alert.
