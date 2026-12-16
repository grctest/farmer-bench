# Verification - deer

## Checked

- Source-first document read.
- Current source: `wildlife.ts` profiles, controls, caps, `wildlifePressure`, `wildlifeFieldFactor`, `economicThresholdForSpecies`, `installWildlifeControl`, `wildlifeAlerts`, observation helpers; `pests.ts#economicThresholdPressure`; `agronomy.ts#fieldPestQuality`.

## Not checked

- No test/provider/dispatcher probe. Damage-to-yield magnitude, payback decision and second-season persistence are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
