# Stage 1 — Orientation

Public tools: `get_advanced_reproduction_status`, `get_herd_status`,
`get_genetics`. Evidence class: **source-verified** only.

## Verdict

**Partially functional.**

- The three reads exist, are registered once, and are provider-visible.
- `get_herd_status` returns `conditionScore`, `healthPct`, `breeding`
  (`status`/`daysBred`/`species`) and a `breeding` block; `get_genetics` exists.
- `get_advanced_reproduction_status` returns recorded protocols and transfers
  and a `pending` alert count, but **only for herds that already have an
  `advancedReproduction` seam**. It does not list breedable species, readiness
  (age/condition/open), the protocol catalogue (ids, days, cost, efficacy), or a
  next enabling action. A herd that has never been booked is invisible.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — one registration per tool | Pass | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` (94.9 `schedule_sync_protocol`, 94.91 `transfer_embryo`, 94.92 `get_advanced_reproduction_status`); spread once at `src/farmbench/tools/registry.ts:212` | source-verified |
| Exposed — phases | Pass | booking/transfer `M/A/E`; status `*`; `registry-types.ts#isToolAvailableInPhase` | source-verified |
| Exposed — schema admits `herd_id`, `herdId` | Pass | `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (raw per-tool table + `REPRODUCTION_ID_ARG_KEYS`) + `COMMON_TOOL_ARG_KEYS` (`herdId`, `herd_id`) | source-verified |
| Reachable — livestock-only gate | Pass | `LIVESTOCK_ONLY_TOOLS` (`registry.ts:1079`) includes `schedule_sync_protocol`, `transfer_embryo`; `hasDomain(state,'livestock')` requires `state.livestock.length > 0`; status tool is not gated | source-verified |
| Reachable — opening herd | Partial | `standard` opening has only a layer herd `H-001`; the persona must `buy_livestock` a `dairy_cow`/`beef_cow_calf`/`sheep` before breeding is possible | source-verified: `engine/scenario.ts:205-219` |
| Observable — age/condition/open | Partial | `get_herd_status` returns `conditionScore` and `breeding`; it does not return `daysSinceBirth` (age) and `get_advanced_reproduction_status` returns no readiness | source-verified: `tools/registry/foundation.ts#herdStatus` |
| Observable — pending AI and transfers | Pass | `advancedReproductionAlerts` merged in `observe-views.ts:7619`; status returns `protocols`/`transfers`/`pending` | source-verified |
| Observable — next action | Partial | `enablingTool` only on alerts; status tool gives no per-herd readiness or next enabling path | source-verified |
| Effective — donor/vs recipient ids | Pass | `transferEmbryo` resolves both ids in `state.livestock` and rejects equal ids | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `get_advanced_reproduction_status` (`herd_id`/`herdId`, `cursor`, `limit`); `get_herd_status` (`herd_id`/`herdId`, `detail`, `cursor`, `limit`); `get_genetics` |
| Exact schema | status: `readOnly:true`, `phase:'*'`, optional `herd_id`/`herdId`, `cursor`, `limit` (default 25); handler returns `herds[]`, `total`, `cursor`, `limit`, `nextCursor`, optional `herdId`, `pending` |
| Registration/availability | `advancedReproductionToolEntries`; status not in `LIVESTOCK_ONLY_TOOLS`; booking/transfer are |
| Handler | `get_advanced_reproduction_status` handler in `tools/registry/advanced-reproduction.ts` |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | none |
| Persisted state | `herd.advancedReproduction.{protocols,transfers}`; `herd.breeding` |
| Observation/alert | `advancedReproductionAlerts` (pending/overdue timed AI) |
| Ledger/NAV | none |
| Source symbols | `advancedReproductionToolEntries`, `advancedReproductionAlerts`, `herdStatus` (`tools/registry/foundation.ts`), `observe-views.ts:7619`, `baseObservation` (`observe.ts#buildObservation`) |

## Gaps

- Status hides herds without an `advancedReproduction` seam; an agent cannot
  discover the eligible set from it (AR-05).
- No age/readiness or protocol catalogue is exposed (AR-01, AR-05).
- Breeding fields are visible only through the separate `get_herd_status`
  call, which does not include age (AR-05).

