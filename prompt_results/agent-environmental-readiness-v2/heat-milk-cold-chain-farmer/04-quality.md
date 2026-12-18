# Stage 4 - Quality

Lens: how warmed or dumped milk is scored, and whether the quality signal is
single-sourced.

## What works (source-verified)

- Milk component pricing derives from persisted herd or lot truth:
  `deriveMilkComponents`, `milkSettlementMultiplier`,
  `milkSccDiscountFactor`, `milkGrade`
  (`src/farmbench/engine/dairy-operations.ts` lines 750-773, 1148-1245).
- Settled lots carry their collection-time quality and the sale blends each
  lot's multiplier over the quantity actually sold, with the worst lot SCC
  gating (`#aggregateMilkLotQuality`, `#blendMilkSettlementMultiplier`,
  `registry-livestock-sales.ts` lines 1155-1221, 1249-1253).
- `#milkOutletBlock` derives grade, SCC discount and dump share once for the
  processor and every alternate outlet, and echoes caller override keys
  (lines 901-981).
- Withdrawal, antibiotic screen, quarantine and product-spill holds refuse
  the lot before settlement (same file, plus
  `#createDairyProductSpill`/`#cleanDairyProductSpill` lines 1641-1854).

## Gaps for an agent

- **The warm-tank quality curves never reach settlement.** In
  `registry-livestock-sales.ts` the sale is refused by `milkAndBlock`
  whenever the tank is above 4 C (lines 1008-1043), so the later
  `tankDumpShare` haircut (line 1267) and `milkSpoilageShare` haircut
  (lines 1284-1288) are always multiplied by zero. The graded quality of warm
  milk is unreachable; the agent either sells at full price after cooling or
  cannot sell at all.
- **`milkOutletBlock`'s `payableMultiplier` is dead.** It is computed
  (`dairy-operations.ts` lines 962-976) and returned, but no sale path reads
  it - the sale re-applies its own multipliers.
- **Two warm-tank curves with different shapes remain.** `tankDumpShare`
  (temperature, 4-9 C) and `milkSpoilageShare` (temperature x uncollected
  hours, 715-731) both claim to price warmth. The previous audit's "unclear
  application" is now answered - both are applied at the same outlet - but
  they overlap and are both unreachable.
- Warmth during the day leaves no stamp on the milk lot: cooling the tank
  before sale erases the exposure, so only the instantaneous temperature
  matters.

## Verdict

**Functional for SCC/grade/withdrawal, not for heat quality**: the heat
quality curves are computed but never settle.
