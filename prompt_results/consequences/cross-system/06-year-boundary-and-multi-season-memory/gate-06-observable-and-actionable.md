# Gate 6 - Observable and actionable

**Verdict: Partially functional.**

New-year observation does disclose carried causes with ids and enabling tools - but the observation path throws from day 360 to day 365, the exact window in which the year's legacy is finalized, and a prior-year notice is dated into the current year.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 0, phase `*`); `get_soil_report`, `get_field_status`, `get_nav_breakdown`, `get_crop_guide` (observe/observability groups, `lat.md/tool-catalog.md`, committed-artifact). |
| Registration and availability predicate | `get_observation` is registered in `TOOL_REGISTRY` and available in every phase through `availableToolsForState`. |
| Handler | `get_observation` handler calls `src/farmbench/engine/observe.ts#buildObservation` (line 338). |
| Engine mutation | None: observation is a read-only projection of settled state. |
| Scheduler/Night caller | The observation slot has no tick-system factory (`lat.md/simulation.md`, committed-artifact); `buildObservation` is called per round and by `src/farmbench/runner/play.ts#playBriefing` (line 176) and `src/farmbench/engine/observe.ts#buildBriefing` (line 4715). |
| Persisted state | Read-only: `NoticeState.yearIndex`, `FieldState` carryover fields, `HerdState` health fields, `market.contracts`, standing. |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` (`weed:<fieldId>:seedbank`, `weed:<fieldId>:carryover`, `weed:<fieldId>:resistance`), `#deepCompactionCarryoverAlerts` (`soil:deep_compaction_carryover:<fieldId>` with `enablingTool: get_soil_report`), `#perennialPaybackAlerts`, `#namedDeadlines`, `#daysUntilYearDay`. |
| Recovery action | Each alert names its enabling tool: `scout_field`, `get_crop_guide`, `get_soil_report`, `prune_perennial_block`, `thin_perennial_fruit`, `schedule_delivery`, `get_contract_settlement`. |
| Buyer/disposal gate | Alert `enablingTool` values pass `noticeEnablingTool`/`resolveEnablingTool` so a text-only agent never follows a phantom id (`src/farmbench/engine/enabling-tool-integrity.ts`). |
| Ledger/NAV settlement | Alerts are labelled by basis; advisory projections carry `settlementInput: false` and are excluded from `settlementBasis.persistedIds` (`src/farmbench/engine/observe.ts#ADVISORY_PROJECTION_BASIS`). |
| Exact source symbols | `src/farmbench/engine/observe.ts#v6ObservationViews` (lines 221, 568-570), `#buildObservation` (line 4020); `src/farmbench/engine/weather.ts#dailyWeather` (lines 419-426); `src/farmbench/engine/observe-views.ts` notice mapping (lines 5184-5197); `src/farmbench/engine/observe-alerts.ts#resolveDate` (lines 317-338). |
| Evidence class | source-verified. |

## Proof
- Carried causes are re-derived from persisted state each round, not from a stored alert: seedbank/carryover alerts read `field.weedSeedbank`/`field.herbicideCarryover`; deep-compaction alerts read `field.deepCompaction`; perennial alerts compare the persisted prune season with the wrap-around care season (`src/farmbench/engine/perennial-blocks.ts#careSeasonStartYear`, lines 366-374).
- Advisory versus persisted ids are distinct: `weed_projection:<fieldId>:seedbank` carries `basis: 'advisory-projection'`, `settlementInput: false`, `forecast: true`, `projectionSeasons: 1`, and names the persisted id it projects (`observe-alerts.ts`, lines 2530-2553). `namedDeadlines` filters `projection:`/`weed_projection:`/`soil:compaction_projection:*` ids (lines 604-611).
- Deadlines convert year/day on the absolute axis: `daysUntilYearDay` returns `(dueYearIndex - yearIndex) * 365 + dueDay - day` (lines 575-582), and `scheduledDeadline` and contract deadlines use it.

## Gaps
- **F-06-04 (Critical):** `src/farmbench/engine/observe.ts#v6ObservationViews` evaluates `[0..6].map(offset => dailyWeather(seed ?? 'farmbench', clock.day + offset))` (lines 568-570). `src/farmbench/engine/weather.ts#dailyWeather` throws `RangeError` when `day > DAYS_PER_CROP_YEAR` (365), so from day 360 onward `buildObservation` - and therefore `get_observation`, `buildBriefing` and `playBriefing` - throws instead of returning the carried legacy, alerts or deadlines. No probe was run (static trace, source-verified).
- **F-06-06 (Medium):** the notice projection sets `yearIndex: notice.yearIndex` but `date: resolveDate(state.clock.yearIndex, notice.day, notice.phase)` (`src/farmbench/engine/observe-views.ts`, lines 5192-5195). A notice from year 0 shown in year 1 is therefore dated as if it occurred in year 1, contradicting its own `yearIndex` and the documented purpose of that field (`NoticeObservation.yearIndex`, `observe.ts` lines 2044-2056).
