# Stage 10 — Resale, auction and NAV value (`grain_truck_25t`)

Verdict: **Fully functional**. Direct sale and the three auction tools all derive price from engine valuation, net the 3% commission + 15,000¢ transport, honour lien release, post cash/asset/gain once and remove the machine from NAV.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `sell_machine` quotes engine `machineSaleQuoteCents`; no caller price | Confirmed | source-verified | `tools/registry/machinery.ts:511-632`; `engine/machinery.ts:1151-1153` | Effective |
| `auctionSettlement` nets 3% + 15,000¢; `auctionRealisedGrossCents` ±10% noise, 4%/yr to 0.4 floor | Confirmed | source-verified | `engine/machinery.ts:1107-1123,1195-1248,1300-1319` | Effective |
| `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` registered once, seed-derived | Confirmed | source-verified | `tools/registry/machinery-auction.ts:25-428` | Exposed |
| Reserve fail → `not_sold`; 7,500¢ relist; lien gate at list/settle/relist | Confirmed | source-verified | `machinery-auction.ts:199-222,318-426`; `engine/lender.ts#lienSaleGuard` | Executed |
| Cash, equipment asset, gain/loss and NAV post once; machine removed | Confirmed | source-verified | `machinery.ts:559-610`; `machinery-auction.ts:232-295`; `engine/scoring.ts:461-462` | Settled |
| Opening-fleet 2,200,000¢ basis reaches NAV (scaled to 792,000¢) | Confirmed | source-verified | `scenario.ts:42,356-364`; `engine/scoring.ts:461-462` | Settled |

## Full trace

**Public tool / action + exact schema.** `sell_machine` (`tools/registry/machinery.ts:511-632`, schema `machineId`/`machine_id`), `list_machine_auction` (`tools/registry/machinery-auction.ts:29-110`, `machineId`, `reservePriceCents`/`reserve_price_cents`), `settle_machine_auction` (`:115-317`, `listingId`/`listing_id`/`id`), `relist_machine_auction` (`:321-427`, `listingId` + optional reserve). Schemas at `tools/registry.ts:243-256`; `reservePriceCents` is a caller-supplied reserve, **not** a price.

**Registration / availability predicate.** `auctionToolEntries` spread into `machineryToolEntries` (`tools/registry/machinery.ts:634`); one entry per name, no placeholders; `availableToolsForState` adds no state precondition; all `phase:'M/A/E'`.

**Handler → engine mutation.** `sell_machine` checks lien (`lienSaleGuard`), bound machine, quotes `machineSaleQuoteCents` → `auctionSettlement`, computes book value via `machineBookValueCents`, posts cash/equipment/other-income/equipment_disposal_loss once and calls `sellMachine(..., cashAlreadyPosted:true)` (`machinery.ts:526-610`). Auction listing validates leased/bound/open/limit states and optional integer reserve (`machinery-auction.ts:35-108`); settlement draws `auctionRealisedGrossCents` with the seeded `machinery.auction` stream, gates with `auctionHammerWithReserve` (`:180-198`), marks `not_sold` on reserve failure (`:199-222`) or posts net cash/asset/gain/loss and removes the machine (`:230-295`); relist charges the engine 7,500¢ constant and reopens the listing (`:381-423`).

**Scheduler / Night caller.** No Night scheduler mutation of auction state; `machineryLeaseNight` settles lease payment items (`engine/finance/obligations-night.ts`), and `machineAuctions` seams are validated on every tick by `invariants-foundation.ts:539-571`.

**Persisted state + invariants.** Auction listing id `MA-<machineId>-<ticks>` and status machine (`open`/`relisted`/`not_sold`/`sold`/`withdrawn`) bounded at `invariants-foundation.ts:539-571`; unique machine IDs and resale bounds at `invariants.ts:795-903`; cash equals ledger cash at the hub.

**Observation / alert.** `get_machinery_status` exposes `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `estimatedAgeYears`, `conditionAtResaleCents` (`machinery.ts:291-299`); sale/settlement results return full settlement breakdowns.

**Ledger / NAV settlement.** `applyEffects` recomputes cash from the posted entries; `engine/scoring.ts:461-462` sums remaining machine resale into the machinery bucket; sale removes the asset so NAV cannot double count; lien-blocked sale adds a covenant marker but posts nothing.

**Exact source symbols.** `tools/registry/machinery.ts:511-632`; `tools/registry/machinery-auction.ts:25-428`; `engine/machinery.ts:1107-1123,1130-1248,1300-1319,1151-1176`; `engine/equipment-acquisition.ts:47-68`; `engine/lender.ts#lienSaleGuard`; `engine/scoring.ts:461-462`; `engine/state/invariants-foundation.ts:539-571`; `engine/finance/obligations-night.ts#machineryLeaseNight`.

**Evidence class.** `source-verified` except catalog pricing (`committed-artifact`). No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable+recoverable ✓ · Settled+durable ✓ · Repeatable ✓.
