# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in
cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the docs say

- `lat.md/scoring.md` (NAV and outcomes; Rankability and validity gates): NAV is
  the score, both holding and forced bases are always carried, and the residue
  bucket is part of the environmental-quality breakdown.
- `lat.md/finance.md` (Ledger; Night settlement): every movement is a balanced
  posting; no subsystem mints or loses cents.
- The lens's documented promises are in `lat.md/compliance-trade.md`,
  `lat.md/crops.md` and `lat.md/catalog-domains.md`, and the stage documents above.

## Where the value lands (source-verified chains)

| Value carrier | Chain |
|---|---|
| **Cash** | `markets.ts#sellSpotLot` (grade-adjusted quote, drying fee, shrink) → ledger `cash`/`crop_sales`; `logistics.ts` (`settle_elevator`) → settlement ticket → cash; `marketing-contracts.ts` forward delivery → `cash` or `receivables` |
| **Receivables** | `marketing-contracts.ts` deferred-pay delivery posts `settlementAccount: 'receivables'` (~1313-1315) |
| **NAV** | `scoring.ts#environmentalQualityBreakdown` residue bucket (+100 pass / −500 fail, ±10,000 cap) and inventory book value reduced by Night shrink/heating loss |
| **Buyer standing** | `buyer-standing.ts#recordBuyerSale` on a settled spot sale; `registry-livestock-sales.ts` −10 on a residue rejection; `market-system.ts#applyDeliveryWindowMisses` for missed windows |
| **Compliance** | `recordViolation` → `inspectionLotteryNight` fine → `fines`/`cash` |

So the mechanic is not cosmetic: a sample downgrade changes the settled cents
whenever the grade-adjusted quote binds, a PHI breach queues a priced violation,
and a residue failure rejects the sale and posts a fine.

## Verdict

**Value lands, but the evidence base is thin.**

- No committed `--seed 1` 365-day dispatcher probe exists for this lens, and none
  was run here: the operator forbids the test suite and a full-year run is
  compute-heavy. This audit therefore cites source chains plus pure-function
  probes, and marks no claim as runtime-probed.
- The only committed fixed-seed evidence is the seed-3 proxy lens
  `15-mycotoxin-phi-downgrade-farmer` (`+28,940` cents cash, `pass: true`), which
  proves grade→cash transmission but not PHI or wet-holding behaviour.
- NAV does not mark a sample-grade lot down before sale: inventory stays at book
  value and only the small residue bucket moves. An agent holding a
  sample-grade lot sees an unchanged NAV until settlement, then a cash drop.

## Recommended evidence additions

1. A committed dispatcher probe (seed 1) for three arms: `phi_clear`,
   `phi_breach`, `wet_held_then_dried`, asserting lot grade, settled cash,
   violation count and NAV at day 365. Keep it out of the golden canary.
2. Extend the sale lens table with a real state transform (spray record +
   wet-holding clock) instead of a grade stamp.
3. Publish `effectiveGrade` and the co-storage-adjusted risk in the observation
   so the probe's assertions can read the same value settlement uses.

## Evidence

Source-verified: `engine/markets.ts#sellSpotLot`;
`engine/buyer-standing.ts#recordBuyerSale`;
`tools/registry/logistics.ts` (`settle_elevator`); `engine/marketing-contracts.ts`
(forward/deferred settlement); `engine/scoring.ts#environmentalQualityBreakdown`;
`engine/finance/compliance-night.ts#inspectionLotteryNight`;
`tools/livestock/registry-livestock-sales.ts` (residue rejection);
`engine/market-system.ts#applyDeliveryWindowMisses`.
Committed-artifact: `docs/reference/scripted-year-baseline.json` (lens 15,
seed 3). Runtime-probed (season): none.
