# Findings and fixes

Source re-derivation on 2026-12-28 against the current tree. Evidence class is `source-verified` for every finding; no runtime probe was run. Findings are severity-ranked.

## Findings

### F-01 — Medium — `missing` observability drops alerts and deadlines without a count

- **Location / symbol:** `src/farmbench/runner/observability.ts#applyObservability` (missing branch) and `#withoutRecord`; `src/farmbench/engine/observe.ts#Observation`.
- **Caller chain:** `providers/prompt.ts#buildDayPrompt` and `runner/dispatcher-transcript.ts#observationWithSessionContext` → `applyObservability(observation, {level, seed})`.
- **Persisted before/after state:** no state change; the observation object loses ~20% of `alerts` and `deadlines` (deterministic per seed+level+id).
- **Disclosure evidence / gap:** the returned observation publishes `noticesShown` and an `observability.notes` count for *all* omitted records, but no `alertsShown`/`deadlinesShown` or omitted-alert count. `buildDayPrompt` computes `unobservableCriticalAlerts` (up to 8, `presentInPrompt:false`) only on the internal `PromptWindow`, so the agent-visible observation cannot distinguish "no alerts" from "alerts dropped". `lat.md/providers.md` additionally says `missing` drops fields, herds, work orders and notices — source drops alerts and deadlines too.
- **Severity:** Medium (an unseen critical alert or deadline can read as an all-clear).
- **Fix:** in `applyObservability`'s `missing` branch, publish `alertsShown`, `deadlinesShown`, `alertsOmitted`, `deadlinesOmitted` (and per-severity omitted counts) alongside `noticesShown`; add the same fields to `Observation` and `ObservationDelta`; update `lat.md/providers.md`.
- **Positive regression:** build an observation with 1 high alert + 1 deadline under `level:'missing'` where the id draws omitting; assert `alertsOmitted === 1` and `deadlinesOmitted === 1` are present and that the prompt window records it.
- **Negative regression:** at `level:'full'`, assert none of the new omitted fields are non-zero and `alertsShown === observation.alerts.length`.

### F-02 — Medium — notices carry no published severity; the 100-notice cap is not severity-ranked

- **Location / symbol:** `src/farmbench/engine/observe-views.ts#buildObservationTail` (notice mapping around `noticeEnablingTool(notice).enablingTool`); `src/farmbench/engine/observe-alerts.ts#noticeSeverity`; `src/farmbench/engine/observe.ts#NoticeObservation`.
- **Caller chain:** `observe.ts#buildObservation` → `observe-views.ts#buildObservationTail` → `noticeEnablingTool` → `noticeSeverity`, whose return is discarded.
- **Persisted before/after state:** no state change; the `notices[]` row lacks severity.
- **Disclosure evidence / gap:** `noticeSeverity(code)` is called inside `noticeEnablingTool` and returned on the object, but the mapper destructures only `.enablingTool`, and `NoticeObservation` has no `severity` field. The 100-notice cap (`MAX_OBSERVED_NOTICES`) prioritises only pond notices then takes the newest, so a high-severity non-pond notice can drop purely by age with only a total `noticesDropped` count.
- **Severity:** Medium (severity not visible on the notice surface; a high-severity notice can be dropped).
- **Fix:** add `severity` to `NoticeObservation` (and `NoticeState` projection) populated from `noticeSeverity(notice.code)`; include it in the notice mapper; rank the notice cap by severity then recency; publish `noticesDroppedBySeverity`.
- **Positive regression:** emit a high-severity notice older than 100 newer low-severity notices; assert it survives the cap and carries `severity:'high'`.
- **Negative regression:** assert a low-severity notice still sorts after a high-severity one and that dedup keeps the first id.

### F-03 — Medium — fail-closed `validateRegisteredToolReferenceStrict` has zero callers

- **Location / symbol:** `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict`, `#validateRegisteredToolReference`, `#assertRegisteredToolsInstalled`.
- **Caller chain:** live callers are `observe-alerts.ts#mappedNoticeTool`, `#domainAlert`, `#namedDeadlines`, `#finalizeAlert`, `observe.ts` forced-window deadline mapping, and several read tool handlers — all use `validateRegisteredToolReference`, which *passes through* any reference when `installedToolNames === undefined`.
- **Persisted before/after state:** none.
- **Disclosure evidence / gap:** `rg` finds only the declaration of the strict variant. In production the registry side-effect installs names at module import, so real sessions are installed; any observation path that builds state without importing `tools/registry.ts` (bare-state builders, tests, replay tooling that skips registry import) will publish an unvalidated forged reference rather than `UNKNOWN_TOOL`.
- **Severity:** Medium (the documented fail-closed guarantee is unreachable; the `UNKNOWN_TOOL` path requires the non-strict pass-through not to trigger).
- **Fix:** replace the live callers' `validateRegisteredToolReference` with `validateRegisteredToolReferenceStrict` on the observation/notice/deadline assembly path, or make `validateRegisteredToolReference` fail closed unless explicitly passed a `{fixture:true}` flag; add a `fail-closed` test asserting `UNKNOWN_TOOL` before install.
- **Positive regression:** with `installedToolNames === undefined`, `validateRegisteredToolReferenceStrict('forged_tool')` returns `{ok:false, reason:'UNKNOWN_TOOL'}`.
- **Negative regression:** after `installRegisteredToolNames([{name:'manage_livestock'}])`, both `manage_livestock` and `manage_livestock action:shelter` validate `ok:true`.

### F-04 — Low — `assertFrostHarvestGateParity` has zero production callers

- **Location / symbol:** `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` (line 1603); live gate `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (line 863).
- **Caller chain:** `frostHarvestGateForField` calls `frostHarvestGate` directly; `rg` finds no caller of the parity assertion in `src/` or `tests/`.
- **Persisted before/after state:** none.
- **Disclosure evidence / gap:** `lat.md/weather.md` claims the assertion pins parity; it is inert. Because `frostHarvestGateForField` delegates to the same `frostHarvestGate`, parity currently holds structurally, so this is a guard-liveness gap, not a live divergence.
- **Severity:** Low (historically carried forward; still open).
- **Fix:** call `assertFrostHarvestGateParity` inside `frostHarvestGateForField` (or the work-order harvest gate) with the delegate's verdict, failing closed on divergence.
- **Positive regression:** build a candidate object differing in `qualityRisk` and assert the assertion throws; the real `frostHarvestGateForField` result passes.
- **Negative regression:** assert `frostHarvestGateForField` and `frostHarvestGate` produce identical `gated`/`requiresOverride`/`qualityRisk`/`warnings` for a frost input.

### F-05 — Low — truncation floor loses critical alerts 9..25 when >25 critical alerts exist

- **Location / symbol:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor` (uses `observation.alerts.filter(isCriticalAlert).slice(0,8)` plus `dropped` from the trim step).
- **Caller chain:** `buildDayPrompt` trim step `alerts` drops beyond `MAX_PROMPT_ALERTS` (25) and reports them in `droppedAlertSlice`; `truncatePromptToFloor` only receives `droppedAlertSlice`.
- **Persisted before/after state:** none.
- **Disclosure evidence / gap:** when 25+ critical alerts survive the trim step, alerts ranked 9..25 appear in `criticalAlerts`? No — only 8 are emitted; and because they were not dropped by the trim step they are absent from `droppedCritical` and from `promptWindow.droppedCriticalAlertIds`. Their enabling tools still appear in `criticalEnablingTools`. The individual cause/id/deadline is lost under overflow.
- **Severity:** Low (extreme alert fan-out plus context overflow).
- **Fix:** in `truncatePromptToFloor`, build `droppedCritical` from all critical alerts not in the 8 emitted, not only from the trim-dropped slice; report their ids in `promptWindow.droppedCriticalAlertIds`.
- **Positive regression:** construct 30 critical alerts and force the floor; assert `criticalAlerts.length === 8` and `droppedCritical.length === 22` with all ids present.
- **Negative regression:** with 5 critical alerts, assert no `droppedCritical` entry is produced and ids match exactly.

### F-06 — Low — several progressive window alerts have no structured deadline or data

- **Location / symbol:** `src/farmbench/engine/observe-alerts.ts#domainAlert` (accepts id, message, enablingTool, severity only) and `#domainObservationAlerts` broiler heat window / colostrum / withdrawal / feedlot heat alert sites.
- **Caller chain:** `observe-views.ts#buildObservationTail` → `domainObservationAlerts` → `domainAlert`.
- **Persisted before/after state:** none.
- **Disclosure evidence / gap:** these alerts encode their window only in free text ("in N day(s)") and encode the entity only in the id/message; no `deadlineDay`, `data` or `affectedIds`. The agent must parse text, and the prompt floor's `droppedCritical.deadlineDay` / `nearestDeadlines` cannot include them.
- **Severity:** Low.
- **Fix:** extend `domainAlert` with an `extra?: Partial<AlertObservation>` parameter; set `deadlineDay` and `data: { herdId }` (or the target entity id) for each window alert; set `data` for every domain alert.
- **Positive regression:** at a seeded hot day, assert the broiler heat alert has `deadlineDay === clock.day + hotDay` and `data.herdId === herd.id`.
- **Negative regression:** assert an alert with no window still omits `deadlineDay` rather than setting a fabricated value.

### F-07 — Low — `get_notices` read tool omits the observation's enabling-tool mapping

- **Location / symbol:** `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_notices` at order 5) → `optionalPage(state, input, state.notices)`.
- **Caller chain:** dispatcher read path → `observationWithSessionContext` (`applyAgentObservability`) only; no `noticeEnablingTool` enrichment.
- **Persisted before/after state:** none.
- **Disclosure evidence / gap:** `get_notices` returns raw `NoticeState` (which may lack `enablingTool` for code-mapped notices) whereas `buildObservation` derives `enablingTool` via `noticeEnablingTool`. A caller that pages notices through the read tool sees a weaker disclosure than `get_observation`.
- **Severity:** Low.
- **Fix:** map `state.notices` through `noticeEnablingTool` (and include the severity fix from F-02) before paging in the `get_notices` handler.
- **Positive regression:** a notice whose code maps to a tool returns that `enablingTool` from `get_notices`.
- **Negative regression:** an unmapped code returns the notice without an `enablingTool` key.

### F-08 — Low — delta observations drop the observability metadata block

- **Location / symbol:** `src/farmbench/engine/observe.ts#observationDelta` (returns a delta object without `observability`).
- **Caller chain:** `runner/dispatcher-transcript.ts#observationWithSessionContext` with `mode:'delta'`.
- **Persisted before/after state:** none.
- **Disclosure evidence / gap:** a `get_observation({mode:'delta'})` at `missing`/`delayed` level returns changes without the `observability` level/notes, so the agent loses the missing-record caveat on delta reads.
- **Severity:** Low.
- **Fix:** carry `observability` (and any omitted-count fields from F-01) into the delta return type.
- **Positive regression:** delta at `level:'missing'` includes `observability.level === 'missing'` and the omitted-count note.
- **Negative regression:** delta at `full` includes no `observability.notes`.

### F-09 — Low — prompt floor deadline slice assumes sorted deadlines; forced-window row is appended last

- **Location / symbol:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor` (`deadlines: observation.deadlines.slice(0, 8)`); `src/farmbench/engine/observe.ts#buildObservation` (`publishedDeadlines` = sorted `deadlines` + unsorted `forcedDeadline`).
- **Caller chain:** `buildDayPrompt` → `truncatePromptToFloor`.
- **Persisted before/after state:** none.
- **Disclosure evidence / gap:** the forced-liquidation deadline is appended after the sorted list and is the first row dropped by the 8-item slice.
- **Severity:** Low.
- **Fix:** sort `publishedDeadlines` by `daysUntil` before publication, or give forced-window rows priority in the floor slice.
- **Positive regression:** a forced-window deadline plus 10 nearer obligations still appears in the floor `deadlines`.
- **Negative regression:** the floor's `deadlines` remain ordered by `daysUntil` and no duplicates appear.

## Resolved since prior audit

| Prior finding | Status | Current gap / implementing symbol |
|---|---|---|
| Prior `F-01` — `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` has no reference in `src/` beyond its declaration | **Still open** (re-verified) | `rg` over `src/` finds 1 occurrence: the declaration at `weather.ts:1603`. The live gate `water-operations.ts#frostHarvestGateForField` delegates to `frostHarvestGate` without invoking the parity assertion. |

No prior finding is resolved in this pass; all other prior findings (only F-01 existed) are carried forward, and F-02..F-09 are new.

## Notes

- Prior report contents replaced; this pass re-derives from the current tree only.
- No runtime probes were performed.
