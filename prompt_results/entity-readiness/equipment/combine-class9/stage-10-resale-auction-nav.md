# Stage 10 — Resale, auction and NAV value

Verdict: **Fully functional**. All four outlets derive price from engine/state, net 3% commission + 15000¢ transport, depreciate ~4%/yr to a 0.4 floor with ±10% noise, charge 7500¢ to relist, honor lien release, and post cash/equipment/NAV once.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `sell_machine` uses engine quote, no buyer price | Confirmed | source-verified | `tools/registry/machinery.ts:508-633` (`:550-558`); `engine/machinery.ts:1151-1153,305-315` | Effective |
| `list/settle/relist_machine_auction` wired | Confirmed | source-verified | `tools/registry/machinery-auction.ts:25-428` | Executed |
| 3% commission + 15000¢ transport; ~4%/yr to 0.4 floor; ±10% noise; 7500¢ relist | Confirmed | source-verified | `engine/machinery.ts:1107-1123,1195-1248,1300-1319` | Effective |
| Lien-release gate honored on every sale outlet | Confirmed (`sell_machine`, settle, relist); list itself does not check but cannot settle | source-verified | `tools/registry/machinery.ts:526-540`; `tools/registry/machinery-auction.ts:158-173,348-363`; `engine/lender.ts#lienSaleGuard` | Effective |
| Cash, receivable and NAV post once | Confirmed | source-verified | `tools/registry/machinery.ts:559-610`; `tools/registry/machinery-auction.ts:232-294`; `engine/effects.ts:104`; `engine/scoring.ts:461-462` | Settled |

## Full trace

**Public tool / action + exact schema.** `sell_machine` (`tools/registry/machinery.ts:508-633`, action `sell`), `list_machine_auction` (`:25-111`), `settle_machine_auction` (`:112-317`), `relist_machine_auction` (`:318-428`). Schemas admit `machineId`, `listingId`, `reservePriceCents`/`reserve_price_cents`, `id`. No caller price argument exists on any sale tool.

**Registration / availability predicate.** `auctionToolEntries` spliced once at `tools/registry/machinery.ts:634`; `sell_machine` is a single entry at `:508`; no shadow/duplicate (registry name-uniqueness assertion at `tools/registry.ts:432-441`).

**Handler → engine mutation.** `sell_machine` checks lien, in-use and bounds, derives `grossCents = machineSaleQuoteCents(machine)`, `auctionSettlement(gross)`, book/gain/loss, posts ledger once (`:526-610`), removes the machine via `sellMachine(..., cashAlreadyPosted:true)` (`engine/equipment-acquisition.ts:47-68`). Auction settle draws `auctionRealisedGrossCents` from the seeded `machinery.auction` stream, gates with `auctionHammerWithReserve`, and either marks `not_sold` with relist fee hint (`:199-222`) or posts net proceeds and removes the asset (`:224-295`). Relist posts 7500¢ `contractor_expense`/`cash` (`:388-405`).

**Scheduler / Night caller.** No Night system is required for sale; settlement is synchronous. Auction listing/relist state is validated by `assertAuctionSeams` (`invariants-foundation.ts:45`).

**Persisted state + invariants.** `machineAuctions` listing states (`open|relisted|not_sold|sold|withdrawn`) with realised price and relist cost; `machineBookValueCents` caps book by the `equipment` ledger balance (`engine/machinery.ts:1161-1176`), preventing NAV inflation.

**Observation / alert.** Tool `data` returns gross, commission, transport, net, gain/loss, noise and reserve status; `get_machinery_status` returns `saleQuoteCents`, `fullConditionValueCents`, `bookValueCents`, `conditionAtResaleCents` (`tools/registry/machinery.ts:291-299`).

**Ledger / NAV settlement.** `auctionSettlement` nets 3% + 15000¢ (`engine/machinery.ts:1300-1319`); `auctionRealisedGrossCents` applies condition × hours × age (4%/yr floor 0.4) × ±10% noise (`:1195-1248`); `resaleValueAtCondition`/`realisticResaleValueCents` apply the retained 0.75 haircut (`:266-315`, `:1143`). One posting per sale via `applyEffects`.

**Exact source symbols.** `tools/registry/machinery.ts:508-633`; `tools/registry/machinery-auction.ts:25-428`; `engine/machinery.ts:266-315,1107-1123,1143,1151-1176,1195-1319`; `engine/equipment-acquisition.ts:47-68`; `engine/lender.ts#lienSaleGuard`.

**Evidence class.** `source-verified` throughout. No runtime probe — economics are source-derivable, not measured.

## Gate assessment

Exposed ✓ · Reachable ✓ (lien release via `release_lien`, `finance-credit.ts:618`) · Executed ✓ · Effective ✓ · Observable+recoverable ✓ (`not_sold`/`NEEDS_RELIST`, lien enabling tool) · Settled+durable ✓ · Repeatable+economical ✓ (IDs from tick + machine, no reuse after sale).
