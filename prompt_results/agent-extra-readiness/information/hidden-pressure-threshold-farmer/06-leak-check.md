# Stage 6 — Leak check

Question: does any tool, alert or notice expose the raw hidden draw?

## What works

- Fresh sightings return only noisy values; `get_wildlife_status`'s `lastObservation` is `observation?.values ?? null`, and observations publish confidence and staleness rather than the draw (source-verified).
- The `wildlifeObservation` block in `observe-alerts.ts` (line 3960) uses the stored sighting, not `wildlifePressure`.
- No tool returns the per-species hidden record directly.

## What is broken or missing

- `get_wildlife_status` falls back to `wildlifePressure(seed, clock, field)` when the field seam exists but no sighting is fresh (`tools/registry/wildlife.ts` line 208), then publishes `recommendations[].preventableLossCentsPerAcre`, `netBenefitCentsPerAcre`, `netBenefitCents` and `controls[].economicPayback` computed from it through `wildlifeTreatmentDecision` (`engine/wildlife.ts` lines 340–395). Since `preventableLossCentsPerAcre = cropValue * min(0.18, Σ pressure * damagePerAnimalDay * exposureDays) * efficacy`, and every term except pressure is published in `WILDLIFE_PROFILES`/`WILDLIFE_CONTROLS`, the agent can solve for the targeted species' pressure exactly (F1).
- The same response publishes `fieldDamageFactor` from `wildlifeFieldFactor`, an exact function of the hidden pressure up to the 0.18 cap, even without recommendations (F2).
- `install_wildlife_control` computes its payback decision from the same hidden fallback (engine line ~695), so its `BELOW_ECONOMIC_THRESHOLD` refusal is an oracle on hidden pressure too.

## Evidence

- Source-verified: `tools/registry/wildlife.ts` lines 200–290; `engine/wildlife.ts` lines 340–395, 504–523, 690–710.
