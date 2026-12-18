# Stage 7 — Sale

**Verdict: Partially functional.**

The milk/product outlet (`sell_product`) is a real state-derived settlement path with the
shared livestock sale gate, residue/traceability checks, a milk outlet block, processor pickup
scheduling and one ledger posting. Live-animal, auction, cull and processor paths are
registered and documented as sharing the same gate, but only `sellLivestockProduct` was
re-derived line by line in this pass; the other outlets are committed-artifact claims.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `sell_product` (`LIVESTOCK_ONLY_TOOLS`, admitted for livestock or value-added inventory); `process_livestock` and `send_to_processing` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `animal-care.ts`); `manage_livestock action=sell|auction|processor_delivery`; `get_processor_queue`; `cull_livestock` (`animal-care.ts`); `sell_forage` (`registry-work-order-forage.ts` group) | source-verified (registration) |
| Reachable | Pass | `sell_product` needs inventory or a herd; the source herd gate runs when live head is removed; processor pickup schedules when `schedulePickup`/`channel=processor` | source-verified |
| Executed | Partial | `sellLivestockProduct` (`registry-livestock-sales.ts:476`) resolves the product from the catalog, refuses unmapped products, rejects caller price keys (`PRODUCT_PRICE_ARGS` → `INVALID_SALE`), echoes caller quality keys as `ignoredCallerArgs`, checks traceability and residue tests, applies the milk outlet block, and posts once via `postLedgerEntry`. `manageLivestockDepth` (`registry-livestock-depth.ts`) owns auction/processor delivery with engine-owned `AUCTION_RESERVE_FRACTION` (0.85) and `AUCTION_SHRINK_PCT` (2.5), echoing caller bid/reserve/commission/shrink. `process_livestock`/`send_to_processing` were not re-read this pass | source-verified (sell path) / committed-artifact (other outlets) |
| Effective | Partial | Milk settlement: lot quality frozen at collection, `milkOutletBlock` grades tank temperature/SCC/antibiotic once for the processor and alternates (alternate payable capped at 1.0, processor may reach 1.25), dump and spoilage shares applied, component/SCC multiplier applied once. Live head is removed only when the sold product matches the species cull product (`CULL_PRODUCT_BY_SPECIES`); `livestockSaleGate` runs before pickup, inventory or cash, so standstill/quarantine/withdrawal/clinical-sickness/deadstock/traceability refusals cannot be bypassed by switching outlet. Processor capacity is a persisted slot ledger refused before head/value removal | source-verified |
| Observable / recoverable | Pass | Refusals carry specific codes (`LIVESTOCK_SALE_GATE_CODES`), `withdrawalCause`, `daysRemaining`, `blockedIds`, `enablingTool`; `livestockSaleEnablingTool` maps each code to a clearing tool. A failed residue test carries `RESIDUE_TEST_FINE_CENTS` (30,000) | source-verified |
| Settled / durable | Partial | `livestockSaleBookValueEntries` balances proceeds against removed book value and inventory book value, then the ledger is the cash authority (`accountBalanceCents(ledger,'cash')`); a processor pickup posts to `receivables` and adds a scheduled item instead of cash. Source shows one posting per call, but no replay/idempotency key is visible on the milk product sale itself; a retry with remaining inventory is a new sale, and with no inventory is refused `INSUFFICIENT_INVENTORY` | source-verified |
| Repeatable / economical | Not re-probed | No sale executed; cash/receivable posting and gate parity across all outlets not runtime-verified | not re-probed |

## Full trace

1. **`sell_product product=milk|beef-calf|cull-cow|graded-carcass`** → `sellLivestockProduct`
   (`registry-livestock-sales.ts:476`).
2. Product must be catalog livestock and mapped to a species (`isMappedLivestockProduct`);
   caller price keys are refused; quality inputs are ignored.
3. Honey goes through the apiary hold first (out of cattle scope).
4. Lots of the product/unit are consumed in order; `remaining != 0` → `INSUFFICIENT_INVENTORY`
   before any mutation.
5. Requested live head is only allowed for the matching cull product; herd lookup then runs
   `livestockSaleGate` with the real herd (`ordinal`, `currentTick`), returning the gate code,
   reason, enabling tool and withdrawal details on refusal.
6. Processor pickup: `processorPickupFromSale` creates a scheduled `processing` item with the
   crop-year index carried across day-365 rollover; head is removed through
   `removeHeadAndValue` and a sale movement is appended.
7. `livestockSaleBookValueEntries` builds the balanced posting:
   proceeds to `cash` (or `receivables` for pickup), inventory at book, removed herd value at
   book, margin to `livestock_sales`.
8. **Other outlets**: `manage_livestock action=sell` quotes with `cullQuoteForHerd`; `auction`
   and `processor_delivery` are in `manageLivestockDepth`; `cull_livestock` settles the engine
   cull value with transport adjustment; `send_to_processing` is the dedicated carcass path.
   The design docs state every one funnels through `livestockSaleGate` and the same withdrawal
   and quarantine checks (`lat.md/livestock-systems.md#Movement, processing, and reportables`).
9. **Night**: `settleDueProcessing` settles due processor pickups on the scheduled due date
   (`market-system.ts`); processor slots are persisted by `processorSlotLedgerKey`.
10. **Ledger/NAV**: one balanced posting per sale; inventory and livestock book value leave NAV
    and cash or receivables enter it; the margin hits `livestock_sales`.

## Findings and leads

- **Medium (F-07-01)**: no replay/idempotency key is visible on the product-sale posting. The
  dispatcher commits state after the handler, so a retried invocation normally sees the already
  reduced inventory; but a transport-level retry that re-sends the same arguments against the
  pre-call state could double-post. The processor path uses a scheduled id, which is safer.
  Exact fix: derive a sale once-key from `(productId, lotIds, quantity, clock ordinal)` and use
  `postOnceKeyedLedgerEntry` (`src/farmbench/engine/ledger.ts`).
- **Low**: `requestedHead` is silently capped to sold quantity (`Math.min(requestedHead, quantity)`);
  the result's `ignoredHeadArgs` is only populated when head was already removed.

## Not verified

`process_livestock`, `send_to_processing`, auction and cull settlement were not re-read this
pass; their gate parity is a committed-artifact claim from `lat.md`, not re-derived
(`not re-probed`).
