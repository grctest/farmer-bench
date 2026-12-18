# Stage 6 — Leak check

**Question:** does any tool, alert or notice expose the raw hidden draw?

**Stage verdict: suspected seam CONFIRMED.** No tool returns the raw `wildlifePressure` object directly, but two tool responses publish values that are functions of it, and one of those paths is active exactly when the sighting is stale and `observedPressure` is `null`.

## Design intent

`lat.md/precision-agronomy.md#Vertebrate pests` (line 77): `wildlifeObservation`/`recordWildlifeObservation` "keep bounded noisy sightings that never publish hidden truth"; the field observation publishes only a noisy estimate with age/stale flag as an advisory projection (`settlementInput: false`). Prompt §4.42: `get_wildlife_status` and `get_scouting_history` must show noisy sightings and the treatment recommendation only — never the hidden `wildlife` draw.

## Finding F1 (HIGH) — stale-sighting economics from raw hidden pressure

**File/symbol + live-caller chain:**

`src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` → `get_wildlife_status` invoke (lines 190–283):
- line 199–202 `observedWildlifePressureStatus(field, state.clock)` → `pressure: null`, `stale: true` when the sighting is older than 30 days.
- line 203 `freshWildlifeObservation(...)` → `undefined`.
- lines 204–208 `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))` → **raw hidden draw** because the seam exists.
- lines 226–250 `recommendations` computed via `wildlifeTreatmentDecision(control, targetObservedPressure(control, decisionValues), undefined, decisionValues, field.acres)` and published with `economicThreshold`, `netBenefitCentsPerAcre`, `preventableLossCents`, `netBenefitCents`, `treat`.
- lines 252–280 `controls[]` publishes the same decision fields for installed controls.
- `wildlifeTreatmentDecision` (`engine/wildlife.ts#wildlifeTreatmentDecision` 343–402) → `economicThresholdForSpecies` (320–337) → `economicThresholdPressure` (`engine/pests.ts#economicThresholdPressure` 1124–1161).

**Inversion:** `netBenefitCentsPerAcre = round(cropValue × maxLossPct × efficacy) − costPerAcre`; `costPerAcre` and `efficacy` are published in `WILDLIFE_CONTROLS`/the observation catalogue, and `cropValue = 100,000¢/ac` is published (`engine/observe.ts:654`, `engine/wildlife.ts:155`). So `maxLossPct = (netBenefit + cost) / (cropValue × efficacy)`. For a single-target control (e.g. `rodent_control` → vole), `maxLossPct = min(0.18, pressure × damagePerAnimalDay × exposureDays)`, and all constants are published — the agent recovers the hidden pressure up to the 0.18 cap and 2-decimal rounding. The cap saturates many in-season pressures (e.g. deer factor 0.045×120=5.4 exceeds 0.18 at pressure ≥ 0.04), so the leak is *banded* rather than exact, but the numbers are still computed from hidden truth the same response reports as `null`.

## Finding F2 (MEDIUM) — `fieldDamageFactor` is a derived window into hidden pressure

**File/symbol + live-caller chain:**

`tools/registry/wildlife.ts#get_wildlife_status` line 219 `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` → `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (504–530) → `wildlifePressure` (515) + `economicThresholdForSpecies` (522) + `wildlifeDamageRemainingForSpecies` (524). With no controls `remaining = 1`, so `factor = 1 − min(0.18, Σ pressure×damage×remaining)` rounded to 3 decimals. The same function is the settlement authority at `engine/agronomy.ts:1742`, so the published number is a direct, precise view of what will reduce yield.

## What does NOT leak

- No tool response contains the `wildlifePressure()` record under any key (grep of `wildlifePressure` under `src/` shows only engine internals and the one tool-layer fallback above).
- `get_scouting_history` (`tools/registry/info-economy.ts:792–859`) reads `info.scoutingHistory` and field `scoutingHistory`, not `field.wildlife`.
- `observe-alerts.ts:3958–3968` publishes only `observedWildlifePressureStatus` values (noisy/null) with `basis:'advisory-projection'`, `settlementInput:false`.
- `wildlifeAlerts` (`engine/wildlife.ts#wildlifeAlerts` 829–880) derives its message from `observedWildlifePressure` on a **fresh** observation, so a stale sighting emits no alert/notice with hidden data.
- `buildObservation`'s wildlife catalogue (`engine/observe.ts:629–656`) publishes static profile economics, not per-field draws.

## Resolution status vs prior audit

Prior target-folder report claimed both leaks (its F1 and F2). **Neither is resolved**: `tools/registry/wildlife.ts:204–208` and `:219` are byte-for-byte the same fallback/oracle pattern today. No hidden-pressure guard or coarse band was added.

## Fix

1. F1: in `tools/registry/wildlife.ts#get_wildlife_status`, delete the `wildlifePressure(...)` term so `decisionValues = observation?.values`; when it is `undefined`, omit `recommendations` and return `recommendationsUnavailableReason: 'stale-or-no-sighting'` with `enablingTool: 'scout_wildlife'`. Remove the now-unused `wildlifePressure` import.
2. F1 companion: in `engine/wildlife.ts#installWildlifeControl`, remove the hidden fallback (lines 695) so the default payback gate cannot consume the hidden draw (see [04-economic-threshold.md](04-economic-threshold.md)).
3. F2: replace `fieldDamageFactor` with a coarse band (`damageBand: 'none'|'low'|'medium'|'high'` derived from the same factor) gated behind a fresh sighting, or label it `advisory-projection`/`settlementInput:false` with an `enablingTool`; keep the exact factor internal to `agronomy.ts`.
4. If per-species modeled pressure is useful to the agent, publish it explicitly as a labelled advisory projection (as `observe-alerts.ts` already does for bird damage) rather than smuggling it through economics.
