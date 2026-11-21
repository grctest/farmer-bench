# Stage 5 — Targeted intervention

Can beneficial releases, wildlife scouting/control, pest thresholds and label checks actually change crop outcomes and field work?

Intended behavior: `lat.md/precision-agronomy.md#Beneficial insects` describes paid releases that suppress named guilds for a window; `#Vertebrate pests` describes seeded, opt-in pressure where fields without the seam keep a damage factor of exactly 1; `#Pest pressure` describes degree-day/leaf-wetness models, economic thresholds and compounding resistance; `lat.md/tool-domains.md#Work-order tools` describes label checks with a blocking taxonomy.

## What works now

- `release_beneficials` → OK (72,000¢, `suppression:0.65`) and stores a capped, dated field record; `beneficialFieldFactor` scales pest damage in settlement (`src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES, #releaseBeneficials, #beneficialFieldFactor`).
- **Wildlife seam is now safe and actionable (PA-6 fixed).** `wildlifeFieldFactor` returns 1 when `controls.length === 0`, so merely scouting no longer inflicts unmitigated seeded damage (`src/farmbench/engine/wildlife.ts:234-277`). Observations are freshness-filtered (`:279-295`), and `wildlifeAlerts` names `install_wildlife_control` or `scout_wildlife` in the message (`:441-474`). Probe: `scout_wildlife`, `install_wildlife_control {controlId:'deer_fence'}` and `get_wildlife_status` all OK, status showed one control with efficacy 0.78.
- Normal crop work orders remain reachable through `plant_field`/`spray_field`/`harvest_field` with machine/operator binding or queueing (`lat.md/scheduler.md#Work orders`, `#Capacity`).
- `scout_field` exposes a provisional treatment threshold (~15% expected loss) in its description and returns `pestTreatmentDecision` advice (`src/farmbench/tools/registry/field-work.ts:1427`).

## What is broken or missing now

- **Pest thresholds and resistance remain advisory-only / dead (PA-9, High).** `pestTreatmentDecision` is called only from `scout_field` advice (`src/farmbench/tools/registry/field-work.ts:1427`), never from spray work-order creation. `economicThresholdPressure` and `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:387,552`) still have no callers. Reserving a spray does not require above-threshold scouting, and stored `resistanceByMoa` does not feed `fieldPestQuality`.
- **Label violations are still recorded, never blocking (PA-10, Medium).** The comment remains at `src/farmbench/tools/registry-work-orders.ts:1080`; only `BLOCKING_LABEL_REASONS` (`src/farmbench/tools/work-order-label-checks.ts:226-231`) block, and blocking context (crop stage, last spray, buffer) is supplied by the caller rather than derived from state.
- **`crop_damage` complaint still not emitted (PA-6 residual).** `WILDLIFE_PROFILES`/alerts can say pressure is high, but no complaint kind is produced from it, so the community channel cannot carry the damage signal.
- Beneficial suppression and wildlife control do suppress modelled damage, but on seed 1 removing them did not change harvested bushels (734 bu with and without wildlife control; see stage 7), so the paid intervention has no measurable profit effect in the reference season.

## Exact fixes

1. **PA-9:** gate `createSprayWorkOrder` on a fresh above-threshold scouting record or `pestTreatmentDecision` result; feed stored `resistanceByMoa` into `src/farmbench/engine/agronomy.ts#fieldPestQuality`; wire `projectResistanceTrajectory` into season rollover. If kept advisory, correct `lat.md/precision-agronomy.md#Pest pressure` to say the models are advice-only.
2. **PA-10:** derive label context from state inside `applySprayLabelChecks` and either block on every `checkApplicationLabel` reason or document the BOOK/BLOCK split with an actionable notice naming the remedy.
3. **PA-6 residual:** emit a `crop_damage` complaint from high fresh observed pressure in `src/farmbench/engine/wildlife.ts#wildlifeAlerts` and expose it through `file_complaint`.
4. **Information ROI:** calibrate beneficial/wildlife damage so a paid intervention suppresses a loss that exists on the seed, and add a seed-1 regression that fails when information spending never improves yield or NAV.
