# Findings and fixes - hidden pressure threshold

Counts: Critical 0, High 1, Medium 1, Low 1.

## HP-1 (High) - Stale sightings fall back to hidden pressure in decision data

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/wildlife.ts#installWildlifeControl` (`:672-686`); `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (`:184-229`).
- Why: when a field has a wildlife seam but no fresh (<=30 day) observation, `decisionValues`/`observations` become the raw `wildlifePressure` draw. The returned `netBenefitCentsPerAcre`, `preventableLossCents`, `economicPayback` and the `BELOW_ECONOMIC_THRESHOLD` refusal are monotone functions of that hidden draw, so an agent can infer hidden pressure without scouting. The docs say hidden pressure never leaves the engine (`lat.md/precision-agronomy.md:79`).
- Exact fix: never substitute `wildlifePressure` for a stale observation in agent-facing decision paths. In `installWildlifeControl`, set `observations = freshWildlifeObservation(...)?.values` (undefined when stale); when undefined, return `STALE_OBSERVATION` with `enablingTool: 'scout_wildlife'` instead of computing payback. In `get_wildlife_status`, drop the `wildlifePressure` fallback at `:184-188` and return recommendations only from a fresh observation.
- Positive regression: after 31 days with no scouting, both tools report stale and refuse to quote payback; a fresh `scout_wildlife` restores recommendations.
- Negative regression: with a fresh observation the same thresholds and payback values are produced as today.
- Re-verified: `src/farmbench/engine/wildlife.ts:672-686` still substitutes `wildlifePressure(...)` when `freshWildlifeObservation` is undefined and the seam exists; `src/farmbench/tools/registry/wildlife.ts:184-188` does the same for `decisionValues` and feeds it to recommendations (`:211-229`) and control payback (`:236-245`); `fieldDamageFactor` is published at `:199` (source-verified). Precision on the doc citation: `lat.md/precision-agronomy.md:79` says `wildlifeObservation` never publishes the hidden draw (still true); the leak is through the decision/status paths, not the sighting path.
- Improved fix: `STALE_OBSERVATION` is not a registered tool code (`src/farmbench/tools/tool-codes.ts` has `STALE_OFFER`/`STALE_ADVICE` but no `STALE_OBSERVATION`), so either register a new code or reuse `STALE_ADVICE` with `enablingTool: 'scout_wildlife'`. Only refuse when payback is enforced: the tool passes `requireEconomicPayback: input['advisoryOnly'] !== true` (`tools/registry/wildlife.ts:140`), so an advisory-only research install must still succeed, just without hidden-pressure-derived payback fields. In `get_wildlife_status`, drop the fallback but keep `staleObservation: true` and `observationAgeDays`; do not quote recommendations or per-control payback from stale data. Positive: stale + default install is refused with a registered code, stale + `advisoryOnly` installs with no payback fields, fresh scouting restores both; negative: fresh-observation thresholds and net benefits are identical to today.

## HP-2 (Medium) - `fieldDamageFactor` publishes a monotone function of hidden pressure

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (`:506-531`); published at `src/farmbench/tools/registry/wildlife.ts:199`.
- Why: the factor is computed from `wildlifePressure`, not from the observation, and is returned even when the sighting is stale. Since damage is a capped linear sum of pressure, an agent can invert it (within the cap) to recover hidden pressure.
- Exact fix: when the observation is stale, return a null/`stale` damage factor rather than the hidden-derived value, or bucket it coarsely (e.g., `none/low/medium/high`) so it cannot be inverted. Keep the exact factor only for the settlement path.
- Positive regression: stale status shows `fieldDamageFactor: null` with `staleObservation: true`; a fresh sighting shows a coarse band.
- Negative regression: harvest damage settlement is unchanged.
- Re-verified: `wildlifeFieldFactor` still computes damage from `wildlifePressure(seed, clock, field)` (`src/farmbench/engine/wildlife.ts:506-531`), and `get_wildlife_status` publishes it unconditionally at `src/farmbench/tools/registry/wildlife.ts:199`; the settlement consumer is still `fieldPestQuality` (`engine/agronomy.ts:1661`). Confirmed Medium.
- Improved fix: do not change `wildlifeFieldFactor` itself - it is the settlement authority and a null/coarse factor there would change harvest yield. Add a publication-only wrapper (e.g. `wildlifeFieldFactorForStatus`) or a `coarse` option used only by the status tool: when the freshest observation is stale, return a coarse band (`none/low/medium/high`) or `null` plus `staleObservation: true`; keep the exact factor for `fieldPestQuality`. Coordinate with HP-1 so both status fields agree on staleness. Positive: harvest settlement is bit-identical, while status no longer returns an invertible exact factor on a stale field; negative: a fresh observation still shows the exact or banded factor as designed.

## HP-3 (Low) - `scout_wildlife` ignores noiseMultiplier and sensor/subscription noise reduction

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/wildlife.ts#scout_wildlife` (`:46`, `:59-64`, `:103-105`).
- Why: the tool hardcodes `noiseMultiplier = 1` and echoes any caller value as ignored. Unlike `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:642-660`), it does not consult `sensorNoiseMultiplier` or `scoutingSubscriptionMultiplier`, so wildlife sightings never benefit from purchased information hardware.
- Exact fix: compute `noiseMultiplier = max(0.15, sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current) * scoutingSubscriptionMultiplier(info.subscriptionRecords, 'pest', current))` and pass it into `wildlifeObservation`, mirroring `scout_field_visit`.
- Positive regression: with a field sensor and scouting subscription installed, the wildlife observation noise band narrows.
- Negative regression: with no hardware the multiplier is 1 and values are identical to today.
- Re-verified: `scout_wildlife` still hardcodes `const noiseMultiplier = 1` (`src/farmbench/tools/registry/wildlife.ts:46`) and echoes `ignoredArgs` (`:103-105`); `scout_field_visit` still derives it from `sensorNoiseMultiplier` and `scoutingSubscriptionMultiplier` (`src/farmbench/tools/registry/info-economy.ts:642-660`) (source-verified).
- Improved fix: `wildlifeObservation` clamps the multiplier to 0.5..2 (`src/farmbench/engine/wildlife.ts:253-255`, documented in `lat.md/precision-agronomy.md:81`), so the proposed outer `max(0.15, ...)` is ineffective below 0.5. Either pass `Math.max(0.5, sensor * subscription)` and accept the clamp, or deliberately widen the clamp for hardware-backed sightings (with a docs update). The tool also needs `readInfo(state)` and the current info date to reach the sensors/subscriptions. Positive: installed field sensor + pest subscription measurably narrows the band; negative: no hardware keeps multiplier 1 and identical values.

## New findings (enhancement pass)

## NEW-01 (Low) - `scout_wildlife` charges cash but no owner hours

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/wildlife.ts#scout_wildlife` (`:48`); comparison `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` (`:626-638`, `:723-724`).
- Why: the wildlife scouting visit charges `scoutingCostCents(field.acres)` and checks cash, but never computes `scoutingOwnerHours` nor calls `ownerHoursError`/`addOwnerHours`. The standard scouting visit does both. Wildlife scouting therefore bypasses the shared daily owner-hours cap and is economically cheaper than an equivalent field walk, which the tool description does not disclose.
- Exact fix: compute `ownerHours = scoutingOwnerHours(field.acres)`, reject with the shared `ownerHoursError(state, ownerHours)` result when over the cap, and add the hours to state (`addOwnerHours`) alongside the ledger post, mirroring `scout_field_visit`.
- Positive regression scenario: an owner already at the daily hour cap is refused before cash moves, and a successful wildlife scout increases owner hours worked by the same amount as a field visit on the same acreage.
- Negative regression scenario: with spare owner hours the cash charge, observation record and returned values are unchanged.

## Enhancement pass summary

| ID | Original severity | Disposition | Evidence |
|---|---|---|---|
| HP-1 | High | Confirmed | `wildlife.ts:672-686`; `tools/registry/wildlife.ts:184-188` source-verified |
| HP-2 | Medium | Confirmed | `wildlife.ts:506-531`; `tools/registry/wildlife.ts:199`; `agronomy.ts:1661` source-verified |
| HP-3 | Low | Confirmed | `tools/registry/wildlife.ts:46,103-105`; `info-economy.ts:642-660` source-verified |
| NEW-01 | Low | New | `tools/registry/wildlife.ts:48`; `info-economy.ts:626-638,723-724` source-verified |

Counts: confirmed 3, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 1. Fixes: HP-1 needs improvement (unregistered code, advisory path), HP-2 needs improvement (publication-only projection), HP-3 needs improvement (0.5 clamp). No fix collides with another report's fix in this batch. Runtime not re-probed; no sighting, install or harvest was executed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| HP-1 | High | OPEN | `src/farmbench/engine/wildlife.ts:672-676` still substitutes hidden `wildlifePressure` when no fresh observation exists, and `src/farmbench/tools/registry/wildlife.ts:184-188` does the same for status recommendations/payback (`:211-245`). Mirrored by WLD-VOLE-02, WLD-RABBIT-02, WLD-crow-M3, WLD-deer-M3 and WLD-goose-M3; no canonical issue registry exists yet (`_synthesis/05-execution-plan.md` W0.3). |
| HP-2 | Medium | OPEN | `wildlifeFieldFactor` still derives from hidden `wildlifePressure` (`src/farmbench/engine/wildlife.ts:506-531`) and `get_wildlife_status` publishes it unconditionally (`src/farmbench/tools/registry/wildlife.ts:199`), so it is invertible within the 0.18 damage cap. No register fix covers wildlife. |
| HP-3 | Low | OPEN | `scout_wildlife` still hardcodes `noiseMultiplier = 1` (`src/farmbench/tools/registry/wildlife.ts:46`) and only echoes `ignoredArgs` (`:103-105`), while `scout_field_visit` applies sensor/subscription multipliers (`src/farmbench/tools/registry/info-economy.ts:642-660`). Mirrored by WLD-crow-L1, WLD-deer-L1 and WLD-goose-L1. |
| NEW-01 | Low | OPEN | `scout_wildlife` still posts `scoutingCostCents` without computing `scoutingOwnerHours` or calling `ownerHoursError`/`addOwnerHours` (`src/farmbench/tools/registry/wildlife.ts:48-95`), unlike `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:626-638`). Mirrored by WLD-crow-L1, WLD-deer-L1 and WLD-goose-L1. |
<!-- closure-pass:end -->
