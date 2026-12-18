# Findings and fixes - elevator buyer ranking

Severity is for an AI agent trying to run this sales lens for a 365-day season.
Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed
(`--seed 1`) dispatcher probe. No test suite was run.

## Severity table

| # | Sev | Finding | Primary symbol |
|---|-----|---------|----------------|
| F1 | P0 | NPC arena permanently books the whole receiving day, blocking elevator/spot bookings all year | `competitor-arena.ts#elevatorSlots` |
| F2 | P0 | `settle_elevator` self-rejects legitimate settlements on a 1-cent ticket rounding mismatch | `logistics.ts#settle_elevator` |
| F3 | P1 | `get_elevator_matrix` provider schema omits `bushels`/`quantityBu`/`dest`, so crop/quantity ranking is uncallable | `registry.ts#readToolArgKeys` |
| F4 | P1 | Matrix reports remaining capacity while reporting the same NPC bushels as booked | `logistics.ts#remainingReceivingBu` |
| F5 | P1 | Ranked buyer can be unbookable, and `sell_spot` has no destination override | `markets-tool-sell-spot.ts#sellSpotToolEntries` |
| F6 | P1 | Ranked net revenue is not the cash settlement pays | `elevator.ts#elevatorBuyerAlternatives` |
| F7 | P1 | `sell_spot` silently drops caller `basisCentsPerBu`/`premiumCentsPerBu`/`priceCentsPerBu` | `markets.ts#IGNORED_SALE_PRICE_ARGS` |
| F8 | P1 | Default opening bypasses delivery enforcement that the engine says is on | `markets-tool-sell-spot.ts#hasDeliveryInfrastructure` |
| F9 | P2 | Queue wait is residual-after-capacity, so normal queues price as zero wait; deferral is not priced | `elevator.ts#elevatorQueueThroughput` |
| F10 | P2 | Ranking and settlement use two different queue models | `logistics.ts#unifiedReceivingQueue` |
| F11 | P2 | One shared NPC queue is charged to every destination; `nextAvailableDay` names a day that will be full | `logistics.ts#schedule_delivery` |
| F12 | P2 | `farmBookedUnits` is written to slots but ignored by the queue read | `logistics.ts#withFarmSlotReservation` |
| F13 | P2 | Buyer standing has two formulas; regulator compliance is dropped at settlement and the ranker reads a raw seam at neutral 70 | `buyer-standing.ts#getBuyerStanding` |
| F14 | P3 | `buyerTermsOverrides` has no writer and the matrix labels a moisture discount as `grade_discount` | `logistics.ts#engineBuyerTermsOverrides` |
| F15 | P3 | `selectElevatorBuyer` is published with no live caller | `elevator.ts#selectElevatorBuyer` |
| F16 | P3 | `haul_load` reports queue idle cost but never posts it | `logistics.ts#haul_load` |
| F17 | P3 | Offer gross/net are not rounded to integer cents | `elevator.ts#elevatorBuyerAlternatives` |

## P0

### F1 - NPC saturation blocks the receiving network

**Symptom.** `schedule_delivery` refuses `elevator` and `spot_elevator` for any positive
load on every day; only `coop_contract` accepts, up to 1,000 bu/day.

**Evidence.** `src/farmbench/engine/competitor-arena.ts#elevatorSlots` sets each slot's
`bookedUnits` to `min(ELEVATOR_DAILY_CAPACITY_UNITS = 5000, sum(competitorBookedUnits))`;
catalog `contractor_capacity_pct` values 35/20/55/10 sum to 120%, so it is always 5,000.
`advanceCompetitorArenaState` rebuilds the same slots daily, so the value is constant for
all 365 days. `src/farmbench/tools/registry/logistics.ts#schedule_delivery` adds
`competitorQueueBuForDay` to each destination's own capacity from
`src/farmbench/catalog/data/grain-handling/receiving.json`.
Seed-1 probe, day 1:
`schedule_delivery {dest:'elevator', bushels:1000}` ->
`SLOT_FULL {booked:5000, farmBookedBu:0, npcBookedBu:5000, capacityBu:5000}`;
same for `spot_elevator`; `coop_contract` -> `OK` (`DELIVERY-1`).

**Fix.** Keep one shared NPC queue on the arena and subtract it once in one receiving
authority; do not count `contractor_capacity_pct` 1:1 as elevator units (e.g. cap total
NPC share well below 100%). Recompute `nextAvailableDay` against projected slots.

### F2 - Settlement self-rejects on a one-cent rounding mismatch

**Symptom.** `settle_elevator` returns `SETTLEMENT_RECONCILIATION_FAILED` with
`varianceCents: 1`, leaving cash and inventory unchanged, for legitimate lots at the
top-ranked buyer.

**Evidence.** `src/farmbench/tools/registry/logistics.ts#settle_elevator` builds
`settlementTicketInput` from `quantity` and `settlement.shrinkQuantityBu`
(lines 1990-2001), then compares `buildSettlementTicket(...).netCents` with the posted
cash delta (2007-2026). `src/farmbench/engine/elevator.ts#buildSettlementTicket`
computes `shrinkCents = round(shrinkBu x price)`, while cash is
`round((quantity - shrinkBu) x price)` from `src/farmbench/engine/markets.ts#sellSpotLot`.
The two round independently.
Seed-1 probe, 1,000 bu corn, `buyerId:'coop_contract'`: at 16% moisture
`{cashPosted:454669, expectedCents:454668, varianceCents:1}`; at 20%
`{cashPosted:397343, expectedCents:397342, varianceCents:1}`; 8/10 other moisture
levels settled.

**Fix.** Price the shrink line as
`round(quantity x price) - round(paidQuantity x price)`, or reconcile with an explicit
documented tolerance. Add `enablingTool` to the refusal data.

## P1

### F3 - Rank tool's main arguments are stripped from its schema

**Evidence.** `src/farmbench/tools/registry.ts#readToolArgKeys` narrows read-tool
properties to `READ_ARG_ALLOWLIST`/id-shaped keys. `get_elevator_matrix`
(`logistics.ts#getElevatorMatrix`) reads `cropId`/`crop` and `bushels`/`quantityBu` and
`dest`, but the live provider schema has none of `bushels`, `quantityBu`, `dest`.
Seed-1 probe: `{cropId:'corn'}` -> `VALIDATION_ERROR {"bushels":0}`;
`{cropId:'corn', bushels:1000}` -> additional-properties `VALIDATION_ERROR`.
`tests/unit/tool-schema-parity.test.ts` expects `['bushels','quantityBu','dest']`
(code evidence only; not run).
**Fix.** Hand-write the matrix schema or add the three keys to a per-tool allowlist.

### F4 - Capacity read contradicts the booking gate in one payload

**Evidence.** `logistics.ts#remainingReceivingBu` = `receivingCapacityBu -
bookedDeliveryBu` (farm only); it never subtracts `competitorQueueBuForDay`. Seed-1
matrix payload for a lot: `npcBookedBu: 5000` together with `remainingCapacityBu: 5000`
and `receivingDestinations` listing `elevator 5000/5000`. `schedule_delivery` refuses
the same destination the same day.
**Fix.** Subtract the NPC queue (once) in `remainingReceivingBu` and
`receivingDestinationCapacities`.

### F5 - Ranked buyer can be unbookable; no destination override

**Evidence.** Seed-1 probe: `sell_spot {crop:'corn', lotId, quantity:500,
scheduleHaul:true, enforceDelivery:true}` ranked `direct_csa` first, then
`SLOT_FULL {destination:'direct_csa', capacityBu:2000, npcBookedBu:5000}`.
`markets-tool-sell-spot.ts` has no destination input: `dest`/`destination` are in
`CALLER_SPOT_OVERRIDE_ARGS` and only echoed in `ignoredArgs`.
**Fix.** Validate and honour an explicit `dest` against the ranking; filter unbookable
destinations before ranking.

### F6 - Ranked net is not settled cash

**Evidence.** `elevator.ts#elevatorBuyerAlternatives` subtracts drying (catalog midpoint
rate), transport and queue idle but not scale shrink, handling, grade or terms; the
settlement path applies all of those (see F2 and `market-sale-paths.ts#settledLotPriceCents`).
Seed-1 probe, 1,000 bu corn 18%: ranked `spot_elevator` 435,340 vs settled 417,370;
ranked `coop_contract` 449,446 vs ~426,006 realizable. The 17,970 gap is
18,630 shrink + 6,000 drying-rate difference - 6,660 freight.
**Fix.** One shared offer-pricing function, or rename the field to an explicit estimate
and publish the missing deductions.

### F7 - Silent caller-argument drop at `sell_spot`

**Evidence.** `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` omits
`priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu`. Seed-1 probe: each passed
alone to `sell_spot` returned `OK` with `ignoredArgs: undefined` and identical
`price 460`/`net 226380`. `settle_elevator` echoes the same keys (probe: identical
settlement 452,895, `ignoredArgs` lists all three). This breaches the ignored-argument
policy (`runner/tool-validation.ts#unsupportedToolArgs`).
**Fix.** Add the aliases to `IGNORED_SALE_PRICE_ARGS` or reject them like
`CALLER_PRICING_IGNORED`.

### F8 - Delivery enforcement bypass at the default opening

**Evidence.** `markets-tool-sell-spot.ts#hasDeliveryInfrastructure` returns false for the
standard opening (no `state.elevator` seam, `configId: 'standard'` does not contain
"delivery"), so `enforceDelivery` resolves false, while
`market-system.ts#deliveryEnforcementEnabled` returns true for `configId === 'standard'`.
Seed-1 probe: `sell_spot {scheduleHaul:true}` sold 500 bu directly
(`deliveryEnforcementEnabled: false`, net 229,425) with no booking or work order.
**Fix.** Delegate `hasDeliveryInfrastructure` to `deliveryEnforcementEnabled`.

## P2

### F9 - Residual queue wait makes occupancy inert and deferral unpriced

`elevatorQueueThroughput` returns `queueWaitHours` for `remainingQueueBu` after a full
day's capacity (`elevator.ts` lines 591-608). With a 4,000-bu queue at 500 bu/h the wait
is 0, while `elevatorQueueWaitHours(4000, 500)` is 8. Occupancy (max 5,000) therefore
never moves wait or idle cost, and `deferredBu` (54 bu on the probed co-op offer) is not
deducted from `netRevenueCents`. **Fix:** price the arriving truck's wait and the
deferred share.

### F10 - Two queue models

Ranking uses `occupancyShare = competitorBu / (1 + distance/18)` (4,054 for the 4.2 km
co-op); settlement uses `npcBooked - consumed` (4,000 for a 1,000-bu settlement)
(`logistics.ts#unifiedReceivingQueue` vs `rankHaulDestinations`). **Fix:** one shared
queue authority.

### F11 - One NPC queue charged to every destination; mirage next day

Each destination independently adds the same 5,000 NPC bushels. `nextAvailableDay` on
seed 1 day 1 is 8 because no slot exists for day 8 during the search; the daily
regeneration fills it. **Fix:** count the NPC queue once and project slots forward.

### F12 - `farmBookedUnits` written but ignored

`withFarmSlotReservation` writes it, but `competitorQueueBuForDay` sums only
`bookedUnits`. The slot board and the booking gate read different queues. **Fix:** one
reader for both fields (or stop writing a display-only field).

### F13 - Two buyer-standing formulas

`buyer-standing.ts#getBuyerStanding` blends reputation and delivery standing and folds
`regulatorComplianceFactor` into `priceMultiplier`/`termsMultiplier`, but
`market-sale-paths.ts#settledLotPriceCents` re-derives `reputationPriceMultiplier(score)`
and `settle_elevator` then applies `reputationTermsMultiplier(score)` - the compliance
factor is dropped. `logistics.ts#deriveBuyerTerms` reads raw
`marketSalePaths.counterpartyStanding[channel.id]` at neutral 70 instead. **Fix:** pass
`standing.priceMultiplier`/`termsMultiplier` into settlement and have the ranker call
`getBuyerStanding`.

## P3

### F14 - Dead override seam and mislabelled ticket line

`logistics.ts#engineBuyerTermsOverrides` reads `marketSalePaths.buyerTermsOverrides`,
which no module writes (grep: one read site). `getElevatorMatrix` passes
`chosen.discountCents` (a moisture discount the offer docs say settlement never
charges) as `gradeDiscountCents` (`elevator.ts` lines 539-546). **Fix:** delete or wire
the seam; label the line `moisture_discount` or drop it.

### F15 - `selectElevatorBuyer` has no caller

Exported through `public/engine.ts` and `public/engine-markets.ts` and pinned in
`api-manifest.json`, but no engine/tool call site. **Fix:** wire it into the haul path or
delete it and register it as advisory-no-caller.

### F16 - `haul_load` queue idle is notice-only

`queueIdleCents` is computed and returned but no ledger entry is posted in `haul_load`
(only `settle_elevator`/`sell_spot` post queue idle). **Fix:** post it once or stop
presenting it as a cost.

### F17 - Fractional cents from the offer math

`grossRevenueCents = quantityBu x priceCentsPerBu` and `netRevenueCents` are not
rounded/validated as safe integers in `elevatorBuyerAlternatives`, unlike every
settlement helper. A fractional quantity yields fractional cents. **Fix:** round and
assert safe integers per line.

## Verified working (not findings)

- Caller price/basis is rejected at `settle_elevator` (probe: identical settlement,
  `ignoredArgs`), and the legacy no-lot calculator is `PREVIEW_ONLY` with no mutation.
- Settlement replay guard: `elevatorSettlementTicketId` is state-derived and an echoed
  ticket id hits the same `ALREADY_SETTLED` guard (`settle_elevator`).
- A successful settlement reconciles exactly: cash delta = ticket net (417,370).
- `recordBuyerSale` persists reputation; settlement receipts persist.
- Competitor advancement is deterministic and a no-op on a repeated clock.
- `elevatorSettlementCents` is a documented advisory calculator with no internal
  caller (`validity/authority-map.ts` classifies it `advisory-no-caller`).

## Probe appendix

All probes ran `bun` from the repo root with fixed seed `1`, using
`createRun({seed:'1'})`, `createSession(run)` and `invokeTool(session, tool, args)` from
`src/farmbench/engine/facade.ts` and `src/farmbench/runner/dispatcher.ts`. Scripts lived
under `/tmp/opencode`; none touched the repository.

Key settlement sweep (synthetic elevator corn lot, 1,000 bu, `buyerId:'coop_contract'`):

```ts
const run = await createRun({ seed: '1' });
for (const moisturePct of [15.5, 16, 16.5, 17, 17.5, 18, 18.5, 19, 19.5, 20]) {
  const lot = { id: `L-M${moisturePct}`, productId: 'corn', quantity: 1000,
    unit: 'bu', valueCents: 500_000, storageStructureId: 'elevator',
    moisturePct, grade: 'US No. 1', testWeight: 56, buyerId: 'coop_contract' };
  const session = createSession({ ...run,
    state: { ...run.state, inventory: [...run.state.inventory, lot] } });
  const env = await invokeTool(session, 'settle_elevator', { lotId: lot.id });
  console.log(moisturePct, env.ok, env.code);
}
// 15.5 OK, 16 SETTLEMENT_RECONCILIATION_FAILED, 16.5 OK, 17 OK, 17.5 OK,
// 18 OK, 18.5 OK, 19 OK, 19.5 OK, 20 SETTLEMENT_RECONCILIATION_FAILED
```

Other probes (booking, matrix schema, sell_spot args) are quoted inline in their
sections above with their exact observed outputs.
