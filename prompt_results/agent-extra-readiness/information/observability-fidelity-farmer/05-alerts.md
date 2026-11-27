# Stage 5 — Alerts

Do alerts leak fidelity-derived values or hidden canonical truth?

## What works

- `ambiguousAlerts` (`src/farmbench/runner/observability.ts:163-178`) adds one clearly-labelled medium-severity alert under `noisy`, seeded by `unitDraw`; it does not fabricate canonical events. **[source-verified]**
- `delayed` filters alerts by `expiresAtTick <= observation.tick` (`observability.ts:224-228`); `missing` may drop alert records (`MISSING_RECORD_KEYS` includes `'alerts'`, line 297). Both are presentation-layer omissions. **[source-verified]**
- `alertRanking`/`selectPromptAlerts` (`src/farmbench/providers/prompt.ts:391-395`) only deduplicates/ranks for display. **[source-verified]**

## What is broken / missing

- No fidelity-derived value is written into canonical notices: `lettersAlerts` and other alert producers read state and return views (`src/farmbench/engine/letters.ts:433`, `observe-views.ts:2884`); the reverse import is forbidden by the architecture gate. **[source-verified]**
- A `noisy` ambiguous alert can be mistaken for a real farm event by a text-only agent unless it reads the `observability.notes` field. **[source-verified]**

## Fix

Prefix the ambiguous alert id/message with `observability:` (currently only the id is namespaced) and include `enablingTool: 'scout_field_visit'` as the doc promises for a confirm step.
