# Stage 5 — Mycotoxin and spoilage

Question: does damp grain spoil and dock?

## Design intent

`lat.md/crops.md` and `lat.md/compliance-trade.md` define wet-bin spoilage and sample-grade dockage.

## What works (source-verified + runtime-probed)

- `wetBinSpoilageBu` (`drying.ts:202`) and `mycotoxinRiskIndex` (`:751`) quantify bushel loss and sample-grade risk; `effectiveGradeForLot` (`:803`) reads the lot grade at sale and `grade-discounts.ts` prices it.
- **Runtime-probed (this pass):** `(20% moisture, 20 °C)` gives 28.8 at 24 h, 43.2 at 36 h, 50.4 at 42 h, 57.6 at 48 h — the ≥50 sample threshold is reached near 42 h, not inside a generic 24–48 h onset.

## What is broken / missing for an AI agent

- **Medium finding:** `drying.ts:683` documents a 24–48 h onset while the calibration crosses 50 only at ~42 h with coefficient 0.02 (`:687`). An agent trusting the doc will expect a dock at 24–36 h that does not occur.

## How to fix

Correct the comment to the measured ~42 h crossing, or retune `MYCOTOXIN_RISK_COEFFICIENT` with matching golden/reference review.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: wetBinSpoilageBu (:202) and effectiveGradeForLot (:805) are live; the onset comment/calibration mismatch remains open (Medium).
