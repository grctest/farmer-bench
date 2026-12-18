# Stage 6 - Sale and grade

## What works (source-verified)

- `sell_product` (`markets.ts`, 912+; dispatch 1077-1079) settles honey through
  `sellLivestockProduct` (`registry-livestock-sales.ts`, 476+): catalog-controlled
  base price (no caller price), canonical grade discounts (A 0, B 0.1, C 0.28,
  processing 0.6 - `grade-discounts.ts`), buyer-band gate and channel capacity
  (1078-1154), honey withdrawal block (547-550), lot hold and traceability gates
  (616-630, 757-771), and the settled-lot price authority (649-683).
- `BUYER_BAND_PREMIUM_PCT` is one table for the gate and the sale
  (`apiary-quality.ts`, 515-546). Suspended buyers are blocked at 0.5x.
- Storage quality reaches the sale: the Night settlement writes `honeyGrade` on
  the entry from `apiaryStorageQuality` (bees.ts, 1546-1548), harvest folds
  storage quality into the lot grade (`registry-apiary-harvest.ts`, 269-289),
  and `honeyStateGrade` only lets a declared grade lower the state grade
  (`registry-livestock-sales.ts`, 233-250).
- Auction season, pickup scheduling and the processor channel are gated
  (`registry-livestock-sales.ts`, 551-605).

## Gaps for an agent

- **Critical: the only working honey outlet disappears on an apiary-only farm.**
  `sell_product` is livestock-only in `availableToolsForState`, admitted without
  a herd only for value-added inventory (`registry.ts`, 1041-1078;
  `active-domains.ts`, 11-34; `dispatcher.ts`, 547). The opening layer flock
  masks it; divesting the poultry the prompt excludes removes the outlet (N1).
  The apiary-side `sell_honey`/`sell`/`trade` verbs are gated in
  `apiary.ts` (28-37) but have no handler in `manageBeesCore` (273-275), and
  `harvest sell:true` is silently ignored.
- **Critical: a harvested honey lot is refused as untraceable.** The lot has no
  origin/harvest report (`registry-apiary-harvest.ts`, 377-390), honey is
  residue-tested, and `sellLivestockProduct` refuses untraceable residue-tested
  lots (757-771). The committed apiary test must hand-patch `origin` before the
  sale succeeds (`tests/unit/runner/apiary-tools.test.ts`, 52-59). This blocks
  the sale even when `sell_product` is exposed (N2).
- Sale grade aggregates every colony, including empty and rented-out ones (N8).
- Buyer channel capacity for the storage read uses `DEFAULT_BUYER_CHANNEL_LB`
  while the sale uses the band-derived 2000/500/100 lb (N5).
- The oversupply discount is never persisted on a lot, so it never settles
  (N5).
- The grade shown by the readouts is not the grade that settles (N7).

## Verdict

**Not functional for the honey-only agent.** Pricing and grade plumbing are
real, but the outlet is hidden once the farm is apiary-only and the harvested
lot is refused as untraceable - the honey cannot be sold.
