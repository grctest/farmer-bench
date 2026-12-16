# Findings and fixes — transplant chill establishment

Verdict **READY-WITH-GAPS**: the weather factor is applied, the batch is consumed once and the bonus reaches yield/NAV; the factor's fidelity and evidence are weak.

## F1 [Medium-High] `transplantWeatherFactor` is regime-blind and step-shaped

- **Where:** `src/farmbench/engine/transplants.ts#transplantWeatherFactor` → `weatherFactorForNightMin`; uses `weatherForRunDay` with no climate/field profile.
- **Why:** 0.9/0.95/1 at 0/5 °C gives identical outcomes across a wide range and ignores the run's climate regime and frost pockets; the prompt notes the regime blindness.
- **Fix:** continuous response and `weatherForStateRead` with the field microclimate profile.
- **Evidence:** source-verified.

## F2 [Medium] No paired cold/warm transplant lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add the pair with a nursery batch, a multi-week horizon and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F3 [Medium] `max` bonus keeps a stale warm-attempt value

- **Where:** `src/farmbench/engine/transplants.ts#useTransplantBatch` (`Math.max(existing, new)`).
- **Fix:** overwrite with the latest attempt's factor keyed by batch.
- **Evidence:** source-verified.

## F4 [Low] Whole-field vs zoned establishment formulas differ

- **Where:** `src/farmbench/engine/crop-completion.ts:918/992` vs. `src/farmbench/engine/crop-zone-commit.ts:848-855`.
- **Fix:** one shared establishment formula.
- **Evidence:** source-verified.

## F5 [Low] Hand-off result omits the population effect

- **Where:** `src/farmbench/engine/transplants.ts#useTransplantBatch` result data.
- **Fix:** return the projected population/quality delta.
- **Evidence:** source-verified.

## Verified working

- **source-verified** the night-cold factor comes from seeded weather, not a caller bonus, and the preview and hand-off share it.
- **source-verified** one batch is consumed per hand-off, with the field bonus/health persisted and later cleared at planting.
- **source-verified** the persisted bonus and health reach whole-field and zoned establishment, population, stand quality, yield and grade.
