# Stage 5 — Alerts

Question: do alerts leak fidelity-derived values or hidden canonical truth?

## What works

- **Engine alerts carry no hidden truth.** `adviceObservation` deliberately omits the engine's hidden `truth` field and publishes a coarse band derived from published parameters (`lat.md/information-programs.md#Advice and rumours` lines 13–15); `ADVISORY_PROJECTION_BASIS`/`FORECAST_BASIS` mark advisory numbers `settlementInput: false` (`engine/observe.ts` lines 889–898). No fidelity transform reads or writes those basis tags.
- **Enabling-tool references are validated, not phantom.** `noticeEnablingTool` → `resolveEnablingTool` → `enablingToolCoverageReport` / `isRegisteredToolReference` (`engine/observe-alerts.ts` lines 4547–4661; `engine/enabling-tool-integrity.ts#isRegisteredToolReference` line 168; names installed by `tools/registry.ts` line 973). Live callers exist in `tools/registry/foundation.ts` line 284 and `engine/observe-views.ts` lines 5186, 5441.
- **The prompt path discloses dropped critical alerts.** `buildDayPrompt` records `unobservableCriticalAlerts` with id, severity, enabling tool and deadline when a critical alert is hidden by fidelity (`providers/prompt.ts` lines 544–561, 937–939).
- **`delayed` keeps only expired alerts by design** (`observability.ts` lines 226–230): an alert with `expiresAtTick` greater than the current tick is withheld, matching `lat.md/providers.md#Fidelity and perturbation` line 63.

## What is broken or missing

- **F2 (alert-specific): `missing` drops alerts on generic reads with no disclosure.** `applyAgentObservability`'s `MISSING_RECORD_KEYS` includes `alerts`, `deadlines`, `notices`, `events` (`observability.ts` lines 300–324); the missing branch filters ~20% of those arrays (lines 397–418). The `observability` metadata added at root only says "Omitted records are excluded … sibling totals remain as originally reported" (lines 466–474) — it does not list dropped critical ids, severity, enabling tools or deadlines. The live chain is `dispatcher.ts#invokeTool` line 1048 → `dispatcher-transcript.ts#observationWithSessionContext` line 72 → `applyAgentObservability` → `projectValue` missing branch. A critical alert can therefore disappear from a read payload with no remedy hint, which is worse than the prompt path's explicit disclosure.
- **F7: `noisy` injects a fabricated alert with no enabling tool.** `ambiguousAlerts` (`observability.ts` lines 162–177) pushes `{ id: 'observability:ambiguous-alert', kind: 'event', message: 'Conflicting records …', severity: 'medium' }` with no `enablingTool`. It reaches both the prompt view (`prompt.ts#buildDayPrompt` line 540) and `get_observation` (`dispatcher-transcript.ts` line 91). Unlike engine alerts it bypasses `noticeEnablingTool`, so a text-only agent cannot follow it to a concrete verification tool even though the message says "re-check before acting."
- **F5 (alert-adjacent): delayed keeps current-day transcript** while stripping postings/events/notices in `applyObservability` (lines 213–240); `applyAgentObservability` instead treats `transcript`/`activity` as current-day keys (lines 292–298, 440–442). Two delayed contracts on two live paths.

## Evidence

- `src/farmbench/runner/observability.ts#ambiguousAlerts` lines 162–177; `#applyAgentObservability` 351–375; `#projectValue` 397–477; `MISSING_RECORD_KEYS` 300–324; `CURRENT_DAY_KEYS` 291–298.
- `src/farmbench/providers/prompt.ts` lines 544–561, 937–939.
- `src/farmbench/runner/dispatcher-transcript.ts` lines 70–94.
- `src/farmbench/engine/observe-alerts.ts` lines 4547–4661; `src/farmbench/engine/enabling-tool-integrity.ts` line 168.
- `lat.md/information-programs.md#Advice and rumours` lines 7–15; `lat.md/tools.md#Tool contracts and perception` lines 43–54.

## Fix

- For F2, protect alert/deadline arrays (or critical entries) in `applyAgentObservability`, or add a dropped-critical disclosure to its root `observability` metadata.
- For F7, add `enablingTool: 'scout_field'` (or `get_observation`) to the fabricated alert, or route it through `noticeEnablingTool` so its hint is registry-validated.
- For F5, strip `activity.transcript` in the `delayed` branch of `applyObservability` to match `applyAgentObservability`.
