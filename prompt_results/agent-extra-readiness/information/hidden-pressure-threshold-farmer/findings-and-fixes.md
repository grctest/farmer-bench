# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — HIGH: `get_wildlife_status` publishes economics derived from the raw hidden pressure

- Where: `src/farmbench/tools/registry/wildlife.ts` line 208: `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))`; the recommendations and control rows then publish `preventableLossCentsPerAcre`, `netBenefitCentsPerAcre`, `netBenefitCents` from `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` (lines 340–395).
- Why it matters: `preventableLossCentsPerAcre = cropValueCentsPerAcre * min(0.18, Σ pressure*damagePerAnimalDay*exposureDays) * efficacy`; crop value, damage rates, exposure days and efficacy are all published. With one targeted species the agent solves `pressure` exactly, so the hidden draw is disclosed whenever a sighting is stale. `install_wildlife_control`'s `BELOW_ECONOMIC_THRESHOLD` refusal is the same oracle.
- Fix: when no fresh sighting exists, compute recommendations from a bounded noisy estimate (or from the last sighting with its age), and publish only booleans (treat/threshold crossed) rather than cents derived from hidden pressure. Never pass `wildlifePressure` output into a tool-layer response.

## F2 — MEDIUM: `fieldDamageFactor` is an exact oracle on hidden pressure

- Where: `tools/registry/wildlife.ts` returns `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)`; `engine/wildlife.ts#wildlifeFieldFactor` (lines 504–523) is `1 - min(0.18, Σ pressure*damage*remaining)`.
- Why it matters: with no controls `remaining` is 1 and the agent inverts the factor to the weighted pressure sum, then reads per-species pressure via the threshold comparisons.
- Fix: publish a coarse band (e.g. low/medium/high) or require a fresh sighting for the numeric factor, keeping the settlement path exact internally.

## F3 — LOW: `scout_wildlife` charges no owner hours and hardcodes the noise multiplier

- Where: `src/farmbench/tools/registry/wildlife.ts` sets `noiseMultiplier = 1` and never calls `scoutingOwnerHours`, unlike `scout_field_visit`.
- Fix: use the shared scouting hours and sensor/subscription multiplier so wildlife scouting is priced like other scouting.

## F4 — LOW: no committed counterfactual for wildlife treatment

- Where: the 120-lens reference set has no wildlife seam (committed-artifact).
- Fix: add a paired careful-vs-neglect wildlife lens so the threshold decision has published evidence.

## Suspected seam verdict

The suspected seam is **confirmed**: the hidden draw itself is not returned, but tool responses publish invertible derived values computed from it when sightings are stale.
