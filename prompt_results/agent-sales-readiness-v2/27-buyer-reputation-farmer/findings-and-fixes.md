# Findings and fixes - buyer reputation

**Verdict: READY-WITH-GAPS.** Standing is real persisted state that prices sales, terms and NAV,
and a blacklisted buyer is structurally refused. But the default/blacklist loop is misattributed
(the farm's own shortfall is settled as a buyer default), one blacklist cause is unrecoverable,
and the default write bypasses the canonical standing key.

Evidence labels: **source-verified** = read in this checkout with the caller chain;
**runtime-probed** = executed here on `seed 1` through the in-process dispatcher (probe setup in
[08-settlement-and-evidence.md](08-settlement-and-evidence.md)).

---

## F1 [High] A seller shortfall is recorded as a buyer default and haircuts the farm's own receivable

- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` writes
  `buyerDefaultKey(contract.id)` in the shortfall branch (lines 1369-1375); the deferred-payment
  branch reads the same marker (lines 876-883) and then applies the 50% haircut, blacklists the
  buyer, cuts standing and files a `BUYER_DEFAULT` notice (lines 936-1037).
- **Why:** the marker is shared between the seller's delivery failure and the buyer's payment
  failure, but nothing models buyer non-payment. `lat.md/marketing-channels.md` explicitly claims a
  seller shortfall "do[es] not blacklist the buyer or set a buyer-default marker" - the code does
  both.
- **Fix:** write a distinct `seller_shortfall:<contractId>` key (or nothing) instead of
  `buyerDefaultKey`; model buyer non-payment separately if wanted; correct the doc.
- **Evidence:** **runtime-probed** - 100 bu delivered on a 1,000 bu deferred-pay contract: 23,000c
  of 46,000c written off, `blacklistedBuyers: ['spot_elevator']`, false `BUYER_DEFAULT` notice.

## F2 [High] A score-band blacklist is unrecoverable

- **Where:** `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (222-235) returns a band
  cause with enabling tool `get_market_standing`; `src/farmbench/tools/registry/market-channels.ts`
  `appeal_contract_default` refuses unless the buyer is on the persisted list (286-295).
- **Why:** a blacklisted buyer's sales are blocked, and a sale is the only positive reputation
  writer for that buyer (`recordSaleReputation`); the band can never rise back above 15.
- **Fix:** allow the appeal for `blacklistCause: 'band'` (it already calls
  `restoreDefaultReputation`, +30), and/or add a non-sale recovery path.
- **Evidence:** **runtime-probed** - elevator score 0: `sell_spot` -> `BUYER_SUSPENDED`;
  `appeal_contract_default` -> `VALIDATION_ERROR "buyer is not blacklisted"`.

## F3 [Medium] Default-path reputation writes bypass the canonical standing key

- **Where:** `marketing-contracts.ts` lines 1037 and 1407 call
  `recordDefaultReputation(next, contract.buyer, ...)` (and lines 979-986 write
  `blacklistedBuyers`/`counterpartyStanding` with the raw id), while reads go through
  `src/farmbench/engine/buyer-standing.ts#standingKeyForBuyer` (62-79) and
  `src/farmbench/engine/buyer-standing.ts#recordBuyerSale` (243-253).
- **Why:** one real buyer accumulates two records (`spot_elevator` and `elevator`); the recorded hit
  never reaches the live standing or price read.
- **Fix:** resolve the key once with `standingKeyForBuyer(state, contract.buyer)` in every
  reputation/standing write in `settleDueForwardContracts` and `applyDeliveryWindowMisses`.
- **Evidence:** **runtime-probed** - after two defaults `spot_elevator` was 0 with 2 defaults while
  `elevator` stayed 50 with 0 defaults.

## F4 [Medium] `counterpartySalePriceCents` has no live caller

- **Where:** `src/farmbench/engine/market-system.ts` lines 1443-1464.
- **Why:** the only caller is `tests/unit/engine/p2-observation-market-paths.test.ts` (52-71); it
  is not exported through any public barrel. The same standing math is re-implemented in
  `markets-tool-sell-spot.ts` (457-463) and `markets.ts#spotQuoteForLot` (866-894).
- **Fix:** call it from the sale paths (it already uses `getBuyerStanding`) or delete it and point
  the docs at the live authority.
- **Evidence:** **source-verified** (grep over `src/`, `scripts/`, `tests/`).

## F5 [Medium] `delivery_miss:<buyer>` is read and cleared but never written

- **Where:** readers `src/farmbench/engine/buyer-standing.ts` (130-132, 180-186),
  `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome` (170-174),
  `src/farmbench/engine/market-system.ts#deliveryMissPenaltyCents` (1008-1016); clearers
  `src/farmbench/tools/registry/logistics.ts` 2043-2045 and
  `src/farmbench/tools/registry/community.ts` 664-668. The Night writer
  `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (1023-1117) posts the cash penalty
  and moves `counterpartyStanding` but never records the key.
- **Why:** `BuyerStanding.deliveryMissPenaltyCents` is always 0 and the direct-channel "recorded
  miss" branch never fires; the clearing code is a no-op.
- **Fix:** in `applyDeliveryWindowMisses`, add the missed quantity to
  `programsState.funds[deliveryMissKey(buyer)]` (or remove the readers and the clearers).
- **Evidence:** **source-verified** (only decrements/clears exist).

## F6 [Medium] Destination ranking advertises blacklisted buyers

- **Where:** `src/farmbench/tools/registry/logistics.ts#rankHaulDestinations` (432-526) and
  `get_elevator_matrix` (789-930) never call `buyerStandingBlock`, while `sell_spot`
  (`markets-tool-sell-spot.ts` 321-337) and `settle_elevator` (1559-1572) refuse the same ids.
- **Why:** the agent is told to haul to a destination that will reject the sale.
- **Fix:** filter `buyerStandingBlock(...) === null` in `rankHaulDestinations` (or mark rows
  `blocked` and keep them only in an explicit "all" mode).
- **Evidence:** **runtime-probed** - elevator score 0, `get_elevator_matrix` ranked
  `['coop_contract', 'spot_elevator']`; `spot_elevator` is `BUYER_SUSPENDED`.

## F7 [Medium] `get_market_standing` cannot answer the question it is the enabling tool for

- **Where:** `src/farmbench/tools/registry/market-channels.ts` (442-461) and its generated schema
  (`src/farmbench/tools/input-schema-fallbacks.json`, no `buyer` key).
- **Why:** for a band blacklist, `buyerStandingBlock` points the agent at `get_market_standing`,
  but the tool returns neither score nor band and cannot be scoped to a buyer, so the agent cannot
  see why it is blocked.
- **Fix:** return `score`, `band`, `priceMultiplier`, `termsMultiplier` and `blacklistCause` per
  counterparty and accept an optional `buyer`.
- **Evidence:** **source-verified** + probe P2 (the block named it, the tool showed
  `blacklistedBuyers: []`).

## F8 [Low] The appeal's seeded review draw is decorative

- **Where:** `src/farmbench/tools/registry/market-channels.ts` lines 319-333: `draw` is computed
  and echoed as `reviewDraw`, then `const granted = true`.
- **Why:** `lat.md` says a seeded draw never decides the appeal, so this is by design - but then
  the draw is misleading output.
- **Fix:** remove the draw, or derive `granted` from evidence strength and the draw.
- **Evidence:** **runtime-probed** - a listed buyer's appeal returned `OK` with `granted: true`
  and `reviewDraw: 0.7071`; the draw is echoed but decides nothing.

## F9 [Low] Five reputation aliases have no callers

- **Where:** `src/farmbench/engine/reputation.ts` lines 538-546 (`updateReputation`,
  `getReputation`, `reputationScore`, `defaultReputation`, `priceMultiplierForReputation`).
- **Why:** dead export surface; a reader can mistake them for the live names.
- **Fix:** delete them (or re-export only if a public consumer needs them).
- **Evidence:** **source-verified** (grep over `src/farmbench`).

## F10 [Low] The elevator applies both reputation multipliers while spot applies one

- **Where:** `src/farmbench/tools/registry/logistics.ts` passes `counterpartyScore` into
  `settledLotPriceCents` (1788, price multiplier) and then calls
  `applyReputationTermsToSettlement` (1811-1814, terms multiplier); `sell_spot` applies only the
  price multiplier (`markets-tool-sell-spot.ts` 457-463).
- **Why:** one outlet prices reputation at up to 1.155x (1.05 x 1.1) and the other at 1.05x; the
  once-per-ticket guard in `elevator.ts` (966-976) cannot see the earlier application.
- **Fix:** decide one policy - either drop the terms application on settlement price, or apply both
  consistently in every outlet and document the intensity.
- **Evidence:** **source-verified**.

## F11 [Low] A "locked" forward price is re-multiplied by standing at delivery

- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` lines
  1153-1160.
- **Why:** a signed forward should lock the price; here it floats +/-5% with standing until
  delivery, so the agent's hedge is not fixed.
- **Fix:** apply standing only to the shortfall penalty (terms), or price standing into the offer at
  signing and keep the delivery price locked.
- **Evidence:** **source-verified**.

## F12 [Low] Doc overstatement: processor standing "prices payouts"

- **Where:** `lat.md/community-welfare.md` line 45 vs
  `src/farmbench/tools/registry/markets.ts` lines 1437-1440.
- **Why:** processor standing changes the pickup/settlement lag through `termsMultiplier`, not the
  payout price.
- **Fix:** correct the doc sentence, or apply processor standing to the payout as claimed.
- **Evidence:** **source-verified**.

## F13 [Medium] The default observation prunes buyer standing before the agent can use it

- **Where:** `src/farmbench/engine/observe-views-slices.ts` (`SALES_SLICE_LIMIT` 4,
  `SALES_SLICE_CHAR_BUDGET` 900, `SALES_SLICE_PRUNE_ORDER` with `buyerTerms` first and
  `buyerStanding` sixth) and `observe-views.ts#buildSalesObservationSlices` (counterparties capped at
  4, sorted, lines 1747-1766).
- **Why:** the default observation on a fresh opening has no `sales` at all; even when it survives,
  the elevator is never among the first four counterparties and the blacklist flags can be pruned.
- **Fix:** reserve a buyerStanding slot, trim per-row fields instead of deleting whole slices, and
  prefer the primary sale counterparties (elevator, processor) in the 4-row cap.
- **Evidence:** **runtime-probed** - `buildObservation` on seed 1: `salesSliceKeys: null`,
  `reputationRows: 23`; the unbudgeted projection is 6,674 chars vs the 900 budget and
  `buyerStanding` alone is 1,279 chars, so it can never survive pruning.

---

## Verified working

- **source-verified + runtime-probed** `COUNTERPARTY` scores are persisted, seeded 0..100 state,
  banded, invariant-checked and observable (`Observation.reputation`, `get_reputation`).
- **runtime-probed** `reputationPriceMultiplier` reaches settled spot cash (446/460/474/483 c/bu at
  scores 20/50/80/100) and the elevator, forward and co-op paths.
- **source-verified** `reputationTermsMultiplier` reaches forward shortfall penalties, elevator
  settlement, processor pickup lag, vet advice confidence and loan spread.
- **source-verified** Landlord reputation prices a NAV bucket in
  `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (657-660).
- **runtime-probed** A listed blacklist is enforced at sale/delivery, and `appeal_contract_default`
  with corroborated evidence clears the list, restores 30 reputation points and 10 standing
  points, and removes the buyer-default markers (probe: `OK`, `granted: true`,
  `blacklistedBuyers: []`).
- **source-verified** Caller-supplied sale prices are rejected or echoed as ignored
  (`IGNORED_SALE_PRICE_ARGS`, `REJECTED_PRICE_ARG_KEYS`, `fallbackArgKeysFor`), and settlement uses
  the engine quote.
