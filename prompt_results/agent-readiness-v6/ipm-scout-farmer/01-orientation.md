# Stage 1 — Orientation

**Verdict: Fully functional.**

The three grounding reads (`get_observation`, `get_field_status`, `get_scouting_history`) are registered once, provider-visible, phase `*` (or admitted in all working windows), and return persisted crop stage, infection pressure, advisory pest pressure, same-mode resistance, active beneficial releases and bounded scouting history. Caveats on freshness disclosure are tracked in IPM-04.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Farm observation is the top-level read | `get_observation` (order 0, `observe` domain) | `registry/observe.ts#observeToolEntries` → `engine/observe.ts#buildObservation` | source-verified | Pass |
| Field status is provider-visible in all phases | `get_field_status` (order 1.5, `observe`) | `registry/observability.ts#observabilityToolEntries` | source-verified | Pass |
| Scouting history is a bounded read | `get_scouting_history` (order 81.5, `observe`) | `registry/info-economy.ts#infoEconomyToolEntries` → `engine/scouting.ts#summarizeScoutingHistory`, `fieldScoutingHistory` | source-verified | Pass |
| Crop stage and infection pressure are visible | `get_field_status` | `observability.ts` rows: `stand.stage`, `leafWetnessHours`, `infectionPressure`, `sclerotiniaPressure` | source-verified | Pass |
| Advisory pest pressure and threshold are visible with basis | `get_observation` | `observe-alerts.ts#pestPressure` block using `pestScoutingAccumulatedPressure`, `profileForCropState`, `pestProfileDisclosure`, `basis: 'advisory-projection'`, `settlementInput: false` | source-verified | Pass |
| Live resistance is visible with the last spray | `get_observation` | `observe-alerts.ts#sprayResistance` using `fieldMoaResistance`, `sprayModeOfAction`, `basis: 'persisted-state'` | source-verified | Pass |
| Active beneficial releases and days remaining are visible | `get_observation` | `beneficials.ts#activeBeneficialReleaseView` | source-verified | Pass |
| Scouting recency is visible | `get_scouting_history`; `get_zone_detail` | `ScoutingSummary.latestObservedAt`, zone `lastScouted` | source-verified | Partial — whole-field `get_field_status` has no `lastScouted` row; see IPM-04 |
| Sensor/subscription precision is visible | `get_sensors`, `get_info_network`, `get_scouting_history` | `scoutingObservation.precision`, `summarizeScoutingHistory` summary `precision` | source-verified | Pass |
| No duplicate registry entry / shadow | `TOOL_REGISTRY` | `TOOL_BY_NAME` throws on duplicate at module load (`registry.ts`) | source-verified | Pass |
| Bounded history | `get_scouting_history` | `SCOUTING_HISTORY_LIMIT = 12` slice in `appendScoutingRecord` / `appendFieldScoutingObservation` | source-verified | Pass |

## Full trace

### 1. Exposed

`get_observation` is `registry/observe.ts#observeToolEntries` order 0; `get_field_status` is `registry/observability.ts#observabilityToolEntries` order 1.5; `get_scouting_history` is `registry/info-economy.ts#infoEconomyToolEntries` order 81.5. Schemas come from `input-schema-fallbacks.json#tools` (e.g. `get_scouting_history` admits `fieldId`/`field_id`, `cursor`, `limit`) and dispatcher validation uses `validateToolArgs` + `normalizeToolArgKeys` (`runner/tool-validation.ts`, `tools/registry-types.ts`). All three pass `isAgentAdmitted` (`placeholder !== true`, `agentSafe !== false`) and are in `providerVisibleTools()`; `exportToolSchemas()` publishes their names. **source-verified.**

### 2. Reachable

`availableToolsForState` filters by phase and state; read tools are phase `'*'` and have no `available`/`prerequisite` predicate, so they are callable from the opening state before any crop is planted. The dispatcher admits read-only tools in the reflection window as well. No hidden cash, inventory or certification prerequisite is needed to call them. **source-verified.**

### 3. Executed

`invokeTool` → `invokeToolCore` validates the closed schema, normalizes aliases, records idempotency, and for read-only tools skips state commit and invariant re-assertion. `get_observation` rebuilds `buildObservation(state, options)` each round; `get_field_status` calls `fieldStatusRows` over state + catalog; `get_scouting_history` groups `info.scoutingHistory` and `field.scoutingHistory` and paginates with `paginateScoutingFields`. **source-verified.**

### 4. Effective

The readouts disclose exactly the variables the persona needs to decide: `stand.stage` gates susceptibility in `profileForCropState`; `infectionPressure` feeds `pestEpidemiologyAdvice` and settlement; `pestPressure` discloses the advisory accumulated pressure and action threshold; `sprayResistance` discloses the persisted same-mode peak and the last spray's mode. No caller-supplied label overrides these reads. **source-verified.**

### 5. Observable and recoverable

Rejections are specific (`UNKNOWN_FIELD`, `BATCH_TOO_LARGE` for oversized paging) and non-destructive. There is no enabling-tool hint needed for a read; `pestPressure` and `sprayResistance` both name `scout_field` as the next action. Night notices and deadlines reach the same observation through `scheduledDeadline` and the notice slice. **source-verified.**

### 6. Settled and durable

Reads mutate no state. The persisted truth they show — `field.scoutingHistory`, `field.cropStand.infectionPressure`, completed spray work orders — is validated by `assertFieldSensingState` (unique scouting ids, unit-interval pressure/uncertainty) and by `assertStateInvariants` on every committed tool call and snapshot. NAV/scoring include inventory and growing crops but these reads are not settlement inputs. **source-verified.**

### 7. Repeatable and economical

Reads are idempotent by construction; the 12-entry scouting cap and 25-row field-status paging bound payload and work across a 365-day season. No state mutation means no per-call cost. **source-verified.**

## Issues

- IPM-04 (Medium): the whole-field `get_field_status` row publishes no scouting age, and the observation `pestPressure` block carries no `observationAgeDays`, so a 15–44-day-old scout is invisible in the primary reads even though it still passes the 45-day spray gate.
