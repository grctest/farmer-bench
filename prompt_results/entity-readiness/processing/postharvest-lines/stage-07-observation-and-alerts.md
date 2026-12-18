# Stage 7 — Observation and alerts

**Verdict: Pass** (Low one-day gap PH-A6). All rows `[source-verified]` unless marked `[committed-artifact]`.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed — status tool with correct schema/phase | Pass | `get_postharvest_status` `crop-animal-expansion.ts:135-198`, order 143, `field_work`, phase `*`, keys `[action]` | source-verified |
| Effective — capacity, batches, age, shelf life disclosed | Pass | status `:153-195`; observation `postharvestView` `observe-views.ts:5842-5898`, `observe.ts:4676` | source-verified |
| Effective — next enabling tool disclosed | Pass | status `enablingTool: 'dispose_expired_finished_good' \| 'sell_direct'` `:189-192`; observation `:5892-5895` | source-verified |
| Alerts — capacity and spoilage/shelf-life rows from persisted state | Pass | `#postharvestAlerts` `observe-alerts.ts:2458-2503`, wired `observe-views.ts:5075` | source-verified |
| Alerts — value-added pending expiry constant | Pass | `#VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` `observe-alerts.ts:2226`, filters `:2241-2249` | source-verified |
| Alert boundary matches gate | **Partial** | `ageDays > shelfLife` `:2490` vs `gradedLotExpired` `>=` (`value-added-processing.ts:452`) — PH-A6 | source-verified |
| Design intent | Pass | `lat.md/tools.md:33`, `lat.md/crop-operations.md:110-113` | committed-artifact |

## Complete trace

- **Public tool / action & exact schema:** `get_postharvest_status` (order 143, domain `field_work`, `action: 'get_postharvest_status'`, `phase: '*'`, description "Report installed post-harvest lines, published profiles and today's processed kilograms", `crop-animal-expansion.ts:137-143`); schema keys `[action]`; invoke takes only `state` (`:143`).
- **Registration & availability predicate:** single registration; phase `*` admits all phases; provider-visible via `providers/prompt.ts#EXPANSION_TOOL_NAMES:240`.
- **Handler:** reads `state.extendedSystems?.postharvest?.lines ?? []`, `processedKg ?? {}`, `dayKey = year:day`, `now = year*365 + day` (`:144-149`); returns `OK` with lines, processedKg, profiles, `capacityRemainingKgByLine`, and graded-lot rows (`:150-196`).
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** alerts are recomputed from persisted state each observation; no separate scheduler for status. The Night write-down (stage 4) creates the `gradedSpoiled` truth the alerts read.
- **Persisted state & invariants:** `get_postharvest_status` filters graded lots by `lot.id.includes('-GRADED')` (`:170`) and reads stamped `gradedAt*`/`gradedShelfLifeDays`/`gradedSpoiled` (`:172-177`); the observation view filters by `gradedAtDay !== undefined` (`observe-views.ts:5870`). `maxLines` is `MAX_POSTHARVEST_LINES` (`observe-views.ts:5848`).
- **Observation / alert:** `buildObservation` includes `postharvestView` (`observe.ts:4013,4101,4676`), with per-line `remainingKg` and per-lot `ageDays`, `shelfLifeDays`, `quantity`, `unit`, `valueCents`, `spoiled`, `enablingTool` (`observe-views.ts:5856-5897`). `postharvestAlerts` adds `postharvest:<line>:capacity` when `used >= capacity` and `postharvest:<lot>:shelf_life` when spoiled or past shelf life, each with an `enablingTool` (`:2463-2501`), included in the observation alert list (`:5075`). Value-added batches get their own pending-expiry alert via `VALUE_ADDED_PENDING_EXPIRY_DAYS` (`:2226,2241-2249`).
- **Ledger / NAV settlement:** none (read-only); disclosed `valueCents` is the same persisted value NAV sums (`scoring.ts:771-775`).
- **Exact source symbol:** `crop-animal-expansion.ts#get_postharvest_status`; `observe-views.ts#postharvestView`, alert wiring `:5075`; `observe-alerts.ts#postharvestAlerts`, `#VALUE_ADDED_PENDING_EXPIRY_DAYS`; `observe.ts#buildObservation`.
- **Evidence class:** source-verified (design intent committed-artifact).

**PH-A6 (Low):** `postharvestAlerts` uses `ageDays > shelfLife`, so the alert appears one day after `gradedLotExpired` already blocks sale/processing. Fix/scenarios in [findings-and-fixes.md](findings-and-fixes.md#ph-a6-low--shelf-life-alert-is-one-day-behind-the-saleprocessing-gate).

**Resolved since prior audit:** `VALUE_ADDED_PENDING_EXPIRY_DAYS` now drives the pending-spoilage alert (`observe-alerts.ts:2226,2247`) — `[source-verified]`, not re-reported as open.
