# Stage 6 - Yield and welfare

Do dressing yield and welfare multipliers change the dressed value posted as a
receivable?

## What works

- Dressing yield is explicit per species in the payout basis
  (`src/farmbench/tools/registry/markets.ts:1650-1668`):
  feedlot 0.62 of live weight at `graded-carcass`, swine 0.74 at `pork`,
  broiler 0.72 at `meat-chicken`; each is multiplied by the state-derived
  carcass grade multiplier.
- Welfare changes value: `processorTransportSettlement`
  (`src/farmbench/engine/livestock-processing.ts:1118-1152`) combines
  `welfarePremiumMultiplier(welfareScore)` with the transport welfare multiplier,
  and `transportOutcome.effectiveHead`/`payoutMultiplier` feed the payout
  (`markets.ts:1779-1785`). Transport welfare below the floor rejects the
  delivery (`:1737-1750`).
- Processor standing multiplies the payout (`markets.ts:1786-1788`), and a
  late-sale haircut is applied (`:1790-1798`, `PROCESSOR_LATE_SALE_DISCOUNT_SHARE`
  `livestock-processing.ts:439`).
- Grades are state-derived (`beefCarcassGradeForHerd`,
  `swineCarcassGradeForHerd`, `sheepCarcassGradeForHerd`, `meatChickenGrade`,
  `calfCullGrade`; `markets.ts:1651-1687`), and caller grades are ignored
  (`:1745-1755`).

## What is broken or missing

- **Dressing yield does not apply to every species.** Sheep pays a flat
  `20000 * gradeMultiplier` per head (`markets.ts:1663-1665`), layers pay the
  spent-hen price per head (`:1659-1662`), and beef/dairy culls use
  `cullQuoteForHerd` (`:1669-1675`). Live weight changes the receivable only for
  feedlot, swine and broiler; the lens "dressing yields" is partial and only the
  `payoutBasis` string discloses it.
- **Two welfare multipliers, one applied.** `deliveryAcceptance.priceMultiplier`
  is reported as `welfareMultiplier` (`markets.ts:1958-1961`) but the payout
  uses `transportOutcome.payoutMultiplier` (`:1779-1785`); they differ by the
  transport multiplier.
- **Welfare is recorded through `recordWelfareReputation`** (`markets.ts:1918-1923`)
  and standing is read before/after, but the delivered head is removed before
  the after-read; the delta is a blend of welfare and sale, not a pure welfare
  signal.
- **No yield readout in the queue**: the agent cannot compare species/weight
  before committing.

## How to fix

1. Apply a weight × dressing yield basis to every species (or publish the
   exception table and expose it).
2. Settle and report one welfare multiplier.
3. Publish expected payout per head in the queue read.
