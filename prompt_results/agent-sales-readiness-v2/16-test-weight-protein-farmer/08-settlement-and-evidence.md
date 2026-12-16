# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- Test weight and protein change the price inside `settledLotPriceCents`, which is posted to cash by `sellSpotLot`/`settle_elevator`; malting contracts add a per-bushel premium in the elevator settlement.
- Unsold lots are marked at graded value in NAV.
- The N program, protein, grade and market path are deterministic per seed.
- No committed `--seed 1` artifact isolates a protein-band sale; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified cash transmission for test weight, feed rejection and contract malting premium. Evidence gap: no probe of the protein band's price effect, and no spot premium for accepted malting (F1).

## Evidence

Source-verified: `engine/markets.ts#sellSpotLot`,
`tools/registry/logistics.ts` (`settle_elevator`),
`engine/specialty-contracts.ts#maltingBarleySettlementCents`.
Committed-artifact: `lat.md/crops.md` "Crop quality and rotation memory".
Runtime-probed: none.
