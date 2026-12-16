# Stage 7 — Avoidance payoff

**Question:** compare a compliant harvest and a wet-held harvest under `--seed 1`;
the penalty must cost real money.

## What the source shows

- **Compliant:** harvest after the PHI window; dry or sell promptly. The lot keeps its grade and the residue draw sees low risk.
- **PHI breach:** lot grade forced to `sample` → 15% haircut in `settledLotPriceCents`; violation recorded for inspection.
- **Wet held:** `wetHoldingHours` rises with time in storage (`advanceWetHoldingClocks` in the Night market pass); `mycotoxinRiskIndex` grows with moisture × warmth × hours; at ≥ 50 the grade is forced to sample at every outlet. Storage shrink also removes bushels (`advanceStoredCropQuality`).
- **Residue failure:** sale refused and a 30,000-cent fine (plus violation) if tested at the sale.
- All of these are deterministic per seed and lot, so the compliant-vs-breach difference is reproducible.
- No committed artifact compares the two routes; no targeted probe was run here.

## Verdict

**Works by construction, unverified by artifact.** The penalties genuinely reduce price/refuse sales. The preview-vs-settlement discrepancy (F1) weakens the agent's ability to predict the exact penalty.

## Evidence

Source-verified: `engine/crop-completion-harvest.ts#applyHarvestCompletion`,
`engine/drying.ts#effectiveGradeForLot`, `engine/market-system.ts#advanceWetHoldingClocks`,
`engine/food-safety.ts#residueTestOutcome`.
