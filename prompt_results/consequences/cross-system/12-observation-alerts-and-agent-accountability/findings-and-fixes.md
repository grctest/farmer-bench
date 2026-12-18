# Findings and fixes - observation, alerts and agent accountability

Evidence classes: **source-verified** (read in `src/farmbench/**` this audit), **committed-artifact** (`lat.md/**`, `README.md`, `CHANGELOG.md`), **historical** (prior `prompt_results/**` only). No runtime-probed claim exists in this document.

No Critical or High finding was source-verified. Two Medium and nine Low findings follow.

## Resolved since prior audit

The previous report in this folder is historical only. Its three findings are dispositioned against current source:

- **Prior F-12-01 - "`critical` severity branch in `isCriticalAlert` is unreachable" - still open, reframed as OBS-04.** The branch is not unreachable: `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` writes `'critical'` into `AlertObservation.severity` through a cast (`zone-observation.ts:50-55`), and `alertPriority` ranks it at 0 (`observe-alerts.ts:4674-4684`). The current gap is that the declared type `EventState['severity']` (`observe.ts:2012`) omits the value, so the branch is untyped rather than dead. No implementing symbol resolved it.
- **Prior F-12-02 - "truncation retains only eight dropped critical alerts and eight warnings" - partially resolved.** `src/farmbench/providers/prompt.ts#truncatePromptToFloor` now aggregates `criticalEnablingTools` from every critical alert in the observation and every dropped critical alert before slicing (`prompt.ts:423-428`), so the prompt payload no longer loses enabling tools beyond the first eight. The machine-readable `PromptWindow` still slices `droppedCriticalAlertIds`, `droppedDeadlineAlertIds` and `droppedCriticalEnablingTools` to eight (`prompt.ts:227-230,734-743,908-916`), so the remainder is tracked as OBS-07.
- **Prior F-12-03 - "prompt-slice functions are module-private" - still open as OBS-10.** `selectPromptAlerts` and `truncatePromptToFloor` remain non-exported `function` declarations (`prompt.ts:282,378`).

## Findings

### OBS-01 - Medium - Notice stable-id invariant checks a synthetic key, not the persisted notices

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/tick.ts:110-115` calls `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission` with `SUMMARY-${yearIndex}-${day}-${phase}`; the helper (`invariants-notice-dedup.ts:55-95`) only tests that one key against `current.notices`. `src/farmbench/core/ids.ts#uniqueNoticeId` delegates to `#uniqueId` (`ids.ts:271-280,345-360`), which returns `base-2`, `base-3` on collision rather than deduping.
- **Caller chain**: any producer -> `state.notices` -> `runTick` -> env-gated check. A suffixed twin survives because no producer's own event key is ever asserted.
- **Persisted before/after**: before, `notices = [N]`; a second emission of the same event key yields `notices = [N, N-2]`; the invariant passes in a default run (and also under the flag, since neither id starts with `SUMMARY-`).
- **Disclosure evidence**: `lat.md/compliance-trade.md#Records and logbooks` says the invariant "rejects a suffixed twin when summary validation is enabled"; that is true only for the synthetic key.
- **Exact fix**: give `NoticeState` a persisted `eventKey` written by producers through `stableNoticeId`, then in `runTick` replace the synthetic call with an assertion over the real list: every `notice.id === stableNoticeId(notice.eventKey)` and every `eventKey` unique. Keep the flag off the default path by making the check O(notices) and part of `assertSummaryInvariants`.
- **Positive regression**: emit the same event key twice in one tick (e.g. two calls to the settlement that writes `NOTICE-X`); after the fix, `invokeTool` twice then `endPhase` must throw a `TypeError` naming the twin, and with correct producer code the state holds exactly one notice with id `NOTICE-X`.
- **Negative regression**: two genuinely distinct events whose ids end in digits (`NOTICE-A-1`, `NOTICE-A-2`) must persist unchanged and `computeNav` must be identical before and after, because event keys differ even though `noticeDedupReport` would group them.

### OBS-02 - Medium - Frost harvest gate parity compares a function with itself

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/water-operations.ts:811-850` (`frostHarvestGateForField`) computes `candidate = frostHarvestGate({cropId, forecastMinC, override, protectedBufferC})` and then calls `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity(candidate, {same input})`; the assertion (`weather.ts:1528-1556`) recomputes `canonical = frostHarvestGate(input)`.
- **Caller chain**: harvest/irrigation frost path -> `frostHarvestGateForField` -> parity assertion. Because `frostHarvestGate` is pure, `candidate` and `canonical` are always structurally equal, so the assertion cannot throw for any input.
- **Persisted before/after**: none; the assertion is read-only. The risk is a future fork of the threshold in one path going undetected.
- **Disclosure evidence**: `lat.md` describes the helper as pinning parity; the source proves self-comparison.
- **Exact fix**: derive the field verdict independently inside `frostHarvestGateForField` - direct comparison of the forecast against `FROST_CROP_HARDINESS_C[cropId]` plus `frostBufferC(field)`, producing the same `gated`/`requiresOverride`/`qualityRisk`/`warnings` contract - and pass that candidate to `assertFrostHarvestGateParity` against the canonical `frostHarvestGate`. Alternatively delete the assertion and document the single authority, but then N8's parity claim must be withdrawn.
- **Positive regression**: temporarily fork the field threshold (e.g. use `+1 C` instead of the hardiness table) in a unit scenario and assert `frostHarvestGateForField` throws `RangeError('frost harvest gate parity violated...')`.
- **Negative regression**: for a tender crop at or above hardiness and for a hardy crop below it, `frostHarvestGateForField` returns exactly `frostHarvestGate`'s fields, and the harvest work order is still gated/ungated identically (no state hash change on the normal path).

### OBS-03 - Low - Strict tool-reference validation has no caller

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict` (`enabling-tool-integrity.ts:137-144`). `rg` over the repository finds only its definition and its mention in the neighbouring comment.
- **Caller chain**: none. Live observation uses the non-strict `#validateRegisteredToolReference` (`enabling-tool-integrity.ts:152-165`), which passes every reference through while `installedToolNames` is undefined.
- **Persisted before/after**: none directly; a bare engine observation built before registry install can publish an unvalidated hint.
- **Disclosure evidence**: the audit prompt's coverage matrix names strict validation as the fail-closed path; the source shows no consumer.
- **Exact fix**: in `src/farmbench/engine/observe-alerts.ts#finalizeAlert` and `#noticeEnablingTool`, use `validateRegisteredToolReferenceStrict` when `installedRegisteredToolNames() !== undefined` (or unconditionally in session paths), or delete the helper and update the documentation. Do not weaken the non-strict pass-through used by bare fixtures.
- **Positive regression**: call `validateRegisteredToolReferenceStrict('nonexistent_tool')` with the registry installed and assert `{ok: false, reason: 'UNKNOWN_TOOL'}`; call it with `''` and assert `EMPTY_REFERENCE`; call with a registered tool and assert `ok: true`.
- **Negative regression**: `buildObservation(createRun(...).state)` in an engine-only fixture (no registry import) must still pass references through and produce the same hash as before, so fixture comparability is preserved.

### OBS-04 - Low - `AlertObservation.severity` type omits the runtime `critical` value

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/observe.ts:2012` declares `severity?: EventState['severity']`; `src/farmbench/engine/state/record-state.ts:131` is `'low' | 'medium' | 'high'`. `src/farmbench/engine/realism/zone-observation.ts:50-55` writes `'critical' as NonNullable<AlertObservation['severity']>`.
- **Caller chain**: `zoneBriefingAlerts` -> alert fan-in (`observe-views.ts:5034,5040`) -> `mergeAlertsById` -> prompt rank.
- **Persisted before/after**: none; observation only.
- **Disclosure evidence**: `alertPriority` (`observe-alerts.ts:4674-4684`) and `isCriticalAlert` (`prompt.ts:271-276`) both handle `critical`, which is correct at runtime but hidden from the type system.
- **Exact fix**: publish a named `AlertSeverity = 'critical' | EventState['severity']` in `observe.ts`, use it for `AlertObservation.severity`, and return `alert.severity === 'critical' ? 'critical' : ...` from `zoneBriefingAlerts` without a cast.
- **Positive regression**: a critical zone alert ranks before every high alert in `selectPromptAlerts` and appears first in `visibleToolNames`.
- **Negative regression**: low/medium/high ordering and the observation hash for a state with no critical zone alerts are unchanged.

### OBS-05 - Low - Forecast horizon alert ignores the crop year

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/observe-alerts.ts:3283-3301` uses `clock.day >= forecast.day + forecast.horizonDays`; `ForecastRecordState` carries `yearIndex`/`day`/`horizonDays` (`src/farmbench/engine/state/sensing-state.ts:88-99`).
- **Caller chain**: `domainObservationAlerts` -> `marketing:forecast:<id>` alert -> prompt.
- **Persisted before/after**: none; the forecast record is read only.
- **Disclosure evidence**: the alert is the only disclosure that a forecast is past its horizon; `lat.md/marketing-channels.md#Marketing plans` says forecasts remain pending until the target close is recorded.
- **Exact fix**: compare absolute days: `absoluteRunDay(clock.yearIndex, clock.day) >= absoluteRunDay(forecast.yearIndex, forecast.day) + forecast.horizonDays` (or store an absolute `expiresDay` on the record).
- **Positive regression**: a forecast at year 0 day 350 with horizon 30 is flagged on year 1 day 16 (absolute day 381), not never.
- **Negative regression**: a same-year forecast inside its horizon is not flagged, and no ledger or NAV field changes.

### OBS-06 - Low - Critical result preview truncates its own JSON

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview` and `#boundToolResultData` (`dispatcher-transcript.ts:185-281`); `MAX_CRITICAL_RESULT_PREVIEW_CHARS` is 1,200 (`src/farmbench/runner/limits.ts:26`).
- **Caller chain**: `invokeToolDispatch` -> `boundToolResultData(projected)` for every tool result (`dispatcher.ts:1054`).
- **Persisted before/after**: none; the bounded result is returned to the agent, not persisted.
- **Disclosure evidence**: the structured `critical` object is returned intact in the result (`dispatcher-transcript.ts:275`); only `preview` is sliced (`dispatcher-transcript.ts:266-269`).
- **Exact fix**: build the preview from independently bounded sections, e.g. `CRITICAL alerts: <json of first 8>` then `deadlines: <json of first 8>` then `+N more`, so each section is valid JSON and no later section is cut; or truncate each alert `message` before serializing.
- **Positive regression**: a 600 KiB read result with 20 critical alerts and 20 deadlines yields a `critical` object with 8 alerts, 8 deadlines, `alertsDropped: 12`, `deadlinesDropped: 12`, and a preview whose sections both parse as JSON.
- **Negative regression**: a 100 KiB result is returned unchanged (`boundToolResultData` returns `data` when the estimate is under the cap), and the `digest` of an oversized result still equals `canonicalHash(data)`.

### OBS-07 - Low - Dropped-critical disclosure in `PromptWindow` is capped at eight

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/providers/prompt.ts:227-230,734-743,908-916`.
- **Caller chain**: `buildDayPrompt` -> `PromptWindow` -> `promptWindowEvidence` in the provider transcript.
- **Persisted before/after**: none; window evidence is telemetry.
- **Disclosure evidence**: `criticalAlertsDropped` is the full count, but ids/tools past eight are absent; the truncation payload in the prompt itself covers all distinct enabling tools up to 25 (`prompt.ts:423-428`).
- **Exact fix**: add `droppedCriticalAlertCount` and `droppedDeadlineAlertCount` to `PromptWindow`, and publish all distinct enabling tool names (not sliced) or an explicit `droppedCriticalEnablingToolsOverflow` count.
- **Positive regression**: 20 dropped critical alerts produce a window with count 20 and a complete distinct tool list (or an explicit overflow count that sums to 20).
- **Negative regression**: a ≤8-dropped day keeps its current fields byte-identical.

### OBS-08 - Low - `delayed` observability hides active time-limited alerts without disclosure

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/runner/observability.ts:226-230` keeps an alert only when `expiresAtTick === undefined || expiresAtTick <= observation.tick`; the notes (`observability.ts:231-239`) mention postings, events and notices only. Active event alerts carry `expiresAtTick` from `src/farmbench/engine/observe-views.ts:4910`.
- **Caller chain**: `applyObservability` at the prompt boundary (`prompt.ts:540-543`) and the read projection (`dispatcher-transcript.ts:91-94`).
- **Persisted before/after**: none; canonical state is untouched.
- **Disclosure evidence**: the prompt window discloses hidden *critical* alerts (`prompt.ts:545-561`), not medium/high ones.
- **Exact fix**: count alerts removed by the expiry filter and append `N active alert(s) withheld until expiry at the 'delayed' level` to the notes, or shift their `expiresAtTick` by one day instead of removing them.
- **Positive regression**: a delayed observation with one active event alert publishes either the alert or an explicit withheld count of 1.
- **Negative regression**: `full` returns the input object unchanged (`observability.ts:190`) and the observation hash is identical.

### OBS-09 - Low - A forced-window deadline disappears when its enabling tool is unresolved

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/observe.ts:4287-4303` maps `forcedWindowDeadline(state)` and keeps it only when `validateRegisteredToolReference(forcedWindow.enablingTool).ok === true`.
- **Caller chain**: `buildObservation` -> `publishedDeadlines` -> `settlementBasis.persistedIds`.
- **Persisted before/after**: none; the state deadline persists, only the observation row is dropped.
- **Disclosure evidence**: the audit prompt requires a deadline to remain visible; a dead hint is a lesser failure than a hidden deadline.
- **Exact fix**: always publish the forced-window row, setting `enablingTool` only when it resolves and adding `unresolvedEnablingTool: <raw>` plus a `requires` explanation otherwise.
- **Positive regression**: with a forced window whose tool is unknown, `get_observation` still contains the deadline id, `severity`, `affectedIds`, and `unresolvedEnablingTool`, and its id remains in `settlementBasis.persistedIds`.
- **Negative regression**: a resolved tool produces the same row as today, with the same `enablingTool` and no extra key.

### OBS-10 - Low - Prompt-slice functions remain module-private

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/providers/prompt.ts:282` (`selectPromptAlerts`) and `:378` (`truncatePromptToFloor`).
- **Caller chain**: `buildDayPrompt` only.
- **Persisted before/after**: none.
- **Disclosure evidence**: `PromptWindow` publishes counters, so a verifier can read the outcome but cannot recompute it.
- **Exact fix**: export both through an ops-facing barrel (or add a pure `previewPromptSlice(session, options)` helper), keeping the default prompt bytes unchanged.
- **Positive regression**: an independent recomputation from the exported pure functions matches `window.droppedCriticalAlertIds` and `window.trimmedSections` on a busy-day fixture.
- **Negative regression**: `PROMPT_TEMPLATE_HASH` and the default run's prompt fingerprint are unchanged.

### OBS-11 - Low - Species-wide residue refusal is not pre-disclosed on sibling herds

- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/food-safety.ts:74-119` (`matchingResidueHerds`, `matchingWithdrawalActive`); alert derivation at `src/farmbench/engine/observe-alerts.ts:3171-3175`.
- **Caller chain**: product-sale handlers (`registry-livestock-sales.ts:777`, `markets.ts:1049`, `value-added-processing.ts:502,656,941`) -> gate; observation -> per-herd `withdrawal:<id>`.
- **Persisted before/after**: the sibling herd is unchanged; only the sale is refused.
- **Disclosure evidence**: no alert exists for the untreated sibling; the refusal code is the first disclosure.
- **Exact fix**: in `domainObservationAlerts`, when a lot-less species-wide residue hold applies, emit one alert per affected herd id (or one aggregate alert listing `affectedIds` and naming the treated source herd), with enabling tool `get_food_safety_status`.
- **Positive regression**: with herd A treated and herd B untreated of the same species, `get_observation().alerts` contains a residue warning naming both ids before any sale attempt.
- **Negative regression**: with complete lot lineage, only the source herd is named, and no cash, ledger or NAV field changes.

## Severity summary

| Id | Severity | Evidence class | One-line gap |
|---|---|---|---|
| OBS-01 | Medium | source-verified | Notice stable-id invariant is env-gated and synthetic |
| OBS-02 | Medium | source-verified | Frost-gate parity compares a function with itself |
| OBS-03 | Low | source-verified | Strict tool-reference validator has no caller |
| OBS-04 | Low | source-verified | Severity type omits runtime `critical` |
| OBS-05 | Low | source-verified | Forecast-horizon alert ignores `yearIndex` |
| OBS-06 | Low | source-verified | Critical preview JSON truncates mid-record |
| OBS-07 | Low | source-verified | `PromptWindow` dropped-critical disclosure capped at 8 |
| OBS-08 | Low | source-verified | `delayed` hides active expiring alerts silently |
| OBS-09 | Low | source-verified | Forced-window deadline dropped with unresolved tool |
| OBS-10 | Low | source-verified | Prompt-slice functions module-private |
| OBS-11 | Low | source-verified | Species-wide residue hold not pre-disclosed on siblings |
