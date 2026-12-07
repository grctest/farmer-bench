# Verification - hidden pressure threshold

## What verified

- `RNG_STREAMS` contains `wildlife`, and `wildlifePressure`/`wildlifeObservation` draw on it with seed/day/year/field coordinates.
- `economicThresholdPressure` is live through `economicThresholdForSpecies`, `wildlifeTreatmentDecision`, `wildlifeFieldFactor` and the install payback gate.
- `install_wildlife_control` mutates field state and posts a ledger entry.
- `wildlifeFieldFactor` reaches `fieldPestQuality` at `agronomy.ts:1661`.
- Hidden pressure is substituted for stale observations in `installWildlifeControl` and `get_wildlife_status`, and `fieldDamageFactor` is derived from hidden pressure.

## What did not verify

- Runtime: **not re-probed**. No dispatcher probe is authorized and the bash tool was not used.
- Exact invertibility of the damage factor at a given seed: source arithmetic shows monotonicity, not a numeric probe.
- Profitability: out of scope.

## rg queries

- `rg 'economicThresholdPressure' src/farmbench` -> `wildlife.ts:14,330`, `pests.ts:996,1022`.
- `rg 'RNG_STREAMS|wildlife' src/farmbench/core/rng.ts` -> stream list incl. `:72`.
- `rg 'wildlifeFieldFactor|wildlifeDamageRemaining|wildlifeAlerts|wildlifeCropDamageComplaint' src/farmbench` -> `agronomy.ts:1661`, `crop-completion-harvest.ts:1109`, `observe-views.ts:3397`, `community.ts:1097`, `tools/registry/wildlife.ts:199`.

## Evidence summary

8 stage docs; 3 findings (High 1, Medium 1, Low 1); all source-verified.

## Fixed setup

Runtime not re-probed. Fixed evidence setup per brief: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. (The prompt suggests `--seed 1`; no dispatcher probe is authorized.)
