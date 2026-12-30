# Stage 6: Ticket reconciliation

## Scope

Does `buildSettlementTicket` deduct shrink weight and drying cents from the amount actually paid?

## Docs consulted

- `lat.md/crop-operations.md#Hauling and storage` — the settlement ticket and credit rules.
- `lat.md/marketing-channels.md#Elevator and freight` — `buildSettlementTicket` as the live ticket builder.
- `lat.md/enterprise-economics.md#Chains and sale paths` — net proceeds and payable price.

## What works (`source-verified` + `runtime-probed`)

- `buildSettlementTicket` prints a line-by-line ticket and sums the lines to `netCents` ([elevator.ts:884-1005](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:884)). It supports `shrinkQuantityBu`, `dryingFeeCents`, grade discount, dockage, handling, freight and queue idle.
- `settle_elevator` builds the ticket, then calls `settlementCashReconciliation` and fails closed with `SETTLEMENT_RECONCILIATION_FAILED` if cash posted differs from the ticket net ([logistics.ts:2128-2166](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2128), [elevator.ts:1159](/workspace/farmer-bench/src/farmbench/engine/elevator.ts:1159)).
- Seed-1 probe on the 20% corn lot:
  - `settle_elevator` ticket lines: `gross 429,137`, `drying_charge -30,000`, `grade_discount -51,474`; `netCents = 347,663`; actual cash delta = **347,663c**. It reconciles exactly.
  - The settlement also reported `shrinkQuantityBu: 67.5` and `paidQuantity: 932.5` in `data`.
- A dry (13%, US No. 2) lot: ticket `gross 460,200`, `grade_discount -9,200`, net/cash **451,000c**; no drying or shrink lines because none applied.

## What is broken or missing

1. **The live `settle_elevator` ticket has no moisture-shrink line.** It passes `quantityBu: settlement.paidQuantityBu` (932.5) and never passes `shrinkQuantityBu` ([logistics.ts:2118-2127](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2118)). `buildSettlementTicket` supports `shrinkQuantityBu` and would print `moisture_shrink`, but the direct settlement path does not use it. The only place the 67.5-bushel shrink appears is `data.shrinkQuantityBu`; the ticket lines alone cannot be reconciled from gross delivered to paid.
2. **The same ticket has no explicit `paidQuantityBu` or `grossQuantityBu` lines.** The gross line is 429,137 = 932.5 × 460.2, so an agent that assumes the 1,000 delivered bushels were the ticket quantity will compute a different (wrong) price per bushel.
3. **The grade discount line is back-solved from the post-shrink paid price** (`ticketPriceCentsPerBu` = `priceBeforeCertification + gradeHaircutCents / paidQuantityBu`, [logistics.ts:2085-2098](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2085)); it is not a raw-quote × gross line. The net still reconciles, but the line labels do not display the underlying `gross bushels × market quote − shrink × quote − grade`.
4. **The response also prints an advisory `moistureDiscountPreviewCents` (46c) that is not on the ticket and not in cash.** That can look like an unexplained missing discount.

## Fixes

- In `settle_elevator`, pass `quantityBu: settlement.grossQuantityBu` and `shrinkQuantityBu: settlement.shrinkQuantityBu` to `buildSettlementTicket`, price the gross line at the pre-haircut quote, and print `moisture_shrink` explicitly; verify the resulting net still equals cash. Also add `grossQuantityBu` and `paidQuantityBu` to the ticket object.
- Or, if the current paid-bushel ticket layout is retained, add explicit `grossQuantityBu`, `paidQuantityBu` and `shrinkQuantityBu` fields to `SettlementTicket` and print them on the receipt; keep the line sum reconciling.
- Remove or rename the non-cash `moistureDiscountPreviewCents` on the settlement response so every printed discount is either a ticket line or clearly marked advisory.

## Evidence

- `source-verified`: `elevator.ts#buildSettlementTicket`/`#settlementCashReconciliation`; `logistics.ts#settle_elevator` ticket construction.
- `runtime-probed`: seed-1 wet and dry `settle_elevator` tickets and cash deltas; the wet ticket reconciles to cash but has no `moisture_shrink` line.
