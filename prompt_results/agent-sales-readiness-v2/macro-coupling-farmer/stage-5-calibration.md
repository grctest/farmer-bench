# Stage 5 - Calibration

Does `FSA_CALIBRATED_REFERENCE_CENTS` provide a calibrated baseline that the
coupling builds on?

**Verdict: Not functional as a coupling baseline.** The table exists but is not
on the coupling path.

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Calibrated table | `FSA_CALIBRATED_REFERENCE_CENTS` | `src/farmbench/engine/calibrated-finance.ts:281` |
| Users | FSA payment readout | `src/farmbench/engine/fsa.ts:103-104` |
| | ARC/PLC benchmark | `src/farmbench/engine/programs.ts:286` |
| | programs tool surface | `src/farmbench/tools/registry/programs.ts:185` |
| Coupling reference | market profile base, not the calibrated table | `src/farmbench/engine/input-market.ts:762-769` |
| | | `src/farmbench/tools/registry/markets.ts:1897-1904` |
| | | `src/farmbench/engine/machinery.ts:1348-1354` |

## Trace

The coupling's commodity reference is `priceProfiles['corn'].basePriceCents`
from the market state. `FSA_CALIBRATED_REFERENCE_CENTS` is imported only by the
FSA/program modules. No coupling caller references it.

## What works

- The calibrated reference is real and used for program payments.

## What is broken

- The prompt's premise that the coupling builds on the calibrated baseline does
  not hold. The coupling uses the market profile base, so the "calibrated
  baseline" and the "coupling baseline" can diverge, making the macro move
  inconsistent with the program reference price for the same crop.

## Fix

Resolve the coupling base through the same authority as the program readout
(`FSA_CALIBRATED_REFERENCE_CENTS[crop]` when present, else the profile base), or
document explicitly that coupling is anchored to the market profile base.

## Evidence class

source-verified.
