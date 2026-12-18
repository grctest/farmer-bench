# Stage 6 — Settlement: receivables, fees, inventory lots, ledger and NAV

**Stage verdict: functionally live and once-only, with the scheduled-id hazard PA-04.** Auction and cull cash post synchronously; processor receivables clear at Night; `process_livestock` lots carry provenance into `sell_product`; NAV counts surviving herds, inventory and receivables once. All claims are **source-verified**; no runtime probe.

## Evidence matrix

| Settlement path | Writer | Night / settlement caller | Ledger accounts | NAV read | Evidence class |
| --- | --- | --- | --- | --- | --- |
| Auction cash | `depth#auction` lines 459-481 | synchronous | `livestock` ↔ `cash` via `livestockSaleBookValueEntries(...,'cash')` | `cash`, herd delta | source-verified |
| Cull cash | `animal-care.ts#cull_livestock` (~lines 1084-1140) | synchronous | `livestock` ↔ `cash` | `cash`, herd delta | source-verified |
| Processor receivable | `markets.ts#send_to_processing` lines 1890-1913; `depth#processor_delivery` lines 817-841 | `market-system.ts#settleDueProcessing` line 550 → `#settleProcessingItems` line 1136 | book `receivables`; clear `cash` debit / `receivables` credit | `scoring.ts` `receivables` bucket (line 811) | source-verified |
| Inventory lot | `animal-care.ts#process_livestock` lines 1434-1465 | `sell_product` at sale | `inventory` debit; `livestock` credit; `livestock_sales` gain/loss | `scoring.ts` `inventory` bucket (line 771) | source-verified |
| Ledger balance | `src/farmbench/engine/ledger.ts#postLedgerEntry` | every posting | `CHART_OF_ACCOUNTS`; rejects unbalanced | `assertLedgerBalanced` in every state check | source-verified |
| Herd valuation | `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` | scoring | — | `scoring.ts` line 677 signed delta | source-verified |

## Complete trace

**Exposed / reachable.** No dedicated settlement tool is needed; settlement is the consequence of a successful sale or of the Night market system. The read side is exposed by `get_nav_breakdown` (`observability.ts#observabilityToolEntries`) and `get_balance_sheet`/`get_cash_flow_statement` (`finance-tax.ts` via `financeToolEntries`).

**Executed.** `createMarketSystem.run` calls `settleDueProcessing(next, clock)` only when `clock.phase === 'night'` (`market-system.ts` lines 549-550). `#settleDueProcessing` selects `kind:'processing'` items whose absolute ordinal `(dueYearIndex ?? yearIndex)*365 + dueDay <= now` (lines 1124-1132) — this handles same-year and cross-year due dates. `#settleProcessingItems` posts a balanced `cash`/`receivables` pair once per item with positive amount and removes it with `scheduled.filter(entry => entry.id !== item.id)` (lines 1142-1171).

**Effective / once-only.** Fees are embedded in the single settlement calculation; `cullSettlementCents` computes commission + yardage + shrink once, and `auctionSale`/`processor_delivery` use that result. No second fee posting exists. Ledger once-keys protect evasion fines (`livestockEvasionFineOnceKey`) and other scheduled postings; `postLedgerEntry` refuses an unbalanced entry outright, so no subsystem can mint cents by forgetting a contra leg.

**Persisted state and invariants.** `finance.cashCents` is reset from `accountBalanceCents(ledger,'cash')` after every sale and Night settlement. `assertStateInvariants` checks scheduled-id uniqueness (`invariants.ts` 1398-1401), non-negative safe `scheduled.*.dueDay`/`amountCents` (1614-1624), and ledger balance. `processorSlotLedger`/`processorDeliveryUsage` persist bookings across ticks.

**Observable.** `get_observation` projects `pendingInputs` from `state.scheduled` (`observe.ts` line 341); `foundation.ts#nextProcessorPickup` (lines 331-369) projects the next due processor item and its weather risk; `get_nav_breakdown` publishes the reconciled bucket map with basis labels (`scoring.ts#navBasisLabels`).

**NAV.** `computeDetailedNav` sums `inventory` from `state.inventory.reduce` (line 771) and `receivables` from the `receivables` account balance (line 811), and `environmentalQualityBreakdown` applies the signed `livestockNavValueCents(herd, openingHerd) - herd.valueCents` delta (line 677). The processing lot's `processedLotProvenance`/`headAlreadyRemoved` fields prevent a later `sell_product` from removing live head twice (`tool-plumbing.md#Livestock sales and processing`; `livestock-value.ts#weanedPremiumCentsFromLot`).

## Defects localized here

- **PA-04 (Medium):** all three scheduled receivable writers (`markets.ts` line 1892, `registry-livestock-depth.ts` line 831, `registry-livestock-sales.ts` line 1446 via `livestock-processing.ts#processorPickupFromSale` line 511) derive ids from `state.scheduled.length + 1`. Because `#settleProcessingItems` removes items by id with `filter`, an id collision silently drops a receivable (or violates `assertUnique` on the next tick). A persisted high-water counter is needed.
- **PA-03 (Medium) downstream effect:** a `dueDay > 365` item still settles at the correct absolute ordinal but is read with an out-of-range day by `foundation.ts#nextProcessorPickup` weather preview, so pickup risk can be mislabeled.

## Verified working (positive)

- Same-year and cross-year due dates use one absolute-ordinal authority in `#settleDueProcessing`.
- Each due receivable is removed exactly once in the normal (unique-id) path.
- Cash mirror matches the ledger after both gate fines and receivables postings.
- Processing gain/loss is booked once into `livestock_sales` with the inventory debit balanced by the herd-value credit.
