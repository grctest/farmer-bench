# Verification - swine

## Checked

- Source-first document read.
- Current source: `animals.json` swine/facility rows, herd caps + `MAX_SOW_HEAD`, `SPECIES_RATIONS.swine`, `SPECIES_ID_ALIASES`, `BREEDING_WINDOWS`, growth curves and calibrated baselines, `SWINE_REPORTABLE_PATHOGENS`, `livestockSaleGate`, `swineCarcassGradeForHerd`, `quarantine_herd`.

## Not checked

- No test/provider/dispatcher probe. Reportable-disease lock survival, DON refusal, quarantine expiry and pork realized price are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
