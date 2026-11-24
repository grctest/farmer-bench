# Stage 5 — Coverage protection (v4)

## Intended behavior

`prompts/28-planting-window-farmer.md` §3.5 asks for final-planting deadlines, coverage-void factors and prevented-planting settlement when windows are missed entirely.

## Current state

**Works (source-verified, runtime not re-probed).** `finalPlantingCoverage` and `FINAL_PLANTING_VOID_FACTOR = 0.7` are applied at settlement (`src/farmbench/engine/crop-completion.ts:511-518`, `src/farmbench/engine/timing-curves.ts:733-747`). A past-deadline order still surfaces a reactive warning (`past_final_planting:...:uninsured`, PW-11) and `finalPlantingOverride` suppresses it. `claim_prevented_planting` pays real cash with a `PREVENTED_PLANTING_PAID` notice after Night settlement (PW-11), and caller guarantee/factor marks are ignored.

**Broken/missing.** PW-09 (Medium): the claim never checks that the window was actually missed — `src/farmbench/tools/registry/insurance.ts:247-353` uses policy state and reports `finalPlantingDay` only in `data` (`:348`), with no `WINDOW_NOT_MISSED` precondition. PW-06: the deadline used for coverage (`timing-curves.ts:691,693`) differs from the insurance profile deadline (`src/farmbench/engine/calibrated-finance.ts:143,156`). PW-04: coverage uses the completion day, which can drift past a deadline after a timely booking.

## Fix

Merge the deadline tables, freeze the intended planting day, and add an explicit missed-window precondition (or document the weather-only trigger). Exact fixes in `findings-and-fixes.md`.

## Verdict

Coverage mechanics pay and void real money, but the deadline inputs are inconsistent and the PP trigger is loose.
