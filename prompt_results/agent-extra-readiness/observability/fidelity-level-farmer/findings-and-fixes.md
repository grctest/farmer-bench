# Findings and fixes — fidelity-level farmer

Evidence is source-verified file/symbol + live caller chains, or the stated `--seed 1` direct `buildObservation`/`applyObservability` probes. No dispatcher or provider probe was run.

## F1 (High) — `missing` desyncs `fieldCount`
`src/farmbench/runner/observability.ts#applyObservability` lines 240–271 republishes `workOrderIds`, `workOrderCount` and `noticeCount` after dropping records, but never updates `fieldCount` (declared `src/farmbench/engine/observe.ts#Observation` line 1736, set at line 2447). `--seed 1` probe with two fields: `fields.length = 1` while `fieldCount = 2` under `missing`. An agent reading counts can infer phantom fields inconsistent with the records it can see.
**Fix:** add `fieldCount: fields.length` to the `missing` return object at `observability.ts` lines 254–262, alongside the existing count republication. Audit other top-level counts derived from dropped slices (e.g. `workOrderCount` is handled; check `capacity` and any `*Count` fields).

## F2 (Medium) — `delayed` retains current-day transcript
`src/farmbench/runner/observability.ts#applyObservability` lines 213–238 sets `activity.postings: []` and `activity.events: []` but spreads the original `observation.activity`, preserving `transcript`. `--seed 1` probe: a synthetic current-day transcript entry survived the delayed view. `applyAgentObservability` is stricter (`CURRENT_DAY_KEYS` includes `transcript`, lines 280–286), so the two paths disagree.
**Fix:** set `transcript: []` (or filter it with the same `isCurrentDayRecord` helper used at lines 444–459) in the `delayed` branch of `applyObservability`, and add a regression test comparing the two paths.

## F3 (Low) — Noisy coverage excludes several numeric slices
`src/farmbench/runner/observability.ts#transformFields`/`#transformHerds` (lines 98–150) and `NOISY_NUMERIC_KEYS` (lines 314–321) cover soil water/temperature/GDD, herd health/feed/water only. Values such as `finance.cashCents`, `capacity`, `deadlines.amountCents`, `readiness.skill`/`fatigue` and `tax` are unaffected, so a "noisy" model still sees exact cash and deadlines.
**Fix:** either extend the noise map to decision-relevant numeric fields with published bands (and update `lat.md/providers.md#Providers#Fidelity and perturbation` line 39), or document explicitly which slices are exempt so the level name is not misleading.

## F4 (Low) — Full level adds no provenance metadata
`applyObservability` line 190 returns the input untouched, so `Observation.observability` is absent under `full` while present for the other levels. Reports cannot distinguish "full run" from "no observability applied" without external config; `observabilityReportKey`/`reportKey` are computed only for non-full levels (lines 194, 202, 229, 263).
**Fix:** attach `{level:'full', reportKey, notes:[]}` on a shallow copy for the full level if downstream grouping requires it, preserving the data identity of all other fields. Weigh against the current "unchanged view" contract before changing.

## What works (source-verified + probe)
- Both helpers are live: `providers/prompt.ts#buildDayPrompt` line 373, `runner/dispatcher-transcript.ts` lines 72/88.
- Transforms never receive `FarmState`; canonical settlement is independent of fidelity level.
- Full is identity; noisy perturbs published bands (probe: 140 → 148.57, within ±8%).
- Delayed filters notices/alerts and clears postings/events; missing republishes work-order and notice counts.
- No stale symbols in the cited paths.
