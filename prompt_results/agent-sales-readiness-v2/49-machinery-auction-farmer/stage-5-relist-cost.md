# Stage 5 — Relist cost

`AUCTION_RELIST_COST_CENTS` is charged exactly once on reserve failure; relisting itself is free.

**Verified `[SV][RP]`.** The 7,500c constant is `engine/machinery.ts:1435`. `settle_machine_auction` checks cash (`:222-228`), posts `contractor_expense` debit / `cash` credit (`:229-246`) and accumulates `listing.relistCostCents` (`:247-254`). `relist_machine_auction` (`tools/registry/machinery-auction.ts:368-470`) only reopens a `not_sold` listing and reports `relistFeeCents:0` (`:464`). Seed-1 probe: cash −7,500c after failure, unchanged after relist; result `relistFee:0`.

**Fix.** None for money flow. The tool descriptions state this clearly, which is good agent-facing documentation.
