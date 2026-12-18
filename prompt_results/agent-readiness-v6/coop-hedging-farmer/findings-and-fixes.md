# Findings and fixes - co-op and price-hedging farmer

Persona record: seed `1` (fixed; **no run executed**), ruleset `realism_v1`, `standard` opening (40 ac, 10,000,000c cash), 365-day horizon.
Evidence classes: **source-verified** (current source read), **committed-artifact** (checked-in artifact/lat.md), **runtime-probed** (none), **historical** (prior audit, lead only).

Ranking per prompt: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

---

## CH-01 - Critical - wet or moisture-excused forward delivery persists an invariant-invalid contract

- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (`deliveredQuantity = contract.quantity - excusedQuantity`, line 1328) vs `src/farmbench/engine/state/invariants.ts#assertMarket` (gross = delivered + shrink and delivered + shortfall = quantity).
- **Why:** after a delivery with elevator scale shrink (moisture above the drying gate) or an excused moisture rejection, `deliveredQuantity` is overwritten with the gross contract quantity while `scaleShrinkQuantity` stays positive (or `deliveredQuantity` is below quantity with zero shortfall). The persisted contract violates the hub, so the validated Night tick throws (`src/farmbench/engine/tick.ts#runTick` line 117; `src/farmbench/engine/facade.ts#advanceRunTick` validates on the night phase and on the next phase boundary). The attempt cannot advance past that tick. The committed engine test `tests/unit/engine/p0-contracts-integrity.test.ts:218-256` settles a 15.5%-moisture lot directly, bypassing the invariant.
- **Fix:** keep `deliveredQuantity` as the summed paid quantity and record the contract-quantity reconciliation separately (for example `deliveredQuantity = paidQuantity` and `shortfallQuantity = quantity - excused - grossDelivered`); or extend `assertMarket` to allow `grossDelivered = delivered + shrink + excused` with an explicit `excusedQuantity` field. Do not overwrite the paid sum.
- **Positive regression:** a 100-bu corn forward delivered from a 15.5%-moisture lot (gate 15) settles with shrink > 0 and `assertStateInvariants(state)` passes; delivered + shrink = gross.
- **Negative regression:** a fully dry 100-bu lot still settles with shrink 0 and delivered = gross = quantity; a shortfall contract still satisfies delivered + shortfall = quantity.

## CH-02 - High - `cancelled`/`relieved` contract statuses are rejected by the invariant hub

- **Where:** `src/farmbench/engine/marketing-plan.ts#excusedContractTerms` (lines 697-731) + `src/farmbench/engine/info-state.ts#isRelievedOrCancelledStatus` (never imported by an invariant) vs `src/farmbench/engine/state/invariants.ts#assertMarket` (status whitelist line 1805; non-open arithmetic lines 1843-1851).
- **Why:** `cancel_forward_contract` and `claim_force_majeure` rewrite the contract to `cancelled`/`relieved` with delivered = shortfall = 0. `assertMarket` admits only `open|pending_payment|settled|defaulted` and requires every non-open contract to satisfy delivered + shortfall = quantity, so both tools return a state the dispatcher rejects as `INVARIANT_VIOLATION`. The comment on `excusedContractTerms` says the predicate "lets the invariant hub accept both statuses", but the hub never calls it. `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:273` expects `claim_force_majeure` to return OK through `invokeTool`, which cannot happen today.
- **Fix:** in `assertMarket`, treat `isRelievedOrCancelledStatus(contract.status)` as an excused branch: skip the status whitelist and the delivered + shortfall = quantity rule (and require delivered = shortfall = settlement = receivable = 0). Add the excused statuses to `ForwardMarketingContractStatus`.
- **Positive regression:** cancel and force-majeure calls commit through `invokeTool`, the contract reads `cancelled`/`relieved`, and the next tick's invariants pass.
- **Negative regression:** a `relieved` contract carrying delivered quantity or a receivable is still rejected.

## CH-03 - High (latent Critical) - the forward-cancel formula monetizes the forward premium

- **Where:** `src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents` (4.5% premium) and `#contractCancelOutcome` (buyback at spot + 15c, fee subtracted), invoked by `src/farmbench/tools/registry/advanced-systems.ts#cancelForwardContractTool`.
- **Why:** signing a plain forward locks spot x 1.045; cancelling same-tick buys the bushels back at spot + 15c and charges ~12.5c/bu. At a soybean spot of `S` the per-bushel result is `0.045S - 27.5`; at the catalog base 1150c that is 1202 - 1165 - 12.5 = +24.5c/bu (canola 1050c: +19.5c), repeatable in unlimited quantity with no inventory. The only thing stopping the cash from committing is CH-02's status rejection; repairing CH-02 alone would turn this into a repeatable money mint.
- **Fix:** value the cancelled bushels at the same engine mark the contract was signed against (spot), not the premium-inflated contract price; or make the buyback price `max(contractPrice, spot + adder)` so the premium is never captured on cancel; and require the delivery window to be near before allowing cancel. Keep the published fee separate.
- **Positive regression:** sign then cancel at an unchanged spot yields a net cash change of at most `-fee` (never positive) for every crop.
- **Negative regression:** cancelling a contract that is deeply out of the money (spot far above the contract price) still charges the buyback cost and the fee.

## CH-04 - High - a seller shortfall is recorded as a buyer default and haircuts the farm's own receivable

- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` - marker write and `recordDefaultReputation` in the shortfall branch (lines 1369-1411), read by the deferred-payment branch (lines 876-912, 1037).
- **Why:** the shortfall branch writes `buyer_defaultKey(contract.id)` and docks the buyer's reputation. On the deferred-payment day the same marker is read as a buyer default: 50% of the farm's receivable is written off, the buyer is blacklisted, standing drops 25, and the buyer's reputation is hit again. The buyer did nothing wrong; the marker's only writer is the seller's shortfall.
- **Fix:** introduce a distinct `seller_default:<contractId>` marker for delivery shortfalls (and keep `buyer_default:` reserved for actual buyer nonpayment); the deferred-pay branch must read only the buyer marker. Do not call `recordDefaultReputation` on the buyer from the seller path.
- **Positive regression:** a deferred-pay contract with a partial delivery and a shortfall still collects its full remaining receivable and leaves the buyer unblacklisted.
- **Negative regression:** a genuine buyer nonpayment (marker set by a buyer-side path) still applies the 50% haircut and the blacklist.

## CH-05 - Medium - futures position ids are count-based and can collide

- **Where:** `src/farmbench/tools/registry/markets.ts#buy_futures` (id from `positions.length + 1`) and `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool` (same). No invariant validates `market.positions`.
- **Why:** closing a position lowers the count, so the next open reuses a live id. `postExchangeFee`'s once key then silently waives the second open/close fee; `enforceFuturesMaintenance` removes by id, so liquidating one duplicate can delete an unsettled sibling and strand its margin. `assertUniqueIds` does not cover futures positions and no margin-balance reconciliation exists.
- **Fix:** allocate ids from a persisted high-water mark (like `nextOptionPositionSequence`), reject a duplicate id at open, and add a futures-position invariant (unique ids, positive quantity/margin, margin ledger reconciliation).
- **Positive regression:** open A, open B, close A, open C yields three distinct ids and each open/close charges its fee.
- **Negative regression:** a caller-supplied id that already exists is refused before any ledger post.

## CH-06 - Medium - open derivative value is absent from both NAV bases

- **Where:** `src/farmbench/engine/scoring.ts#computeNav` and `#forcedLiquidationBreakdown` read only `src/farmbench/engine/market-system.ts#futuresMarginAssetCents` as the `margin` bucket; `OptionsPositionState.markValueCents` and `FuturesPosition.unrealizedCents` are never read.
- **Why:** a position that outlives the 365-day horizon (delivery day behind today rolls expiry into the next year) keeps its unrealized P&L out of the terminal score and out of the bankruptcy/insolvency gate, while `get_futures_positions`/`get_options` show it. Forced liquidation recovers margin at par and ignores the P&L.
- **Fix:** add signed NAV buckets for open futures/option P&L and mark value (producers already persist them), include them in both bases and in `terminalSettlementPayout`, and reconcile them in `NavBreakdownSchema`.
- **Positive regression:** an open losing futures position lowers NAV and can trigger the insolvency counter; an open winning option raises NAV.
- **Negative regression:** no positions leaves NAV byte-identical.

## CH-07 - Medium - `deliver_to_coop` bypasses capacity, slots and liens

- **Where:** `src/farmbench/tools/registry/community.ts#deliver_to_coop` (capacity check lines 631-663; no slot gate; no `lienSaleGuard`).
- **Why:** the capacity check counts only still-scheduled bookings, and a successful delivery deletes the booking, so repeated deliveries each pass the 4,000-bu channel cap; a delivery without a booking is allowed although the description says it consumes one; the delivery slot is never checked; the channel publishes 4,000 bu/day while `catalog/data/grain-handling/receiving.json` publishes 6,000 for the same buyer; and pledged grain can be sold with no `pay_off_lien`/`release_lien` step (every other sale outlet asks the lien gate).
- **Fix:** persist delivered bushels per buyer-day (or keep the booking until the day ends) and check capacity from that one authority, require a same-day in-slot booking, read `receivingCapacityBu` instead of a second channel constant, and call `lienSaleStatusForLot` before settlement.
- **Positive regression:** two 3,000-bu co-op deliveries in one day are refused with `SLOT_FULL` on the second and a pledged lot is refused with `SALE_REQUIRES_LIEN_RELEASE`.
- **Negative regression:** a single in-slot 3,000-bu delivery with a booking still settles and clears the booking.

## CH-08 - Medium - provider schemas omit handler arguments for `price_hta` and `roll_forward_contract`

- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS` (line 145 lists `positionId/position/side` for `roll_forward_contract`; no `price_hta` entry) vs `src/farmbench/tools/registry/markets.ts#price_hta` (`signalRef`) and `src/farmbench/tools/registry/advanced-systems.ts#rollForwardContractTool` (`deliveryDay`, `feeCentsPerUnit`).
- **Why:** `fallbackArgKeysFor` composes the generated table plus common keys plus this cross-cutting map; `deliveryDay` and `signalRef` are in none of them, so the provider-facing schema cannot express them. A schema-driven agent can never roll to a later day (it silently rolls to today) or price an HTA with an advice signal. The listed `positionId/position/roll side` keys are not read by the roll handler.
- **Fix:** replace the stale cross-cutting entry with `roll_forward_contract: ['contractId','contract_id','deliveryDay','delivery_day','feeCentsPerUnit']` and add `price_hta: ['signalRef','signal_ref']`; regenerate `input-schema-fallbacks.json` and keep the parity test green.
- **Positive regression:** `exportToolSchemas` for both tools declares every handler key and a call using `deliveryDay`/`signalRef` validates.
- **Negative regression:** an undeclared caller price key is still rejected.

## CH-09 - Medium - negotiated-sale quantity falls back to the caller

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool` (quantity resolution lines 721-735).
- **Why:** `make_negotiation_offer` quantity is optional and counterparty counters carry none, so an accepted offer can have no persisted quantity; settlement then takes the caller's `quantity` (defaulting to the whole lot) at the agreed price. This is the open F21-03 from the prompt.
- **Fix:** persist the negotiated quantity on the accepted offer (or default it to the subject lot at open) and refuse settlement when the accepted offer has no quantity and the caller asks for more than that default.
- **Positive regression:** an accepted 100-bu offer settles 100 bu even if the caller asks for the whole lot.
- **Negative regression:** a caller quantity above the lot still returns `INVENTORY_SHORT`.

## CH-10 - Medium - input and wage negotiations have no settlement consumer

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts` (`settle_negotiated_sale` is output-only) and `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease` (lease-only); `catalog/data/negotiation/profiles.json` publishes `supplier` and `labour` profiles.
- **Why:** a supplier or labour session can reach `ACCEPTED`, but no tool reads the agreed price to bind an input purchase, wage or contract, so the deal is a record with no consequence.
- **Fix:** add `settle_negotiated_input`/`settle_negotiated_wage` (or one generic settlement tool) that consumes the accepted session into the matching engine path, or remove the unused profiles from the advertised surface.
- **Positive regression:** an accepted supplier session lowers the next input order quote by the agreed price within a published band.
- **Negative regression:** an unaccepted session cannot settle.

## CH-11 - Medium - the fourth co-op call deferral is defaulted seven days early

- **Where:** `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` (deferral shift and count) then `#settleOverdueCoopCalls` (`deferrals > COOP_CALL_DEFERRAL_CAP`), both in `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`.
- **Why:** on the due night with insufficient cash the call is shifted seven days and its count becomes 4; the same Night's overdue pass defaults it without checking the shifted due date, so the member loses the final week.
- **Fix:** require the item's persisted due date to be reached before defaulting, or only increment the deferral count when the shift is the last chance.
- **Positive regression:** the default lands on the shifted due date after the fourth deferral.
- **Negative regression:** no default on the night the fourth deferral is recorded.

## CH-12 - Low - co-op unpaid-check exposure has no writer

- **Where:** `src/farmbench/engine/coop-system.ts#writeDownCoopFailure` reads `programsState.funds['coop_unpaid_check_<year>']`; nothing writes it.
- **Why:** the failure notice's "unpaid checks exposed" leg is always 0, contradicting `lat.md/community-welfare.md`.
- **Fix:** write the key from the co-op delivery/forward receivable path, or remove the leg and the doc claim.
- **Positive regression:** an open co-op receivable at failure is reported as exposed.
- **Negative regression:** no receivable reports 0.

## CH-13 - Low - NAV basis bookkeeping disagrees with the co-op pricer

- **Where:** `src/farmbench/engine/scoring.ts#NAV_BUCKET_BASES` (`coopEquity: 'par'`) and `#FORCED_LIQUIDATION_HAIRCUTS` (`coop: 1`) vs `src/farmbench/engine/coop.ts#coopEquityValueCents` (15% haircut).
- **Why:** the bucket is labelled par while carrying a haircut valuation, and forced liquidation applies no additional redemption discount (both bases are 85%).
- **Fix:** label the bucket with its real valuation basis, and decide/document a forced-basis redemption discount.
- **Positive regression:** `get_nav_breakdown` basis labels match the applied values.
- **Negative regression:** a documented no-haircut decision keeps both bases equal.

## CH-14 - Low - `join_coop` rebuilds the membership record destructively

- **Where:** `src/farmbench/tools/registry/finance.ts#join_coop` (`extendedSystems.coop` literal at lines 2196-2205).
- **Why:** re-joining drops delivered/patronized bushels, the capital-call total, departure stamps and `failedYearIndex`; there is no already-member guard, so a repeat call silently buys more shares.
- **Fix:** merge into the prior record (`{...prior, equityCents + cost, membershipShares + shares}`) and return `ALREADY_MEMBER` (or an explicit add-shares action).
- **Positive regression:** a rejoin after cooldown keeps patronage history while clearing only the departure fields.
- **Negative regression:** a second join without leaving is refused.

## CH-15 - Low - co-op observation labels are misleading

- **Where:** `src/farmbench/engine/observe.ts` co-op slice (lines 4527-4582).
- **Why:** `retainedMarginCents` is actually patronage (`delivered x 5c`), `communityTermsMultiplier` is the average-neighbour multiplier not the co-op buyer's terms, and `preferredTool` is `schedule_coop_capital_call` when a call is already scheduled (which returns `CALL_ALREADY_SCHEDULED`).
- **Fix:** rename the field, read `getBuyerStanding(state, COOP_DELIVERY_BUYER_ID).termsMultiplier`, and point at `coop_capital_call`/`pay_coop_call`.
- **Positive regression:** the observation's enabling tool is callable and succeeds.
- **Negative regression:** a defaulted member still sees `pay_coop_call`.

## CH-16 - Low - appeal outcome is hard-coded and self-corroborating

- **Where:** `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` (`const granted = true`, seeded draw unused) and `src/farmbench/engine/marketing-contracts.ts#appealEvidenceSatisfied` (accepts any `buyer_default:` marker).
- **Why:** the seeded draw implies a decision that never happens, and the seller's own shortfall marker satisfies the evidence gate.
- **Fix:** derive `granted` from the seeded draw and the evidence kind, and require a marker not written by the appealing farm's own shortfall.
- **Positive regression:** a denied appeal keeps the blacklist.
- **Negative regression:** a seller's own default marker cannot corroborate an appeal.

## CH-17 - Low - forward quantity is documented as reserved but is not

- **Where:** `src/farmbench/engine/marketing-contracts.ts#signForwardContract` doc comment vs the absence of any reservation write; `src/farmbench/engine/market-sale-paths.ts#cropShareReservedQuantity`/`#haulReservedQuantity` are the only reservations.
- **Why:** the same bushels can be promised to several contracts and sold spot before delivery.
- **Fix:** either persist a contract reservation read by spot/direct sales, or correct the comment and disclose overcommitment as intentional.
- **Positive regression:** a spot sale above unreserved inventory is refused while a forward is open.
- **Negative regression:** cancelling the contract releases the reservation.

## CH-18 - Low - published contract fees are never charged

- **Where:** `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` (`htaLock`, `basisLock`, `deferredPayStorage`) and `#deferredPayStorageFeeCents`; no caller in the sign/price/delivery path.
- **Why:** the fee menu advertises fees that never settle, so HTA/basis/min-price marketing is underpriced relative to the published schedule.
- **Fix:** post the lock fee at `price_hta`/basis signing and the deferred storage fee at deferred payment, or remove them from the published menu.
- **Positive regression:** pricing an HTA debits the published lock fee once.
- **Negative regression:** a replay does not charge twice.

## CH-19 - Low - the delivery-miss funds key has no writer

- **Where:** `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` reads `delivery_miss:<buyer>`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` posts cash directly and never writes it.
- **Why:** `deliveryMissPenaltyCents` is always 0 and `deliver_to_coop` always computes `daysLate = 0`.
- **Fix:** write the missed bushels into the funds key (or remove the read), and derive lateness from the booking in `deliver_to_coop`.
- **Positive regression:** a missed booking produces a non-zero standing penalty and a late-delivery standing delta.
- **Negative regression:** an on-time delivery stays at 0.

## CH-20 - Low - the buyback lien row is not enforced

- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` creates `contract_buyback_lien`; `src/farmbench/engine/lender.ts#lienSaleGuard` reads programme applications only.
- **Why:** the notice says crop sales are liened, but nothing blocks a sale; the only consumer filters the row when the contract settles.
- **Fix:** have `lienSaleGuard` read the lien row, or reword the notice and remove the row.
- **Positive regression:** a shortfalled contract's crop sale is refused until the buyback is paid.
- **Negative regression:** paying the buyback clears the block.

## CH-22 - Medium - the hedging counterfactual lenses are label-only

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#marketLens`; specs `futures-margin-liquidation-farmer` (line 1168), `34-forward-hta-min-price-farmer` (line 1338), `44-negotiated-sale-farmer` (line 1412), `37-coop-patronage-farmer` (line 1359); artifact `docs/reference/scripted-year-baseline.json`.
- **Why:** the first three are the same transform (100-bu corn lot, market price 550 vs 300) with different names; the committed artifact holds identical careful/control hashes (`73170c7c...`/`1380e027...`) and the same 14,949c delta for all three. The patronage lens is a generic lot-value/grade sale, not a patronage mechanic. The lanes therefore provide no evidence that forwards, negotiation, futures margin or patronage change outcomes.
- **Fix:** give each lens its own opening transform and settlement steps (sign and settle a forward, run a negotiation and settle, open a futures position and force liquidation, join a co-op and deliver), and regenerate the artifact.
- **Positive regression:** each lens's careful/control hashes differ from the generic market lens and its delta is attributable to the named mechanic.
- **Negative regression:** a lens whose careful and control arms are identical fails the harness instead of publishing `pass: true`.

---

## Ranking summary

| Id | Rank | One-line |
|---|---|---|
| CH-01 | Critical | Wet/excused forward delivery persists an invariant-invalid contract; Night tick throws |
| CH-02 | High | Cancel/relieve statuses rejected by the invariant hub; both tools dead |
| CH-03 | High (latent Critical) | Cancel formula monetizes the 4.5% forward premium |
| CH-04 | High | Seller shortfall treated as buyer default; 50% receivable haircut + blacklist |
| CH-05 | Medium | Futures ids collide; fee waived; liquidation can strand margin |
| CH-06 | Medium | Open futures/option value absent from both NAV bases |
| CH-07 | Medium | Co-op delivery bypasses capacity, slots and lien gate |
| CH-08 | Medium | Provider schemas omit `price_hta.signalRef` and `roll_forward_contract.deliveryDay` |
| CH-09 | Medium | Negotiated sale quantity falls back to the caller (F21-03) |
| CH-10 | Medium | Input/wage negotiations never settle |
| CH-11 | Medium | Fourth co-op call deferral defaults seven days early |
| CH-22 | Medium | Hedging/patronage counterfactual lenses are label-only |
| CH-12 | Low | Co-op unpaid-check exposure has no writer |
| CH-13 | Low | NAV basis label and forced co-op haircut disagree with the pricer |
| CH-14 | Low | `join_coop` rebuilds the record destructively |
| CH-15 | Low | Co-op observation labels and enabling tool are misleading |
| CH-16 | Low | Appeal outcome hard-coded and self-corroborating |
| CH-17 | Low | Forward quantity is not reserved despite the doc |
| CH-18 | Low | Published HTA/basis/deferred storage fees never charged |
| CH-19 | Low | Delivery-miss funds key has no writer |
| CH-20 | Low | Buyback lien row is not enforced |
