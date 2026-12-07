# Findings and fixes - hidden pressure threshold

Counts: Critical 0, High 1, Medium 1, Low 1.

## HP-1 (High) - Stale sightings fall back to hidden pressure in decision data

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/wildlife.ts#installWildlifeControl` (`:672-686`); `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status` (`:184-229`).
- Why: when a field has a wildlife seam but no fresh (<=30 day) observation, `decisionValues`/`observations` become the raw `wildlifePressure` draw. The returned `netBenefitCentsPerAcre`, `preventableLossCents`, `economicPayback` and the `BELOW_ECONOMIC_THRESHOLD` refusal are monotone functions of that hidden draw, so an agent can infer hidden pressure without scouting. The docs say hidden pressure never leaves the engine (`lat.md/precision-agronomy.md:79`).
- Exact fix: never substitute `wildlifePressure` for a stale observation in agent-facing decision paths. In `installWildlifeControl`, set `observations = freshWildlifeObservation(...)?.values` (undefined when stale); when undefined, return `STALE_OBSERVATION` with `enablingTool: 'scout_wildlife'` instead of computing payback. In `get_wildlife_status`, drop the `wildlifePressure` fallback at `:184-188` and return recommendations only from a fresh observation.
- Positive regression: after 31 days with no scouting, both tools report stale and refuse to quote payback; a fresh `scout_wildlife` restores recommendations.
- Negative regression: with a fresh observation the same thresholds and payback values are produced as today.

## HP-2 (Medium) - `fieldDamageFactor` publishes a monotone function of hidden pressure

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (`:506-531`); published at `src/farmbench/tools/registry/wildlife.ts:199`.
- Why: the factor is computed from `wildlifePressure`, not from the observation, and is returned even when the sighting is stale. Since damage is a capped linear sum of pressure, an agent can invert it (within the cap) to recover hidden pressure.
- Exact fix: when the observation is stale, return a null/`stale` damage factor rather than the hidden-derived value, or bucket it coarsely (e.g., `none/low/medium/high`) so it cannot be inverted. Keep the exact factor only for the settlement path.
- Positive regression: stale status shows `fieldDamageFactor: null` with `staleObservation: true`; a fresh sighting shows a coarse band.
- Negative regression: harvest damage settlement is unchanged.

## HP-3 (Low) - `scout_wildlife` ignores noiseMultiplier and sensor/subscription noise reduction

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/wildlife.ts#scout_wildlife` (`:46`, `:59-64`, `:103-105`).
- Why: the tool hardcodes `noiseMultiplier = 1` and echoes any caller value as ignored. Unlike `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:642-660`), it does not consult `sensorNoiseMultiplier` or `scoutingSubscriptionMultiplier`, so wildlife sightings never benefit from purchased information hardware.
- Exact fix: compute `noiseMultiplier = max(0.15, sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current) * scoutingSubscriptionMultiplier(info.subscriptionRecords, 'pest', current))` and pass it into `wildlifeObservation`, mirroring `scout_field_visit`.
- Positive regression: with a field sensor and scouting subscription installed, the wildlife observation noise band narrows.
- Negative regression: with no hardware the multiplier is 1 and values are identical to today.
