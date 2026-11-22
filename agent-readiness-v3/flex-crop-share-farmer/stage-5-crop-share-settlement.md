# Stage 5 — Crop-share settlement (splits by gross, auction vs direct paths)

## Intended behavior

A committed share should settle the landlord's split from real gross revenue, at Night, with a balanced ledger posting — not a notice-only acknowledgement. `lat.md/land-water#Leases` names `cropShareSettlementCents`, `cropShareSettlement`, `settleDueCropShare` and `settleLeaseAuction` as the settlement paths, and states that "auction versus direct settlement" are both available; `lat.md/finance#Ledger` requires every money movement to be a balanced posting. The direct path is `settle_crop_share` scheduling a `crop_share_settlement` item; the auction path is a rent/renewal lot won through `bid_on_land_auction`.

## What works now

- Direct 50/50 settlement is genuinely functional. `settle_crop_share` computes revenue as `bushels × priceCentsPerUnit`, calls `cropShareSettlement(revenue, sharePct, inputCostCents)` and stores the share/input parameters in `programsState.funds` alongside a dated scheduled item (`src/farmbench/tools/registry/leases.ts:592-663`). Seed 1 scheduled 1,000 bu × 200¢ and got landlord 100,000¢ / tenant 100,000¢ (P3).
- Night settlement posts real ledger entries: `settleDueCropShare` filters due `crop_share_settlement` items, resolves the lease, recomputes the split, posts `cash`/`crop_sales` for the delivered gross and `rent`/`cash` for the landlord share, cleans the funds keys, removes the scheduled item and emits `CROP_SHARE_SETTLED` (`src/farmbench/engine/lease-engine.ts:867-1008`). Seed 1 produced exactly those two postings and cleared `state.scheduled` (P3).
- Flex settlement is also real: `settleDueCropShare`'s `unit === 'flex'` branch recomputes cycle-scaled rent from stored funds and posts `Flex lease settlement <id>` (`lease-engine.ts:890-919`); seed 1's cycle-1.2 item produced a 2,640,000¢ posting and a `CROP_SHARE_SETTLED` notice (P4).
- The auction path is wired: `bid_on_land_auction` calls `settleLeaseAuction` against deterministic neighbour bids (`src/farmbench/tools/registry/land-auctions.ts:169-275`, `src/farmbench/engine/lease-engine.ts:671-736`), and a rent/renewal win adds a lease, parcel and field. The reserve can be derived from `leaseAuctionReserveCentsPerAcre` using soil class and the commodity cycle (`land-auctions.ts:233-242`, `lease-engine.ts:552-575`).
- `terminate_lease` drops scheduled share items for that lease (`leases.ts:813-815`), so a terminated share cannot settle later.

## What is broken / missing now

1. **`settle_crop_share` does not validate lease structure (F4, High).** It resolves the agreement (`leases.ts:497-506`) but then trusts a free-form `structure` argument defaulting to `'crop_share'` (`:507-514`) and never compares it with `agreement.structure`. Seed 1 scheduled a share against the **fixed** `LEASE-FIX` and got a clean OK (P6); Night then posts both that lease's 2,240,000¢ base installment and the 100,000¢ landlord share, double-charging the tenant. A tactician can accidentally (or deliberately) turn a fixed lease into a share-plus-rent contract.
2. **Trigger-flex settlement is unreachable (F3, High).** The handler's trigger branch (`leases.ts:519-542`) and engine formula (`lease-engine.ts:347-361`, `parcel-transfers.ts:53-77`) are correct, but `triggerCents`/`bonusSharePct` are missing from the closed dispatcher key set, so every such call is rejected (P5). Only the cycle branch of `settleDueCropShare` can ever run.
3. **The landlord split in the general path can go negative without validation at schedule time (Low, informational).** `cropShareSettlement` allows `landlordCents < 0` when input cost exceeds the landlord's revenue share (`lease-engine.ts:307-309`); `settleDueCropShare` skips non-positive landlord amounts for flex but posts the gross split unconditionally for crop-share (`:938-979`). The 50/50 route through `cropShareFiftyFiftyCents` is bounded, so this only affects non-0.5 shares.
4. **Auction settlement is engine-only as a named tool (F14, Low).** `lat.md/land-water#Leases` and prompt section 4 name `settleLeaseAuction`, but there is no `settle_lease_auction` tool; the public route is `bid_on_land_auction` (`land-auctions.ts:169`), whose rent lots open on day 250 and close on day 265. An agent that searches for a standalone settlement tool will not find one.

## Exact fixes

- **F4:** after resolving `agreement`, derive the structure from `agreement.structure ?? 'fixed'` and reject unless it is `'crop_share'` or `'flex'`; do not accept a caller-supplied `structure`. Add a seed-1 regression asserting a share scheduled on a fixed lease is rejected and that no double posting occurs.
- **F3:** add `triggerCents`/`bonusSharePct` to `input-schema-fallbacks.json` (or hand-write the schema) so the trigger branch can be reached, and probe the Night posting equals `base + max(0, revenue−trigger) × bonusSharePct`.
- Guard `cropShareSettlement`'s general branch so a non-0.5 share with large input cost either clamps `landlordCents` to zero or is rejected at scheduling time.
- **F14:** update `lat.md/land-water#Leases` and `tool-catalog.md` to name `bid_on_land_auction` as the public auction-settlement tool, or add a thin `settle_lease_auction` tool alias if the design expects one.
