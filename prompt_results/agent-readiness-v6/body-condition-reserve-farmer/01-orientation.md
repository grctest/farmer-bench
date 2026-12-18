# Stage 1 — Orientation (`get_herd_status`, `get_observation`, `track_condition mode=start|stop`)

**Stage verdict: Partially functional.** All three tools are registered once, provider-visible and reachable with a live herd; condition score, BCS trend, reserve cover, freeze state and next-action alerts are discoverable. Shortage severity and affected-head counts are **not** discoverable from standard detail (BC-02), and `track_condition` seeds no real score on an opening herd (BC-05).

## Evidence matrix

| Gate | Result | Evidence (source-verified unless noted) |
|---|---|---|
| Exposed | Partial | `get_herd_status` has a hand-written schema (`herd_id`, `detail`, `cursor`, `limit`) at `tools/registry/foundation.ts:137-170`; `get_observation` is `tools/registry/observe.ts#observeToolEntries` order 0; `track_condition` is a generated schema at `tools/registry/animal-care.ts:921-976`. `track_condition` provider schema includes `herd_id` + `action` (verified via `exportToolSchemas()`), but **not** the `mode` argument that its handler reads — see note below. |
| Reachable | Pass | `track_condition`: `available: state.livestock.length > 0`, `prerequisite: 'livestock'`, phase `M/A/E`, order 91.5. `get_herd_status`: phase `*`, `detail=herd|cohort|individual`, `cursor/limit` paging capped at 25 (`foundation.ts:1078-1104`). `get_observation`: phase `*`. |
| Executed | Pass | `get_herd_status` → `invokeE2('get_herd_status', ...)` → `herdStatus` (`foundation.ts:1062-1105`); `track_condition` → inline handler mutating `livestock[i].conditionScoreHistory` (`animal-care.ts:932-973`); `get_observation` → `engine/observe.ts#buildObservation` (`observe.ts:4013`). |
| Effective | Pass | `herdStatus` publishes `conditionScore` (persisted or health-derived), `bcsTrend`, `reserves` (`reserveQualityReport`), `water.frozenFraction`/`drinkableSharePct`, and `alerts`; `buildObservation` merges `herdDecisionProjection` (`conditionScore`, `feedDaysRemaining`, `waterDaysRemaining`, `frozenWaterFraction`) and `domainObservationAlerts` including `reserveAlerts`. |
| Observable / recoverable | Partial | Alerts are specific and name enabling tools (`manage_livestock`, `get_herd_status`, `give_colostrum`); `track_condition mode=stop` clears history. But no shortage-tier/affected-head disclosure (BC-02), and a fresh herd's start trend is empty (BC-05). |
| Settled / durable | Pass | `track_condition` posts no ledger entry; `conditionScoreHistory` is bounded to 14 and validated by `state/invariants-livestock.ts:158-167` (`MAX_HERD_CONDITION_HISTORY`); survives tick/phase/year because it lives on `HerdState`. |
| Repeatable / economical | Pass | Both reads are idempotent; `start` on an already-tracked herd keeps its existing buffer (does not duplicate); `stop` is idempotent. No cash effect. |

## Complete trace

- **Public tool / action and exact schema (source-verified).**
  - `get_herd_status(herd_id?, detail?: 'herd'|'cohort'|'individual', cursor?, limit?)` — closed hand-written schema, `limit` capped at 25.
  - `get_observation(...)` — read-only, phase `*`, order 0; surfaces `herds[].decision` and `alerts`.
  - `track_condition(herd_id | herdId, mode?: 'start'|'stop')` — handler reads `herdId` via `stringArg`, `mode` via `stringArg(input,'mode') || 'start'`. Provider schema was checked with `exportToolSchemas()`: tracked keys present = `action`, `herd_id`; `mode` is **absent**, so `mode=stop` is only reachable if the caller supplies an undeclared key. Dispatch validation admits it (`validateToolArgs` broad domain schema) and `normalizeToolArgKeys` mirrors `herd_id→herdId`. This is the same family as BC-04 and is captured there.
- **Registration / availability predicate (source-verified).** `foundationToolEntries` (`foundation.ts:1315`), `observeToolEntries`, `animalCareToolEntries` (`animal-care.ts:2370`); all spread into `tools/registry.ts#TOOL_REGISTRY` (lines 156/199/200/212); duplicate names are rejected at construction (`registry.ts:907-917`). `providerVisibleTools()` admits all three (`registry.ts:968-969`).
- **Handler (source-verified).** `herdStatus` (`foundation.ts:304-775`); `buildObservation` (`observe.ts:4013`); `track_condition` inline invoke (`animal-care.ts:932-973`).
- **Engine mutation (source-verified).** Only `track_condition` mutates: `start` sets `conditionScoreHistory = existing ?? (herd.conditionScore ? [herd.conditionScore] : [])`; `stop` strips the field. No other mutation in this stage.
- **Scheduler / Night caller (source-verified).** `livestock-tick.ts:1718-1725` calls `livestock-depth.ts#nextBcsHistory` at Night, appending the sufficiency-derived condition to a seeded history (14-entry cap). Untracked herds keep state identical.
- **Persisted state / invariants (source-verified).** `HerdState.conditionScoreHistory`; bounded and typed-checked by `state/invariants-livestock.ts:158-167`; `assertStateInvariants` runs at night close and on snapshot reads.
- **Observation / alert (source-verified).** `reserveAlerts` (`livestock-reserves.ts:792-860`) feeds `domainObservationAlerts` (`observe-alerts.ts:3003-3019`); `herdDecisionProjection` (`observe-alerts.ts:4146-4231`) feeds `buildObservation`; `herdStatus.alerts` (`foundation.ts:515-570`).
- **Ledger / NAV settlement (source-verified).** None for these reads/tool; no posting. NAV read path `engine/scoring.ts#computeNav` is documented in `lat.md/scoring.md`.
- **Exact source symbols (source-verified).** `foundationToolEntries`, `#herdStatus`, `observeToolEntries`, `#buildObservation`, `animalCareToolEntries`, `#trackCondition`, `#bcsTrend`, `#nextBcsHistory`, `#reserveAlerts`, `#herdDecisionProjection`, `#assertHerdDepth`.

## Notes / limitations

- `get_herd_status` base detail exposes `reserves.feedDaysRemaining`, `reserves.waterDaysRemaining`, `reserves.alerts`, `conditionScore`, `bcsTrend`, and `water` freeze/drinkability — enough to discover cover and freeze state. It does **not** expose per-head shortage tiers (BC-02).
- The trend direction is computed by `livestock-depth.ts#bcsTrend` (least-squares slope, ±0.05 dead band, `steady` under two entries) from a buffer that only fills after the first Night for an opening herd (BC-05).
