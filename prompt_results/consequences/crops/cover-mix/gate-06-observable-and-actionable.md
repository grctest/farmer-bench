# Gate 6 — Observable and actionable (`cover_mix`)

Verdict: **Partially pass** [source-verified]. Biomass, stage and the termination window are disclosed on status reads, and every published `enablingTool` resolves to a registered tool. There is no seed-set risk, frost, or termination-deadline alert, and the primary whole-field path has no push alert at all.

## Trace tuple

- **Public tool/action and schema**: `get_intercrop_status`, `get_field_status`, `get_crop_guide`, `get_observation`; recovery verbs `terminate_intercrop`, `terminate_crop`, `graze_cover_crop`.
- **Registration/availability predicate**: `get_intercrop_status` phase `*`, readOnly; `get_field_status`/`get_crop_guide` phase `*` in `observe`.
- **Handler**: `intercroppingToolEntries` (status), `getFieldStatus`, `getCropGuide`; alert producers `intercropAlerts`, `coverTerminationReady`, `salesAlertEnablingTool`.
- **Engine mutation**: none (read-only).
- **Scheduler/Night caller**: `buildObservationTail` merges `intercropAlerts` each round [`observe-views.ts` 5053].
- **Persisted state**: read from `intercrop`, `forageKgHa`, `cropStand`, `serviceCreditPostedYearIndex`, `weedSeedbank`.
- **Observation/alert**:
  - Field view `coverMix` for a whole-field stand: `forageKgHa`, `stage`, `nextTool: terminate_crop`, `serviceCreditCents`, `terminationWindow {season:'spring', startDay:60, endDay:151}` [source-verified: `observe-views.ts` 3441-3459].
  - `get_field_status` adds `nitrogenCreditPotentialLbAc = 38 × GDD fraction`, `unsellable: true`, `harvestMeans: 'termination_or_grazing'`, `economicLoop`, `enablingTool: terminate_crop`, and the posted watermark when present [source-verified: `src/farmbench/tools/registry/observability.ts` 1122-1163].
  - Crop guide bulletin: planting window, `interseedAllowed`, seed rates, N credit, service credit, termination window [source-verified: `observability.ts` 1861-1879].
  - `intercrop:<field>` low-severity "still standing" event for an intercrop or whole-field stand, plus `intercrop:graze_floor` / `intercrop:no_herd` medium events [source-verified: `intercropping.ts` 535-561].
  - `field:<id>:cover_ready` medium alert, but only when `field.intercrop` exists and is ≥30 days old; message names termination or grazing, `enablingTool: terminate_intercrop` [source-verified: `observe-alerts.ts` 2016-2028, 4618-4620].
- **Recovery action**: terminate or graze, both named.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: n/a (read-only).
- **Exact source symbols**: `coverMixStageForStand`, `intercropAlerts`, `coverTerminationReady`, `salesAlertEnablingTool`, `noticeEnablingTool`.
- **Evidence class**: source-verified.

## Failures

- **F-11 (Medium): no seed-set, frost or termination-deadline alert.** Nothing in `observe-alerts.ts` raises a cover-specific deadline or seed-set risk; the only cover alert has no `deadlineDay` and fires from a 30-day-minimum age, not from biomass, stage or weather.
- **F-11 (Medium): the whole-field cover has no push alert.** `field:<id>:cover_ready` requires `field.intercrop`; a stand planted through `plant_field` never gets it. It appears only in the pull-based field view and the low-severity observation-tail event.
- **F-11 (Medium): enabling-tool detour.** `intercropAlerts` names `terminate_intercrop` for a whole-field stand, but that tool refuses with `ENABLING_TOOL_REQUIRED` pointing at `terminate_crop` when no intercrop seam exists [`intercropping.ts` 535-541; `registry/intercropping.ts` 113-124].
- **F-11 (Low): optimistic credit display.** `observe-views.ts` publishes `serviceCreditCents = 5,000 × acres` for any standing cover, with no posted/unposted state; only `observability.ts` adds `serviceCreditPostedYearIndex`.
- **Positive:** `enablingTool` names used here (`terminate_intercrop`, `terminate_crop`, `get_intercrop_status`, `buy_livestock`) all resolve in the registry, and `noticeEnablingTool` normalizes them.
