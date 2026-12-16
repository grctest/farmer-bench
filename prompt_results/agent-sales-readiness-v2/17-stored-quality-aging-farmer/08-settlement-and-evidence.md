# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- The regraded grade flows into `settledLotPriceCents` and the elevator ticket, which post cash; storage shrink removes quantity; drying costs post to cash.
- Unsold lots are marked at graded value in NAV, so the nightly mutation is visible even before a sale.
- The aging clock and market path are deterministic per seed.
- No committed `--seed 1` artifact isolates aging vs. drying; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified transmission from nightly mutation to cash. Evidence gap: no committed timing comparison, and F1's double-writer ambiguity is unresolved by artifact.

## Evidence

Source-verified: `engine/crop-quality.ts#advanceStoredCropQuality`,
`engine/market-system.ts#ageStoredGrainGradesNight`,
`engine/markets.ts#sellSpotLot`.
Committed-artifact: `lat.md/crops.md` "Crop quality and rotation memory".
Runtime-probed: none.
