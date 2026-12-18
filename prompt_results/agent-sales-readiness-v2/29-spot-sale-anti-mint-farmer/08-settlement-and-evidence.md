# Stage 8 — Settlement and evidence: does the value actually land over a year?

## Stage map

The persona plays 365 days and must see spot-sale value land in cash, receivables, NAV or buyer
standing. The stage asks whether the mechanic is real over a season or cosmetic, and what evidence
exists for that claim.

Relevant `lat.md` design docs:

- `lat.md/scoring.md` → NAV and outcomes.
- `lat.md/finance-night.md` → Lending and covenants.
- `lat.md/provenance-integrity.md` → Manifest and result sealing.
- `lat.md/runner-scripts.md` → Scripted farm driver; `lat.md/validity-evidence.md` → Baselines.

## The settlement chain (static trace)

1. **Cash and inventory.** `sellSpotLot` computes `cashCents = finance.cashCents + revenueCents`
   (`src/farmbench/engine/markets.ts`:1048–1052), consumes the lot (:1053), posts the balanced entry
   (:1088–1093) and returns `finance.cashCents = cashCents` (:1094–1102). This is synchronous inside
   the evening call, not a Night promise.
2. **Buyer standing.** `sell_spot` calls `recordBuyerSale` (`markets-tool-sell-spot.ts`:786–790) →
   `buyer-standing.ts#recordBuyerSale` (:243–253) → `reputation.ts#recordSaleReputation`
   (:252–259), which moves the counterparty score +1 (or +2 at ≥ 50,000 cents revenue). Standing is
   persisted in `FarmState` and re-validated by the invariant hub.
3. **Delivery misses.** The real miss path is the Night market pass
   `market-system.ts#applyDeliveryWindowMisses` (:1023–1104), called from
   `createMarketSystem` (:552): it lowers buyer standing, posts an 8 c/bu cash penalty and emits a
   `DELIVERY_WINDOW_MISSED` notice. (The `sell_spot` copy of that logic is dead; see F8.)
4. **NAV.** `computeNav` prices the post-sale cash and the remaining physical lots
   (`scoring.ts#collectRawSums`, :771–779), so a settled sale moves NAV in the same tick.
5. **Receivables.** Not used by `sell_spot` (cash only); deferred forward deliveries post
   `receivables` and are collected later.
6. **Horizon.** `sell_spot` has no year-end condition: it is available in every evening of the 365-day
   horizon (`phase: 'E'`), and the market close that feeds its quote also runs every evening.

## What the committed 365-day evidence says

The only committed long-horizon artifact is `docs/reference/scripted-year-baseline.json`, produced by
`bun run reference:year` and checked by `scripts/check-reference-year.ts` (see
`lat.md/runner-scripts.md` and `lat.md/validity-evidence.md`). Read read-only for this audit:

| Seed | Outcome | Opening NAV | Terminal NAV | Profit | Harvested crop lots |
| --- | --- | --- | --- | --- | --- |
| 1 | completed | 35,110,638c | 12,064,668c | −23,045,970c | 0 |
| 2 | completed | 35,110,638c | 7,602,436c | −27,508,202c | 0 |
| 3 | completed | 35,110,638c | 18,512,657c | −16,597,981c | 0 |

The artifact records `days: 365`, driver `scripted_farm_year`, ruleset `standard`, and **zero harvested
crop lots on all three seeds**. It therefore does not evidence a harvest → spot-sale → cash cycle over
a full year, even though the scripted driver is documented to dry and deliver a wet harvest lot before
selling it. It is 365 days of survival, not 365 days of spot settlement.

No fresh `--seed 1` 365-day dispatcher probe was run in this audit (operator compute constraint), so
there is no runtime artifact from this run either. The claim that the mechanic is real rests on the
synchronous code trace above, not on a year-long observation.

## What works

- Spot settlement is **not cosmetic**: cash and inventory mutate synchronously, the ledger is
  balanced, buyer standing is persisted, and a delivery miss has a Night cash and standing consequence.
- The loop is reachable every day of a season (evening phase, no year gate), so a 365-day persona has
  365 sale windows.

## What is broken or missing

### F8 [Low] The `sell_spot` delivery-miss branch is unreachable

In `sell_spot`, `dueDay`/`dueYearIndex` are stamped from `state.clock` (:857–858) and immediately
compared with the same clock through `deliveryWindowMissed` (:865–880), which is a strict
`delivered > due` test (`elevator.ts#deliveryWindowMissed`:143–153). It is always false. The
standing-delta block (:881–902) is dead code that duplicates the Night authority; an agent reading it
would believe a spot sale records a miss when it cannot.

### F13 [Medium, evidence] Long-horizon evidence gap

There is no committed or freshly generated fixed-seed run showing a spot sale settling over a full
season. The reference year has zero harvested crop lots. A release claim "the spot loop works over
365 days" is currently supported only by code tracing.

### F3 [Medium] Buyer standing can be booked to a storage structure

`deliveryDest = rankedDestinations[0]?.buyerId || preflightLot?.storageStructureId ||
COUNTERPARTY.elevator` (`sell_spot`:321–324). When `enforceDelivery` is false (the canonical opening
farm has no elevator infrastructure and `hasDeliveryInfrastructure` is false, :86–100, :288–293),
`rankedDestinations` is empty, so a bin-stored lot resolves the "buyer" to its bin id. Standing is
then read and written for that bin (:325–337, :786–790), so real elevator standing never rises on the
sale, and the bin appears as a counterparty in later observations
(`observe-views.ts#buildSalesObservationSlices`:1747–1788).

Fix: `deliveryDest` must be a buyer identity. Use
`rankedDestinations[0]?.buyerId ?? COUNTERPARTY.elevator` and only treat `storageStructureId` as a
destination when it is a known buyer (e.g. `'elevator'`).

## Fixes

- Fix F3 (destination identity) and delete the dead miss branch (F8).
- Add one fixed-seed 365-day reference attempt that plants, harvests, dries, hauls and spot-sells at
  least one lot, and record `soldLots`, `cropRevenueCents`, `frictionCents` and `cashDelta` beside
  `profitCents`, so the long-horizon claim has an artifact.
- Add an assertion to the reference checker that at least one crop spot sale settled and that
  `cashDelta = revenue − friction − queue` for it.

## Stage verdict

**Partial.** Settlement is real and observable in code; the 365-day evidence for the spot loop is
absent, and the buyer-standing destination is wrong on bin-stored lots.
