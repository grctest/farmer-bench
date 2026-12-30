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
