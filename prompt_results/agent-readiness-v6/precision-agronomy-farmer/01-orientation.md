# Stage 1 — Orientation

**Verdict: Fully functional** (source-verified for exposure, reachability and read-only behavior; no runtime probe).

Can the agent see field/zone truth, information freshness, sensor coverage, trial confidence and the next enabling tool without hidden-state leakage? Yes for the six named reads: each is registered exactly once, is available in every phase from the canonical opening, dispatches to a real handler and mutates no farm state.

## Evidence matrix

| Claim | Public tool / action | Registration | Handler | Evidence class | Result |
| --- | --- | --- | --- | --- | --- |
| Field status is readable | `get_field_status` | `src/farmbench/tools/registry/observability.ts` order 1.5, phase `*` | `getFieldStatus` | source-verified | Pass |
| Zone detail is readable | `get_zone_detail` | `observability.ts` order 1.6, phase `*`, `zoneId` required | `getZoneDetail` | source-verified | Pass |
| Climate regime is readable | `get_climate` | `src/farmbench/tools/registry/advanced-systems.ts` order 114, phase `*`, read-only | `climateTool` invoke | source-verified | Pass |
| Advice is readable | `get_advice` | `src/farmbench/tools/registry/info-advice.ts` order 54, phase `*` | `get_advice` invoke | source-verified | Pass |
| Value of information is readable | `get_value_of_information` | `src/farmbench/tools/registry/info-value.ts` order 85.5, phase `*` | `get_value_of_information` invoke | source-verified | Pass |
| Observation is readable | `get_observation` | `src/farmbench/tools/registry/observe.ts` order 0, phase `*` | `get_observation` invoke | source-verified | Pass |
| No duplicate/shadow registration | all six | `TOOL_BY_NAME` throws on duplicates at construction (`src/farmbench/tools/registry.ts`) | — | source-verified | Pass |
| No `available()` gate blocks them at opening | all six | no `available` predicate on these entries | `availableToolsForState` filters nothing for them | source-verified | Pass |

## Full trace

### 1. Discovery and exposure

- `TOOL_REGISTRY` is assembled from the per-domain `OrderedToolDefinition` arrays (`src/farmbench/tools/registry.ts#orderedTools`) and sorted by fractional `order`. `TOOL_BY_NAME` is a frozen index that throws `duplicate tool name in registry: …` at module load if two entries share a name. The six orientation tools occur exactly once each.
- `providerVisibleTools()` admits them because none is `placeholder: true` and none sets `agentSafe: false` (`isAgentAdmitted`). `exportToolSchemas()` therefore publishes their provider schemas, and `availableToolsForState(state, phase)` keeps them in every phase (phase `*`, no `available` predicate, no `prerequisite` domain).

### 2. Reachability from the opening

Opening state is the canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`): one 40-acre leased field `F-001` with two realism zones (`buildOpeningStripZonesForField`, `OPENING_ZONE_COUNT = 2`), a home-yard well, 10,000,000 cents cash and the `wellbeing` seam. `get_zone_detail` needs a `zoneId`; `Z-01`/`Z-02` exist at opening, so the read is reachable without hidden setup. `get_climate` reads `state.climate?.regime`, which is legitimately absent in neutral year zero and returns `regime: null` with a `history` array rather than crashing.

### 3. Execution and state

- All six are read tools: `get_field_status`, `get_zone_detail`, `get_climate`, `get_value_of_information` and `get_observation` return `{ state, code, data }` with the same state object; `get_advice` with no `sourceId` is a free advisory read that also returns the state unchanged (only the paid branch posts cash/hours, covered in stage 2).
- Paging is bounded: `get_field_status`/`get_zone_detail` cap at 25 rows (`pagingError` → `BATCH_TOO_LARGE` above 25, `VALIDATION_ERROR` for a non-integer cursor/limit).
- `get_field_status` withholds zone and prescription rows while a precision-grid soil test is pending (`prescriptionsPending`), and `get_zone_detail` withholds management zones in the same situation. This is the intended pending-result discipline (see stage 3 for where it leaks).

### 4. Observation and honesty

- `get_climate` returns `regime`, bounded `history`, `definition` from the catalog and `lastUpdate*`; it invents no regime in year zero.
- `get_value_of_information` is explicitly descriptive: sensors, active subscriptions, latest scouting precision per field/focus, trial estimates and forecast calibration, each with published costs and enabling tools (`enablingTool: 'buy_sensor' | 'subscribe' | 'scout_field_visit' | 'run_strip_trial' | 'submit_forecast'`). It computes no expected value and changes no state.
- `get_advice` with no source publishes cash/standing lines plus the advice-source catalogue (accuracy, bias, cost, lag, owner hours, conflict flag, subscription coverage) and active reads/alerts.
- `get_observation` projects the farm through `buildObservation`; advisory slices are labelled with `settlementInput: false` (`ADVISORY_PROJECTION_BASIS` / `FORECAST_BASIS`) and kept disjoint from `settlementBasis.persistedIds`.

### 5. Ledger / NAV / invariants

No orientation tool posts a ledger entry or changes NAV. No invariant can be violated by a read; `assertStateInvariants` is untouched.

### 6. Repeatability and faults

All six can be called in any phase and on any day, including the reflection window for the read-only ones; none depends on weather, inventory or a prior order. A bad argument yields a specific code (`BATCH_TOO_LARGE`, `VALIDATION_ERROR`, `UNKNOWN_ID` for an unknown field id in `get_field_status`/`get_zone_detail`) and leaves state untouched.

## Residual caveats (not stage blockers)

- `get_climate` uses the domain `climate`, and its tool list membership depends only on phase, so it is present even when no climate seam exists; the response says `regime: null` rather than pretending.
- `get_value_of_information` reads engine `info.stripTrials`, not the public `state.stripTrials` seam (see PAF-04 in stage 6).
