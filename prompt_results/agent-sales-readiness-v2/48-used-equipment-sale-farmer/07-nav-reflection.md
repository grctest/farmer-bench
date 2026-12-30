# Stage 7 — NAV reflection

Does the removed machine and posted cash change the scored `machinery` bucket?

## Code path

- `collectRawSums` (`src/farmbench/engine/scoring.ts:862`) sums
  `machine.resaleValueCents` into the `machinery` bucket.
- `assembleNav` (`scoring.ts:993`) applies bucket haircuts; forced basis applies
  `FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75` (`scoring.ts:1165`).
- `sell_machine` removes the machine from `state.machinery.machines`
  (`equipment-acquisition.ts:132`) and credits cash, so the bucket drops by the
  stored mark and cash rises by proceeds.

## Probe (`--seed 1`, fixed)

| Moment | NAV total | NAV machinery | cash | equipment ledger |
|---|---|---|---|---|
| opening | 22,137,700 | 5,130,000 | 10,000,000 | 0 |
| after selling `combine_class7` | 22,097,950 | 4,305,000 | 10,785,250 | 0 |
| after selling `planter_8row` | 22,060,450 | 3,555,000 | 11,497,750 | 0 |

- Sold `combine_class7` mark removed from the bucket: 5,130,000 − 4,305,000 =
  825,000 (exactly `resaleValueCents`).
- Proceed arrived in cash: 10,000,000 → 10,785,250 (+785,250).
- Net NAV delta = −39,750 = 3% commission (24,750) + flat transport (15,000).
  So a sale of an opening machine cannot increase NAV: fees always reduce it.
- The evaluated `machinery` mark (stored `resaleValueCents`) equals the sale
  quote on this seed (`stored = quote = 5,130,000` across the fleet), so there
  is no hidden haircut gap on seed 1 — but `lat.md/scoring.md` already warns
  the marks can diverge on other seeds (`nav-probe`: 12,670,000c difference).

## Verdict

**Pass** for reflection: sale removes the machine mark from the scored bucket
and cash lands in the ledger. **Caveat:** the NAV change reflects stored marks,
not the settled book-value leg, so the accounting gain/loss (stage 6) is not
reconciled by NAV. Evidence: `runtime-probed` (seed 1) + `source-verified`.

