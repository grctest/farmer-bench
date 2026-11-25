# Stage 6 — Sale

**Prompt requirement:** does a condemned lot actually block sale, and does clean honey settle to cash?

## What works

- `apiarySaleBlocked(state, 'honey_extracted')` returns true while any colony's `honeyWithdrawalUntilTick` is in the future (`src/farmbench/engine/food-safety.ts:229-294`); the sale path calls it and rejects with `HONEY_WITHDRAWAL_ACTIVE` plus an enabling tool (`src/farmbench/tools/livestock/registry-livestock-sales.ts:573-585`). This is a physical hold, not a probabilistic residue re-roll, and closes the prior sale-gate gap.
- Clean honey passes the hold: `honeyLotHoldUntilTick` is derived only from live apiary withdrawal clocks, so lots with no treatment remain saleable (`food-safety.ts:250-266`).
- Buyer/channel gating uses state-derived standing from settled contracts and residue history: `suspended` blocks the sale, other bands clear up to a channel cap with a premium multiplier (`apiary-quality.ts:813-843`; `registry-livestock-sales.ts:586-599`). Caller-supplied standing counters are untrusted for pricing (`registry-livestock-bees-actions.ts:1374-1454`).
- Grades reach cash: `manage_bees grade` derives grade from hive state including `smokeTaintPct` and residue (`registry-livestock-bees-actions.ts:1166-1205`), and sale paths apply grade-adjusted prices ([[lat.md/enterprise-economics#Chains and sale paths]]; `market-sale-paths.ts#qualityAdjustedPriceCents`).
- Withdrawal is surfaced in `get_apiary_quality` and observation (`foundation.ts:574-577`, `observe-views.ts:1458-1460`).

## What is broken / missing for an AI agent

- "Condemned lot" is still not a lot-level flag: a forced treatment destroys on-hive honey (`registry-livestock-bees-actions.ts:569-599`) but never marks an already-extracted `honey_extracted` lot as condemned. Such a lot remains saleable after a later forced treatment unless it falls under the colony withdrawal clock (which is colony-wide, not lot-specific).
- `matchingWithdrawalActive` in `food-safety.ts:64-77` checks herd treatments only; the honey-specific gate is a separate function, so a generic "residue" read may miss apiary holds.
- No dedicated `LOT_CONDEMNED` sale code exists; agents cannot distinguish a withdrawal hold from a condemned lot in tool feedback.

## How to fix

1. Add a `condemned`/`condemnedReason` field to honey lots and set it for matching lots during a forced treatment; reject at `sell_product` with `LOT_CONDEMNED`.
2. Unify herd and apiary withdrawal reads behind one `saleBlockForProduct` helper so generic food-safety views include honey.
3. Add a dispatcher test: forced treat → attempt to sell a pre-extracted honey lot → assert rejection and ledger correctness.
