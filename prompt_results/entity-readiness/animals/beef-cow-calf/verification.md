# Verification - beef cow-calf

## Checked

- Source-first document read (all non-test `lat.md/*.md`, README, CHANGELOG).
- Current source read: `animals.json` beef row, herd caps, `SPECIES_RATIONS`, `SPECIES_GROWTH_CURVES`, `BREEDING_WINDOWS`, `gestationLossProbability`/`thiConceptionPenalty`, `cullClassForHerd`, sale gate, `COLOSTRUM_WINDOW_DAYS`, `ROUTINE_PROCEDURES`, `weanEligibility`, `removeHeadAndValue`.

## Not checked

- No test, provider or dispatcher probe. Calving, colostrum, dystocia, wean settlement and THI magnitude are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
