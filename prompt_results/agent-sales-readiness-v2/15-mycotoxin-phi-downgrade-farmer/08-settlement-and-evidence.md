# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- Downgrades change the price inside `sellSpotLot`/`settle_elevator`, which post real cash; residue failures block cash and post fines; PHI breaches record violations that feed the inspection lottery.
- Unsold lots are marked at graded value in NAV, so the downgrade is visible before the sale.
- Every path is seeded and deterministic for a fixed seed.
- No committed `--seed 1` artifact isolates a PHI/wet-hold downgrade; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified cash transmission. Evidence gap: a fixed-seed fixture showing grade/lot/cash for compliant vs. breached harvest is missing.

## Evidence

Source-verified: `engine/markets.ts#sellSpotLot`,
`tools/registry/logistics.ts` (`settle_elevator`),
`engine/food-safety.ts#residueTestAcrossLots`.
Committed-artifact: `lat.md/compliance-trade.md` "Food safety".
Runtime-probed: none.
