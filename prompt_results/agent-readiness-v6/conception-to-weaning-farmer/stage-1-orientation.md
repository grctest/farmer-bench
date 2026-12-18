# Stage 1 — Orientation

**Verdict:** **Partially functional.** Engine reads and observations are live and truth-derived, but the mutation tool the agent must use for every subsequent stage has an exported schema that omits the herd-targeting argument (CW-C1).

**Evidence frame:** seed `1`; `realism_v1`; `individual`; opening `H-001` layer herd only (60 head, 48,000¢); 365 days / 4 phases / 1,460 ticks; no runtime dispatcher probe.

## What the agent needs to discover

Species, age, condition, health, feed/water cover, breeding status, gestation day, calving risk, neonatal state, and whether livestock tools are locked until ownership.

## Complete trace

| Gate | Public tool / action + exact schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_observation` (`cursor, days, from_day, limit, to_day, year_index, zone_id`); `get_herd_status` (`herd_id, detail, cursor, limit`); `manage_livestock` (`action` + 136 props, **no `herdId`**) | `observeToolEntries` order 0, phase `*`, readOnly; `foundationToolEntries` (herd reads, phase `*`); `livestockToolEntries` order 81, phase `M/A/E`, `available: state.livestock.length>0`, `prerequisite:'livestock'` | `buildObservation`; `herdStatus`; `manageLivestock` (`inspect` with no `herdId` returns all herds) | None (read-only except `manage_livestock` dispatch) | n/a (reads available in all phases) | `HerdState`, `state.scheduled`, ledger-derived care ages | `get_observation` projects fields, herds, alerts, deadlines, notices, opportunities | n/a | `engine/observe.ts#buildObservation`, `tools/registry/observe.ts#observeToolEntries`, `tools/registry/foundation.ts#herdStatus`, `tools/livestock/registry-livestock.ts#manageLivestock` | source-verified (schema introspection) + committed-artifact (`docs/reference/tools/livestock.json`) |
| Reachable | Reads require no cash/inventory; `manage_livestock` requires livestock domain | `state.livestock.length>0` true at opening (`H-001`); `LIVESTOCK_ONLY_TOOLS` hides 9 mutation names until livestock domain — `manage_livestock` itself gated by `available` + `prerequisite` | `availableToolsForState` (registry.ts 1054–1088) applies phase + predicate + prerequisite; dispatcher rejects without `livestock` as `TOOL_NOT_AVAILABLE` with `enablingTool:'buy_livestock'` | — | — | — | — | — | `tools/registry.ts#availableToolsForState`, `runner/dispatcher.ts#invokeToolCore` (1264–1283) | source-verified |
| Executed | Dispatcher validates against `validationInputSchema` (broad domain keys), then `normalizeToolArgKeys` mirrors `herd_id→herdId` | Phase `M/A/E` for mutations; `*` reads | `registry.ts#findTool`, `invokeToolCore` guard chain (round budget, call-id lock, phase, prerequisite, bankruptcy, validation) | Read-only | — | — | — | — | `runner/dispatcher.ts#invokeToolCore` (1084–1423) | source-verified |
| Effective | `get_herd_status` publishes health, feed/water cover, BCS trend, `breeding.status`, `daysBred`, `gestationDays`, `calvingDate`, `calvingDue`, colostrum, withdrawal, newborn, dam-side dystocia risk; `growth_curve`/`reserves` actions dispatch to depth layer | — | `foundation.ts#herdStatus` (304–751) | — | — | `care.ts#careStatus`, `livestock-depth.ts#bodyConditionScore/#bcsTrend`, `livestock-nutrition.ts#colostrumStatus` | `herd:colostrum:*`, `herd:calving:*`, `COLOSTRUM_WINDOW_OPEN`, `CALVING_RISK` alerts with enabling tools | — | `engine/care.ts#careStatus`, `engine/livestock-depth.ts`, `engine/observe-alerts.ts` (3158–3166) | source-verified |
| Observable/recoverable | All reads phase `*`, paged `get_herd_status` detail capped at 25 rows | — | — | — | — | — | `calving:${herd.id}:due` at ≤14 days, `calving:${item.id}:scheduled` at ≤14 days, colostrum window alert naming `give_colostrum` | — | `engine/observe-alerts.ts` (1894–1934), `foundation.ts` (527–550) | source-verified |
| Settled/durable | n/a for reads; observation is rebuilt per round from state | — | — | — | — | `assertStateInvariants` on night close + snapshot reads; `assertLivestock` bounds | — | — | `engine/state/invariants.ts#assertStateInvariants`, `engine/state/invariants-livestock.ts#assertLivestock` | source-verified |
| Repeatable/economical | Idempotent reads; `manage_livestock action=inspect` is non-mutating | — | — | — | — | — | — | — | `registry-livestock.ts#manageLivestock` (262–264) | source-verified |

## Findings touching this stage

- **CW-C1 (Critical)** — the exported `manage_livestock` schema has no `herdId`, so the agent cannot target the herd it discovered. `get_herd_status` and `inspect` do disclose all herds; this blocks mutation, not discovery.
- **CW-L3 (Low)** — `calvingDate` is an unrolled `day > 365` value while the adjacent `calvingDue` correctly carries `dueYearIndex` (C-02 resolved).

## Gate result

Exposed **FAIL** (mutation schema) · Reachable **PASS** · Executed **PASS** · Effective **PASS** · Observable **PASS** · Settled **PASS** · Repeatable **PASS**.
