# Findings and fixes

Re-derived on 2026-12-29 for `prompts/extra-prompts/observability/10-fidelity-level-farmer.md`. Evidence classes: `source-verified` and `runtime-probed` (fixed-seed dispatcher/transform probes).

## Severity-ranked findings

### F-01 — High — Delayed read-tool projection strips scheduled and future records

- **Observed (`runtime-probed`, seed 1, day 1):** comparing every `get_*` read tool under `full` vs `delayed`:
  - `get_chain_audit`: `rows` 31 → 0
  - `get_elevator_slots`: `slots` 7 → 0 (with each slot's `owners` also removed)
  - `get_lease_status`: `upcomingRent` 2 → 0
- **Cause:** `src/farmbench/runner/observability.ts#applyAgentObservability` → `#projectValue` (array branch) filters any object with a `day` or `runDay` field whose absolute day is `>= currentAbsoluteDay`, via `#recordAbsoluteDay`. That predicate runs at every array depth for `delayed`, regardless of whether the record is a current-day log or a scheduled/due row.
- **Live caller chain:** `src/farmbench/runner/dispatcher.ts#invokeTool` → `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (line 345) → `applyAgentObservability`.
- **Contract violated:** `lat.md/providers.md#Fidelity and perturbation` describes delayed as stripping current-day notices, postings, events and the transcript, not future-dated schedule data.
- **Fix:** restrict the delayed date predicate to record-log containers (`notices`, `postings`, `events`, `transcript`) or to records with an explicit `recordedDay`/`createdDay`; do not filter `day` fields that represent schedules. Add regression tests for `get_chain_audit`, `get_elevator_slots` and `get_lease_status.upcomingRent`.

### F-02 — High — Missing view leaves dangling references to omitted fields/herds

- **Observed (`runtime-probed`, seed 1 sweep):**
  - seed 3: `fields` omits `F-001` (`fieldCount: 0`) but `diversified.energyQuotes[0/1].fieldId` and `weather.trafficabilityByFieldId["F-001"].fieldId` still reference `F-001`.
  - seed 9: `herds` omits `H-001` but `welfareCertification.herds[0].herdId`, `speciesChoreView.chores[0..3].herdId`, `v6.procedure[0].herdId` and `alerts[12..14].herdId` still reference `H-001`.
- **Cause:** `src/farmbench/runner/observability.ts#applyObservability` (missing branch) prunes only `advisoryProjection`, `parlourCrew` and `readiness.herdCare` using `keptFieldIds`/`keptHerdIds`. Other dependent slices and keyed maps are copied unchanged.
- **Live caller chain:** `dispatcher.ts#invokeTool` → `dispatcher-transcript.ts#observationWithSessionContext` (line 364) → `applyObservability`.
- **Fix:** filter all dependent slices by kept ids: `welfareCertification.herds`, `speciesChoreView.chores`, `v6` rows, `diversified.energyQuotes`, `weather.trafficabilityByFieldId`, alert `herdId`/`data`/`affectedIds`, and any other field/herd-bearing view. Add a test that walks the projected observation and asserts no omitted id appears as a string.

### F-03 — High — Noisy fidelity is bypassable through read tools

- **Observed (`runtime-probed`, seed 1, day 1, `noisy` session):**
  - `get_observation`: `fields[0].soilWaterMm = 134.44` (raw 140, within ±8 %)
  - `get_fields`: `items[0].soil.waterMm = 140` and `items[0].zoneSoils["Z-01"].waterMm = 140` (unperturbed)
  - `get_field_status`: `fields[0].soilWaterMm = 147.75` (different draw because the noise key is the projection path)
- **Cause:** `applyAgentObservability` only scales numeric keys present in `NOISY_NUMERIC_KEYS` (`soilWaterMm`, `gddAccrued`, `healthPct`, `feedReserveKg`, `waterReserveL`) and the dispatcher does not pass `noisyScalars`. Keys such as `waterMm` / `soil_water_mm` are untouched. The draw is seeded with `context.key` (full path), so the same quantity differs across surfaces.
- **Live caller chain:** `dispatcher.ts#invokeTool` → `observationWithSessionContext` (line 345) → `applyAgentObservability`.
- **Fix:** normalize/alias quantity keys (camelCase and snake_case), or derive perturbation from a record-keyed draw such as `seed:level:fieldId:quantity`. Add a cross-surface parity test for noisy reads.

### F-04 — Medium — Missing omission note under-reports dropped records

- **Observed (`runtime-probed`, seed 1, day 2):** `alerts` 18 → 12 and `deadlines` 7 → 6, while `observability.notes[0]` reads `"0 record(s) are missing from this report at the 'missing' level."`
- **Cause:** `src/farmbench/runner/observability.ts#applyObservability` computes `omitted` from `fields`, `herds`, `workOrders` and `notices` only; `alerts` and `deadlines` are omitted from the count. `applyAgentObservability` has the same issue for its own filtered arrays in some paths.
- **Live caller chain:** as F-02.
- **Fix:** include `alerts` and `deadlines` in `omitted` (or emit separate `alertsOmitted`/`deadlinesOmitted` counts) and derive the note from the full projected diff.

### F-05 — Medium — Missing fidelity thins static catalogues

- **Observed (`runtime-probed`, seed 1, day 1):** `get_info_network` under `missing` returned `catalogue.sensors` 5 → 4 and `catalogue.events` 5 → 2.
- **Cause:** `MISSING_RECORD_KEYS` in `src/farmbench/runner/observability.ts` includes `sensors` and `events`, so `applyAgentObservability` treats catalogue/reference arrays like farm-state records.
- **Live caller chain:** `dispatcher.ts#invokeTool` → `observationWithSessionContext` (line 345) → `applyAgentObservability`.
- **Fix:** exclude catalogue/reference containers (`catalogue`, `reference`, `guides`, `definitions`) from omission, or pass them as `protectedKeys`; add a test that static reference rows are never dropped by `missing`.

### F-06 — Medium — `observability.reportKey` is published but never consumed

- **Observed (`source-verified`):** a repository-wide `rg "reportKey"` finds only `src/farmbench/runner/observability.ts` (publish) and tests. `src/farmbench/runner/results.ts`, `rankability.ts`, `season/`, and `persistence/run-manifest.ts` group/record fidelity through `observability` / `observabilityLevel`, not `reportKey`.
- **Cause:** `observabilityReportKey` has internal callers only; its output is a dead-end metadata field.
- **Docs claim:** `lat.md/providers.md#Fidelity and perturbation` says the key lets "results group by fidelity without exposing the raw seed".
- **Fix:** consume `reportKey` in result/board grouping and persist it in attempt rows, or remove the grouping claim and mark the key as display-only. Add a test that the published key is actually used by the grouped result path.

### F-07 — Medium — `missing` fidelity is silently downgraded in the scenario library

- **Observed (`source-verified`):** `src/farmbench/runner/scenario-library.ts#runScenario` computes `observabilityLevel = driver.runConfig?.observabilityLevel ?? scenario.observability ?? 'full'` and then maps `observabilityLevel === 'missing' ? 'full' : observabilityLevel`. `assertScenarioLibrary` bounds scenario observability to `full|noisy|delayed`.
- **Impact:** a run labelled `missing` through a named scenario executes with full fidelity. `lat.md/runner-scripts.md` documents the mapping, but the public scenario path cannot produce missing-fidelity evidence.
- **Fix:** extend scenario validation to four levels, or reject `missing` loudly; if the downgrade is intentional, label the executed level explicitly as `effectiveObservability` in the scenario result.

### F-08 — Low — `noticeCount` is not corrected at `missing` despite the docs

- **Observed (`runtime-probed`, seed 1, day 5):** `noticeCount = 29`, `notices.length = 23`, `noticesShown = 23`. The note explains `noticeCount` is pre-omission, but `lat.md/providers.md#Fidelity and perturbation` says missing "republishes corrected counts".
- **Cause:** `applyObservability` keeps `noticeCount` unchanged and adds `noticesShown`; `actionableNotices` and `noticesDropped` also remain unfiltered.
- **Fix:** make docs match the code (document `noticesShown` vs pre-omission `noticeCount`), or report a projected count and keep the original under an explicit name.

### F-09 — Low — `get_observation` full envelope adds keys beyond raw `buildObservation`

- **Observed (`runtime-probed`, seed 1):** full `get_observation` returns `stateHash`, `navBasis`, `evidenceStatusSummary`, `rumours`, `rounds` and `phaseLocks` in addition to raw `buildObservation` fields. No observation value was changed; `systems` differed only because raw build was called without session `systemNames`.
- **Impact:** `lat.md/providers.md` says `full` returns the input untouched; that is true for `applyObservability`, not for the tool envelope.
- **Fix:** document the additive envelope fields or move them under a `meta` object.

### F-10 — Low — `get_observation.mode` is not schema-constrained

- **Observed (`source-verified`):** `src/farmbench/tools/registry/observe.ts#observeToolEntries` publishes `mode: { "not": { "type": "null" } }` rather than `enum: ['full', 'delta']`. `src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs` treats every value except `'delta'` as `full`.
- **Impact:** a model can request an invalid mode and silently receive a full observation while believing it asked for a delta.
- **Fix:** publish an enum schema and reject other values with `VALIDATION_ERROR`; add a test for `mode: 'bogus'`.

## Verified non-findings

- All helpers named by the docs (`applyObservability`, `applyAgentObservability`, `observabilityReportKey`, `OBSERVABILITY_LEVELS`, `parseObservabilityLevel`, `isObservabilityLevel`) have live callers; none is zero-caller.
- `full` returns the same observation reference from `applyObservability`.
- Noisy preserves ids/counts and keeps zone copies and herd `detail` consistent with their parent.
- Action + settlement is identical (`stateHash`, `navCents`, `cashCents`, clock) across all four levels for a fixed-seed `buy_sensor` + 8-phase probe.

## Implementation status (2026-12-31)

All ten audit findings are implemented and verified in the current tree. No finding is left partially implemented or parked as future work.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | **Implemented and verified** | `src/farmbench/runner/observability.ts#projectValue` (delayed array predicate restricted to bare root arrays and explicit `recordedDay`/`createdDay`/`loggedDay` via `#recordedAbsoluteDay`; `CURRENT_DAY_KEYS` still filter notices/postings/events/transcript) | New test `delayed read tools keep scheduled and future-dated records` in `tests/unit/runner/observability-fidelity-contracts.test.ts`; `get_chain_audit` rows 31/31, `get_elevator_slots` 7/7, `get_lease_status` byte-identical under full vs delayed (seed 1). |
| F-02 | High | **Implemented and verified** | `src/farmbench/runner/observability.ts#applyObservability` missing branch now applies `#pruneDangling` over the complete projected observation after the targeted slice prunes | Existing `missing omits dependent views and alerts for omitted records` (seed `probe-seed-3`) now passes; probe also confirms `H-001`/`F-001` are absent from the whole projected view, including `sales.processing.quotes`. |
| F-03 | High | **Implemented and verified** | `src/farmbench/runner/observability.ts#resolveMetricKey` + `#READ_TOOL_METRIC_ALIASES` (camel/snake aliases including `waterMm`, `water_mm`, `soil_water_mm`, `gdd`, `health_pct`, `feed_reserve_kg`, `water_reserve_l`, and `soil`/`zoneSoils` `temperatureC`) | New test `noisy get_fields soil water matches the observation draw`; probe seed 1: observation `soilWaterMm` 137.63, `get_fields` `soil.waterMm` 137.63, temperature 10.1 = 10.1. |
| F-04 | Medium | **Implemented and verified** | `src/farmbench/runner/observability.ts#applyObservability` — `omitted` now includes `alerts` (after dangling prune) and `deadlines`; deadlines are also pruned for dangling references | New test `missing omission note counts every omitted array`; seed-1 day-1 note matches the actual removed alert/deadline count. |
| F-05 | Medium | **Implemented and verified** | `src/farmbench/runner/observability.ts#STATIC_REFERENCE_KEYS` + `ProjectionContext.staticReference`; omission is disabled while traversing `catalogue`/`catalog`/`reference`/`references`/`guides`/`definitions` | New test `missing does not thin static reference catalogues`; `get_info_network.catalogue.sensors` 5/5, `events` 5/5 under full vs missing (seed 1). |
| F-06 | Medium | **Implemented (prior work, verified)** | `src/farmbench/runner/observability.ts` no longer publishes `reportKey` (the dead grouping key was removed); `lat.md/providers.md` now says results group by `provenance.observability`; `results.ts`/`rankability.ts`/`run-manifest.ts` carry `observability` | `rg "reportKey" src/ lat.md/` returns no matches; `agent-surface.test.ts` asserts `observability` has no `reportKey`. |
| F-07 | Medium | **Implemented (prior work, verified)** | `src/farmbench/runner/scenario-library.ts#assertScenarioLibrary` accepts all four levels; `#runScenario` passes `observabilityLevel` through without `missing→full` downgrade | `assertScenarioLibrary` validation line allows `full|noisy|delayed|missing`; `runScenario` assigns `const observability: ObservabilityLevel = observabilityLevel`. |
| F-08 | Low | **Implemented (docs match code, verified)** | `lat.md/providers.md#Fidelity and perturbation` no longer claims missing "republishes corrected counts"; the model keeps `noticeCount` as the pre-omission count and publishes `noticesShown`, and the missing note explains the distinction | Verified against `applyObservability` note text (`noticeCount (...) ... noticesShown (...)`). |
| F-09 | Low | **Implemented** | `lat.md/providers.md#Fidelity and perturbation` now documents the additive `get_observation` envelope (`stateHash`, `stateHashFamily`, `rawStateHash`, `navBasis`, `evidenceStatusSummary`, `rumours`, dispatcher `rounds`/`phaseLocks`) and states they never alter projected values | Documentation check; raw observation transform remains identity (`applyObservability(full) === obs`). |
| F-10 | Low | **Implemented and verified** | `src/farmbench/tools/registry/observe.ts` — `get_observation` now publishes a hand-written `schemaWithExtraArgs` schema with `mode: { type: 'string', enum: ['full','delta'] }`; `src/farmbench/runner/dispatcher.ts` skips observation projection for failed tool results | New test `get_observation rejects an invalid mode instead of serving full`; `{ mode: 'bogus' }` returns `VALIDATION_ERROR` at all four levels. |

### Commands run

- `bun test tests/unit/runner/observability-fidelity-contracts.test.ts` — **13 pass, 0 fail**.
- `bun test tests/unit/runner/observability-zone-parity.test.ts` — **2 pass, 0 fail**.
- `bun test tests/unit/runner/agent-surface.test.ts` — **15 pass, 1 fail** (pre-existing, unrelated `src/farmbench/engine/observe.ts:486` `futureOrder.machineId` on a test fixture without a machine id; no file touched by this work).
- `bunx biome check src/farmbench/runner/observability.ts src/farmbench/tools/registry/observe.ts src/farmbench/runner/dispatcher.ts tests/unit/runner/observability-fidelity-contracts.test.ts` — **no errors** (2 pre-existing shadow-variable warnings).
- `bun run lat check` — exits 1 with 281 pre-existing repo errors; **no `lat.md/providers.md` errors**.

### Intentional behaviour changes

- Delayed read-tool projection no longer deletes scheduled/due rows; only bare root arrays and explicit logged-day records are date-filtered (plus the existing `notices`/`postings`/`events`/`transcript`/`activity` containers).
- `get_observation` now rejects any `mode` other than `full`/`delta` with `VALIDATION_ERROR` instead of silently serving `full`.
- Failed tool invocations no longer run fidelity projection over their error payloads.
