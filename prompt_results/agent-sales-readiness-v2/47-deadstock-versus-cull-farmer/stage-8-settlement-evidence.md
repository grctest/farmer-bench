# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (static evidence)

- Cull cash path: `sellLivestock` -> ledger `cash`/`livestock_sales` + book-value removal (`registry-livestock.ts:2960-3010`) and `recordSaleReputation(..., 'livestock_buyer', netRevenueCents)`.
- Deadstock cost path: disposal fees to `losses` (`animal-care.ts:720-745`), late fine (`animal-care.ts:746-755`), Night compounding charge with standing hit and outbreak (`livestock-husbandry.ts:1670-1780`), and inspection duty charges (`waste-system.ts:686-700`).
- No phantom revenue from deadstock: both the herd gate and the scoped-id check reject before revenue is computed (stage 7).

## What is not established

- **No runtime probe was authorized** for this batch. No fixed-seed `--seed 1` season was run, so no observed cash/NAV/standing delta is claimed. Runtime not re-probed.
- The relative size of disposal cost vs cull revenue is not asserted.

## Fix / next step

When probing is authorized: run a `--seed 1` season with one herd, force a death, (a) assert the sale is rejected with `DEADSTOCK_NOT_SALEABLE` and cash is unchanged, (b) dispose late and assert the fine + compound charge appear, (c) sell a healthy cull and assert cash increases by the quoted net revenue and standing moves.
