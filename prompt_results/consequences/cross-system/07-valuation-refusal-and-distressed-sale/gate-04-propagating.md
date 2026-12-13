# Gate 4 — Propagating

A refusal or degradation reaches sibling lots, the herd, other buyers, processor capacity, elevator tickets, collateral headroom and NAV through actual callers. Evidence class: **source-verified**; no runtime.

## Real coupling paths

### S-BASE/S-WET → sibling lots in the same bin

- `src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight` refreshes `coStoredMateRiskIndexes` on every stored lot each Night; `src/farmbench/engine/market-system.ts#createMarketSystem` invokes it after grade aging.
- `effectiveGradeForLot` and `coStoredMycotoxinRisk` read the mates' indexes when the lot is priced at any outlet, so one wet lot lowers its mates' settlement grade without mutating them.
- Moving the wet lot out (`manage_storage` transfer) clears the stale stamps on both bins (`storage-logistics.ts#transferGrainLot`, `clearCoStorageStamps`). Persisted state: `coStoredMateRiskIndexes` on each mate lot; observation: bin-mixing warnings on saleable lots.

### S-SICK/S-WITHDRAW → herd and processor queue

- `livestockSaleGate` is per herd, but `processorDailyCapacity` derives the day's slots from **total herd head** (`state.livestock.map(h => h.head)`), and `withProcessorSlotBooking` books into a per-processor, per-day ledger. A large herd's delivery therefore reduces the remaining head for every other herd on the same day.
- `removeHeadAndValue` (`livestock-value.ts:142`) re-apportions cohorts/poultry batches and asserts `valueRemoved + remaining == startingValue`, so the herd's remaining value is reduced by exactly the removed share. `livestockNavValueCents` (`zone-observability.ts`) reads the surviving head/health/condition into the herd NAV bucket once.

### S-MISS → every later sale to that buyer

- The funds key `delivery_miss:<buyer>` is read by `getBuyerStanding` and priced into spot and elevator sales (8 c/bu), so one missed window follows every subsequent sale to that counterparty. It is cleared only by a later successful delivery (`settle_elevator` 2024-2026, co-op delivery 658-662).

### S-SUSP → all outlets for that buyer

- `buyerStandingBlock` is called at spot (elevator and destination), elevator, direct channels, processor, negotiation, forward-contract delivery, co-op delivery, and livestock outlets. One blacklist entry therefore blocks every pathway that prices that buyer.
- Repeated refusals do **not** move standing by themselves; only `recordBuyerSale` (+1/+2 on settled revenue), `recordDefaultReputation` (−25/−30) and delivery-window deltas move it.

### S-LIEN → borrowing headroom

- A pledge writes `collateral_pledge:<id>` and a `collateral_value:<id>` fund; `borrowingBaseCents`/`eligibleCollateralCents` (`lender.ts`) read them, and `pledgedCollateralValueCents` skips ids with a release marker (`credit.ts`). Selling the pledged asset is refused, so the lender's claim is not weakened by a disposal.

### S-DISTRESS → NAV

- `forcedLiquidationBreakdown` applies `FORCED_LIQUIDATION_HAIRCUTS` (inventory 0.85, machinery 0.75, structures 0.5, land 0.9, livestock 0.85, automation 0.6, sensors 0.5, water rights 0.7, environmental quality 0, ...). The same state can be worth 100% on the holding basis and much less on the forced basis, which is exactly the distressed-value spread.

## Verdict

Gate 4 passes for the sampled chains: each propagation is a real caller chain over persisted state, not a prose claim. The weakest link is cross-lot grade contamination: it is read-side only (mates are re-priced, not mutated), which is the documented design.
