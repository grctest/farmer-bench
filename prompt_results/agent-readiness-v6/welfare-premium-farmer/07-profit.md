# 50.7 Profit — not verifiable (economic); cost/premium reconciliation partial

| Item | Handler/engine | Ledger/NAV | File:symbol | Verdict |
|---|---|---|---|---|
| Care costs | `husbandry_task` spec+crew wage (`animal-care.ts:474-527`), workforce rounds | balanced `payCost` postings; cash synced | `care.ts:58 CARE_TASK_SPECS` | Settled ✓ |
| Housing/training/transport/disposal | housing build, transport legs (stage 05), disposal compounding preview+charge | postings at action/Night | `livestock-husbandry.ts DISPOSAL_COMPOUND_*` (prompt symbol) | Settled ✓ |
| Premium cash | sell_product (cash), send_to_processing/processor_delivery (receivable→scheduled pickup `processorPickupFromSale` `processing.ts:488`) | `postLedgerEntry` (`ledger.ts:147`); `computeNav` (`scoring.ts:782`) | stage 06 table | Settled ✓ where premium exists |
| Blocked-sale cost | gate rejections return state unchanged with enabling tool (handlers read) | no partial debit found | `livestock-sale-gate.ts:405` callers | Recoverable ✓ |
| Mortality | tick + transport mortalityHead (sell/auction/send_to_processing only) | head/value removal | `livestock-tick.ts`, stage 05 | Partial (processor_delivery gap) |

Repeat cycle: care→housing→sale loop is source-repeatable (tick-claimed care, annual shear guard, per-sale gate). Year boundary: welfare/care/procedure seams persist on herd state; no reset found in handlers read. No tool aggregates "premium earned vs care spent" — agent must join responses (observability leg, Finding WP50-05 Low).

Economic verdict: **not demonstrated**. Maximum premium is +8% (`WELFARE_MAX_PREMIUM 0.08`) on product/processor outlets only, against per-task care costs + crew wages at every duty — source arithmetic alone cannot prove net profit, and no run was executed (runtime not probed). Generic reference unprofitability (`README.md:3`, crop/layer driver) is not persona evidence either way.

Gate: … Settled ✓ / Repeatable ✓ / Economical **not verifiable**.
