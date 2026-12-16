# Verification - feedlot

## Checked

- Source-first document read.
- Current source: `animals.json` feedlot/facility rows, herd caps, `SPECIES_RATIONS.feedlot`, `cattlePhaseForAgeDays`/`cattlePhaseGainFactor`, growth curves, `beefCarcassGradeForHerd`, `processorDeliveryAcceptance`, sale gate, `SPECIES_ID_ALIASES`, `penConditionGainFactor`.

## Not checked

- No test/provider/dispatcher probe. Grade-to-price magnitudes, the alias behavior at dispatch, and phase-label effects on a real finish are unproven.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
