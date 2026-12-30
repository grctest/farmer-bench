# Orientation

## Scope

Trace `get_herd_status`, `get_observation`, and `track_condition mode=start|stop`: are condition, history, trend, reserve days, quality, freeze state, and next actions discoverable?

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed (no operator authorisation)
- Stage gates: **Exposed** ✓, **Reachable** ✓, **Executed** ✓ (source call chain), **Effective** ✓, **Observable** ~, **Settled** ✓, **Repeatable** ~
- Outcome: **partially functional** — reads exist and are wired, but the observation's reserve/threshold read can disagree with settlement (F-04, F-06), the worst hunger/thirst tier is not exposed on `get_herd_status` (BC-02), and `track_condition` has no discovery path (F-08).

## Evidence matrix

| Gate | Tool / surface | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (order 130, phase `*`, domain `livestock`) | `source-verified` | single registration, provider-visible, not a placeholder |
| Exposed | `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 0, phase `*`, domain `observe`) | `source-verified` | single registration, read-only, `dry_run` excluded |
| Exposed | `track_condition` | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (order 91.5, phase `M/A/E`, `available: state.livestock.length > 0`, prerequisite `livestock`) | `source-verified` | single registration; fallback schema carries `herdId`/`herd_id`/`mode` |
| Reachable | `get_herd_status` | `availableToolsForState`, `isToolAvailableInPhase` | `source-verified` | every phase; no domain gate |
| Reachable | `get_observation` | `availableToolsForState` | `source-verified` | every phase |
| Reachable | `track_condition` | `available: state.livestock.length > 0`, prerequisite `livestock` | `source-verified` | appears only when a herd exists; `herd_id` aliases to `herdId` via `TOOL_ARG_ALIASES` |
| Executed | dispatcher → handler | `validateToolArgs` → `normalizeToolArgKeys` → `invokeTool` → `herdStatus` / `buildObservation` / handler | `source-verified` | args validated, aliases normalised, handler invoked |
| Effective | condition/reserve values | `herdStatus` builds `reserves` via `reserveQualityReport`; `bcsTrend(herd.conditionScoreHistory ?? [])` | `source-verified` | persisted values read (fallback score from health when absent) |
| Observable | condition/history/trend/reserve days/quality/freeze | `get_herd_status` returns `conditionScore`, `bcsTrend`, `reserves.{feedDaysRemaining,waterDaysRemaining,feedQuality,waterQuality,frozenWaterFraction,alerts}`, `water.{frozenFraction,drinkableWaterL}` | `source-verified` | present; **but** worst hunger/thirst tier and affected heads are absent (BC-02) |
| Observable | observation nutrition block | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | `source-verified` | exposes `feedShare`, `waterShare`, `hungerTier`, `thirstTier`, `feedDaysRemaining`; computed from generic defaults (F-04) |
| Settled | no mutation | read-only handlers return the same state | `source-verified` | no side effects |
| Repeatable | tracking lifecycle | `track_condition` start seeds a 1-entry buffer; stop deletes `conditionScoreHistory` | `source-verified` | idempotent start; no alert ever names `track_condition` (F-08) |

## Complete trace

### `get_herd_status`
- **Public surface:** tool name `get_herd_status`, domain `livestock`, action `get_status`, phase `*`. Hand-written `inputSchema`: `herd_id?`, `detail?` (`herd|cohort|individual`, default `herd`), `cursor?`, `limit?` (max 25). Registered by `foundationToolEntries` via the private `PLACEHOLDER_TOOLS` table.
- **Availability:** `availableToolsForState` passes it in every phase; no `available` or `prerequisite` predicate.
- **Handler:** `src/farmbench/tools/registry/foundation.ts#invokeE2('get_herd_status')` → `herdStatus(state, herdId, detail, cursor, limit, context)`. Unknown named herd returns `UNKNOWN_ID` with `availableHerdIds`.
- **Engine mutation:** none (read).
- **Night caller:** none needed.
- **Persisted state:** reads `herd.conditionScore`, `herd.healthPct`, `feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `waterQuality`, `conditionScoreHistory`, `tickConditionOffset`.
- **Observation/alert:** `reserves.alerts` (low feed quality / water frozen / feed under one day / water under one day) are mapped to `RESERVE_ALERT` with `enablingTool: 'manage_livestock'`; `WITHDRAWAL_ACTIVE` → `get_observation`; `COLOSTRUM_WINDOW_OPEN` → `give_colostrum`; `CALVING_RISK` → `manage_livestock` (`assist_birth`).
- **Ledger/NAV:** none (read).
- **Known gaps:** no `worstHunger`/`worstThirst`/`affectedHead` on the response (BC-02); `reserves` is built without persisted water quality/sizing (F-06); all reserve alerts are attributed to `manage_livestock` including the frozen-water message (F-09).

### `get_observation`
- **Public surface:** tool name `get_observation`, domain `observe`, action `get`, phase `*`, read-only. No hand-written schema (fallback read-only schema).
- **Availability:** every phase; `dry_run` rejected.
- **Handler:** `observeToolEntries` → `source/farmbench/engine/observe.ts#buildObservation(state, …)`, then overlays `stateHash`, `navBasis`, `evidenceStatusSummary` and optional provenance gap report. `domainObservationAlerts` adds `reserveAlerts(state)` and `forageAlerts(state)`.
- **Engine mutation:** none.
- **Persisted state:** reads herd reserves, condition history, water quality, forage seam.
- **Observation/alert:** herd `nutrition` block from `herdDecisionProjection`; `reserveAlerts` emits feed cover, frozen water and falling-condition alerts.
- **Known gaps:** nutrition tier/cover uses fixed `DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD` (5), `DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD` (30) and `DEFAULT_ALERT_T_MIN_C` (10) rather than the species catalog need and live weather (F-04); `reserveAlerts` has the same default-input problem.

### `track_condition mode=start|stop`
- **Public surface:** `track_condition`, domain `livestock`, action `track_condition`, phase `M/A/E`, `available: state.livestock.length > 0`, prerequisite `livestock`. Fallback schema keys: `herdId`, `herd_id`, `mode`, `action`.
- **Handler:** `animalCareToolEntries` inline handler — looks up the herd by `herdId` (`UNKNOWN_HERD` if absent), accepts `mode: start|stop` (`VALIDATION_ERROR` otherwise).
- **Engine mutation / persisted state:** `start` writes `conditionScoreHistory` seeded with `[clamp(herd.conditionScore ?? conditionScoreFromHealth(herd.healthPct))]`; `stop` deletes the key. `nextBcsHistory` appends one rounded score per Night, retaining 14 entries (`MAX_HERD_CONDITION_HISTORY` in `invariants-livestock.ts`).
- **Night caller:** `src/farmbench/engine/livestock-tick.ts` calls `nextBcsHistory` then merges `conditionScoreHistory`.
- **Observation/alert:** `bcsTrend` reported by `get_herd_status` and `get_welfare_report`; `reserveAlerts` emits `reserve:condition:<herd>` with `enablingTool: 'get_herd_status'`.
- **Ledger/NAV:** none.
- **Known gaps:** no enabling-tool hint anywhere names `track_condition` (F-08); untracked herds still report `bcsTrend` steady with 0 entries and no `tracking` flag.

## Findings referenced

- BC-02 (Medium), F-04 (High), F-06 (Medium), F-08 (Low), F-09 (Low)

