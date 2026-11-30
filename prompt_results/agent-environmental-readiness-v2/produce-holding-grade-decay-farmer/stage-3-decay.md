# Stage 3 — Decay

**Verdict: Fully wired — the decay outcome is written to the lot on the Night cadence.**

## Design intent

`lat.md/crops.md#Crop quality and rotation memory` names `advanceStoredCropQuality` as the single nightly shrink writer; `lat.md/finance.md#Night settlement` covers posting.

## What works

- [source-verified] The produce branch of `advanceStoredCropQuality` (`crop-quality.ts:1126-1150`) computes `produceHoldingLoss` from elapsed days × 24 and the persisted readings, then writes `valueCents`, `grade` (when non-null) and `storageLossPct` back to the lot — once per pass, only when loss increases.
- [source-verified] `hold_produce` also computes the same helper on write (`storage.ts:2225-2230`), so preview and settlement share one curve.
- [source-verified] Lot value feeds sale proceeds and `computeNav` (`scoring.ts:757`).

## What is broken or missing for the agent

- [source-verified] The decay regrade sets `grade: 'rotted'` or `'chilled'` (`crop-quality.ts:723`); downstream grade-discount tables must include those labels for the price to actually fall — `grade-discounts.ts:52` documents fresh-market fruit grades, so this holds for covered crops but should be asserted for every produce profile (R-04, low).

## How to fix

- Add an invariant/test that every `produceHoldingLoss.grade` has a non-zero entry in `gradeDiscountTableCents` (R-04).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: produceHoldingLoss (:721) writes persisted grade on the Night cadence.
