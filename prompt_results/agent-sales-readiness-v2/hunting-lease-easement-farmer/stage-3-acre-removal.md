# Stage 3 - Acre removal

- Status: **works**, with a Low partial-enrollment caveat.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `land-enterprises.ts#croppingAcresForLandEnterprise` (36), `#croppingAcresZoneIds` (43), `src/farmbench/engine/agronomy.ts:1239`, `:1250`, `:2107`, `src/farmbench/engine/zone-fanout.ts:38`, `:60`.

## What works

`croppingAcresForLandEnterprise = max(0, field.acres - enrolledAcres)`; agronomy scales field quality by the croppable share (`:1239`) and skips crop development entirely when the share is zero through `cropFullyCommittedForField` (`:1250`); zone fan-out uses the same helper to exclude committed zones (`zone-fanout.ts:38`, `:60`). A fully enrolled field stops cropping, and a hunting lease (which does not restrict cropping) leaves cropping intact.

## What is broken

For a partial enrollment the field is still planted and worked in full; only the quality multiplier is scaled by the croppable share. Inputs, labour and machine passes are still spent on acres the enterprise has taken out of production.

## Fix

Scale or refuse whole-field operations on the croppable share (e.g. fan out to the uncommitted zones), rather than only scaling quality.
