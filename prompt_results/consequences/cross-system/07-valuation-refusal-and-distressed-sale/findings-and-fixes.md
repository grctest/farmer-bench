# Findings and fixes - valuation, refusal and distressed sale

Evidence classes: **source-verified** (current `src/farmbench/**`), **committed-artifact** (`lat.md/`, `README.md`, `CHANGELOG.md`), **historical** (prior report in this folder). No **runtime-probed** claim exists: runtime is not re-probed in this audit.

## Resolved since prior audit

The prior report in this folder (historical) carried two findings. Current source is the authority for their status.

- **F-07-01 - buyer-default cascade read but never written - PARTIALLY RESOLVED.** The prior audit found no writer of `buyer_default:<contractId>`. Current `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` now appends `buyerDefaultKey(contract.id)` when a forward contract has a seller shortfall, and calls `src/farmbench/engine/reputation.ts#recordDefaultReputation`; `#settleDueForwardContracts` consumes the marker for the deferred-payment haircut (`BUYER_DEFAULT_HAIRCUT_PCT`), `#clearBuyerDefaultMarkers` is the appeal clear path, and `src/farmbench/engine/observe-views.ts` projects it. The implementing symbols are `#buyerDefaultKey`, the shortfall branch in `#settleDueForwardContracts`, and `#recordDefaultReputation`. **Residual gap:** the only writer is the farm's own shortfall; no public workflow simulates a *buyer* failing to pay, so "buyer non-payment" is still not an end-to-end event even though the marker and haircut are now reachable. This remains a Medium semantic gap below.
- **F-07-02 - scheduled collection posts without a ledger once-key - STILL OPEN.** `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` still calls `postLedgerEntry` with no `onceKey`; idempotency rests only on removing the scheduled row in the same committed state write. The deferred-payment posting in `#settleDueForwardContracts` shares the same structural-only pattern. Detail below.

The prior report's matrix row "Buyer default ... no writer exists" and its gate-9 PARTIAL are historical; the writer now exists, and gate 9 is still PARTIAL for F-07-02 plus F-07-05.

## Findings (severity-ranked)

### F-07-03 - Medium - Buyer standing applied twice on one elevator ticket

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/logistics.ts`, `settle_elevator.invoke`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`counterpartyScore` branch, `applyCounterpartyTerms`); `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement`, `#buildSettlementTicket`.
- **Caller chain:** `src/farmbench/runner/dispatcher.ts#invokeTool` -> `#invokeToolCore` -> `src/farmbench/runner/tool-validation.ts#validateToolArgs` -> `settle_elevator.invoke` -> `src/farmbench/engine/elevator.ts#assertLotSaleable` -> `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` -> `settledLotPriceCents({ counterpartyScore })` -> `applyReputationTermsToSettlement(...)` -> `#buildSettlementTicket` -> `src/farmbench/engine/markets.ts#sellSpotLot` -> `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Persisted before/after:** before: `reputation.counterparties[<buyer>].score` (say 50), lot grade/moisture/value. After: same standing plus one `recordSaleReputation` gain (+1/+2), lot quantity reduced, `elevator.settlements` gains one row, cash gains the ticket net. No standing field is consumed or mutated by the pricing itself.
- **Ledger/NAV effect:** the per-unit price is multiplied by `reputationPriceMultiplier(score)` (0.95-1.05) inside `settledLotPriceCents` *and* by `reputationTermsMultiplier(score)` (0.9-1.1) in the handler: a product of 0.855-1.155 instead of one bounded adjustment. At score 100 the elevator pays up to 15.5% over the base quote; at 0 it pays 14.5% under. Cash, inventory and NAV all carry the compounded number. This is the only `counterpartyScore:` call site in `src/farmbench` (grep), while `buildSettlementTicket` and `elevatorSettlementWithReputation` deliberately throw when a second reputation adjustment is supplied.
- **Exact fix:** in `settle_elevator.invoke`, delete `counterpartyScore: buyerScore` from the `settledLotPriceCents` input so the existing `applyReputationTermsToSettlement` is the single elevator standing adjustment (alternative: keep `counterpartyScore` and drop the later terms multiplier, but then the ticket's `reputation_adjustment` line must be fed `reputationPriceMultiplier` instead). Keep `deliveryMissPenaltyCents` as its own non-standing deduction.
- **Positive regression:** at neutral standing 50, sell one graded corn lot through `settle_elevator` and through `sell_spot`; the per-bushel elevator price equals the spot quote and the ticket's `reputation_adjustment` is 0.
- **Negative regression:** at standing 100 (and 0), the elevator per-bushel price is at most `1.1 x` (at least `0.9 x`) the grade-adjusted market quote; assert it is *not* `1.155 x` / `0.855 x`. Cash posted equals the ticket net in both cases.

### F-07-01 (residual) - Medium - Buyer non-payment is not a reachable event

- **Evidence class:** source-verified; committed-artifact (`lat.md/marketing-channels.md`: "no current public workflow writes that marker" for buyer nonpayment).
- **Where:** `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey`; writer `#settleDueForwardContracts` (seller shortfall only); readers `#settleDueForwardContracts` (deferred payment) and `src/farmbench/engine/observe-views.ts`; clear `#clearBuyerDefaultMarkers` via `src/farmbench/tools/registry/market-channels.ts` `appeal_contract_default`.
- **Caller chain:** `record_ancillary_income`/contract delivery shortfall -> `settleDueForwardContracts` -> marker + `recordDefaultReputation` -> Night deferred-payment settlement -> haircut.
- **Persisted before/after:** before: contract open, `receivableCents > 0`, no marker. After a shortfall: `buyer_default:<contractId>` present, buyer standing -25/-30, `blacklistedBuyers` may gain the buyer, buyback lien scheduled. The marker is not year-scoped and survives rollover.
- **Ledger/NAV effect:** the later deferred payment posts `cash` at `receivable - haircut` with the haircut debited to `marketing`; the marker therefore reduces the farm's own receivable after its own shortfall. A true buyer nonpayment would instead need the buyer's payment to fail while the farm delivered.
- **Exact fix:** either (a) add a buyer-side failure event: at `paymentDay`, a seeded/standing-driven buyer nonpayment writes the same marker, files a loss notice and moves the buyer's standing, or (b) rename/reshape the marker as a contract-default marker (not buyer default) and remove the claim that buyer nonpayment is modelled. Option (a) is the economic fix.
- **Positive regression:** on-time deferred payment with no marker pays the full receivable at par and leaves standing unchanged.
- **Negative regression:** force one buyer nonpayment -> marker written once, next settlement applies the published haircut, `appeal_contract_default` with evidence clears it once and restores standing only by the recorded outcome.

### F-07-02 - Low - Collection and deferred-payment postings are not journal-keyed

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` (posting at the `Collection received` memo) and `#settleDueForwardContracts` (deferred payment). Contrast `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`.
- **Caller chain:** Night `src/farmbench/engine/market-system.ts#createMarketSystem` -> `src/farmbench/engine/marketing-contracts.ts` settlement -> `postLedgerEntry`.
- **Persisted before/after:** before: scheduled `collection` item (amount, due day) and ledger without the collection posting. After: item removed and cash/marketing posted in one state write.
- **Ledger/NAV effect:** double posting is possible only if a replay restores the scheduled row while retaining the ledger (for example a partial rollback or a hand-edited snapshot); normal snapshot replay restores both together, so no double-post is demonstrated. Same class at the deferred payment (`receivableCents` zeroed in the same write).
- **Exact fix:** pass `settlement:collection:<item.id>` (and `settlement:deferred-payment:<contract.id>`) as the `postLedgerEntry` once key, and heal the scheduled row/contract field from the journal on replay.
- **Positive regression:** a normal collection posts once, removes the item and emits one notice.
- **Negative regression:** re-run the same evening with the scheduled row restored -> the second posting is refused by the once key and the state is unchanged.

### F-07-04 - Low - `delivery_miss` penalty fund is read and cleared but never written

- **Evidence class:** source-verified.
- **Where:** builder/reader `src/farmbench/engine/market-system.ts#deliveryMissKey`, `#deliveryMissPenaltyCents`; readers `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (`deliveryMissPenaltyCents`) and `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`; clear `src/farmbench/tools/registry/logistics.ts` `settle_elevator`. Writer: none (grep of `delivery_miss` across `src/farmbench` returns only these). The live miss consequence is `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, which posts the 8 c/bu cash penalty and lowers `counterpartyStanding`.
- **Caller chain:** Night `applyDeliveryWindowMisses` -> standing/penalty; sale handlers -> `getBuyerStanding`/`directDeliveryOutcome` read the empty fund; `settle_elevator` clears it.
- **Persisted before/after:** the `delivery_miss:<buyer>` funds entry is never created; `counterpartyStanding` is lowered and the booking is removed instead. `directDeliveryOutcome` can therefore only infer lateness from past-due bookings that the Night pass has already deleted.
- **Ledger/NAV effect:** none from the fund; the cash penalty is posted once by the Night pass. The dead fund reads cannot change any price.
- **Exact fix:** remove the `delivery_miss` fund reads and the elevator clear, or persist a non-cash miss record (`{buyer, bushels, day}` on `marketSalePaths`) from `applyDeliveryWindowMisses` and read that for lateness; never reuse it as a second cash penalty.
- **Positive regression:** on-time delivery -> no miss record, standing +2, no cash penalty.
- **Negative regression:** a missed window -> exactly one cash penalty, one standing delta, one visible miss record; a later sale does not charge the penalty again.

### F-07-05 - Low - Elevator ticket id blocks a legitimate second partial settlement

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` (inputs `lotId`, `yearIndex`, `day`, `workOrderId`); replay guard in `src/farmbench/tools/registry/logistics.ts` `settle_elevator`; partial quantity `Math.min(lot.quantity, input.quantityBu)`.
- **Caller chain:** `settle_elevator` -> derived id -> persisted `elevator.settlements` check -> `sellSpotLot(quantity)` -> partial lot decrement.
- **Persisted before/after:** after a partial settlement the lot still holds quantity, but the derived ticket id is unchanged for the same lot/day/work order; a second settlement of the remainder is refused `ALREADY_SETTLED`.
- **Ledger/NAV effect:** no double cash (safe), but the remainder cannot settle until the next day or another receipt lot, delaying cash.
- **Exact fix:** include settled quantity and destination in the derived id (`SETTLE-<workOrderId>-<year>-<day>-<lotId>-<paidQty>-<dest>`), keeping the supplied-`ticketId` replay guard; or refuse partial quantities explicitly with `VALIDATION_ERROR` and document full-lot settlement.
- **Positive regression:** two distinct partial loads of one lot on one day post two settlement rows and two cash credits that sum to the whole lot.
- **Negative regression:** an exact replay of either load is refused by the identical derived id.

### F-07-06 - Low - Score-band buyer blacklist names a read-only tool, not an appeal

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (band cause -> `get_market_standing`); appeal `src/farmbench/tools/registry/market-channels.ts` `appeal_contract_default` only accepts persisted-list buyers.
- **Caller chain:** sale handler -> `buyerStandingBlock` -> refusal data `enablingTool`.
- **Persisted before/after:** `reputation.counterparties[<buyer>].score` below the blacklist band (15); no `blacklistedBuyers` entry, so the appeal's precondition is absent.
- **Ledger/NAV effect:** none directly; the buyer stays unusable and the alternative buyer may price worse.
- **Exact fix:** persist a `blacklistedBuyers` entry whenever the score band trips (so the existing evidenced appeal applies), or extend `appeal_contract_default` to accept a band-cause buyer with corroborating evidence.
- **Positive regression:** a band-blacklisted buyer with evidence is appealable once; on grant the block clears and standing moves only by the recorded outcome.
- **Negative regression:** an appeal without evidence is refused and the blacklist remains.
