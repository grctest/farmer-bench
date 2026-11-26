# Stage 10 — Resale, auction and NAV value

This stage covers `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, resale helpers, auction commission/transport/depreciation/noise, lien release and once-only cash/receivable/NAV settlement. Verdict: **partially functional** — the sale/ auction economics are source-live and caller-proof; the lease-ownership gate is dead (F01) and the cold-exposure NAV basis is corrupted (F02).

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| `sell_machine` quote engine-derived, no buyer price key | `machineSaleQuoteCents`; closed schema has no price key | `registry/machinery.ts:548-552`; `input-schema-fallbacks.json#sell_machine` | source-verified | Effective | Pass |
| Auction hammer = book × condition × hours × age × ±10% noise | exact formula, `machinery.auction` RNG stream | `engine/machinery.ts:1195-1248` | source-verified | Effective | Pass |
| 4%/yr age depreciation floored at 0.4 | `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR` | `engine/machinery.ts:1120-1129` | source-verified | Effective | Pass |
| 3% commission + 15000¢ transport; 7500¢ relist | constants + `auctionSettlement` + relist posting | `engine/machinery.ts:1107-1115,1300-1319`; `machinery-auction.ts:381-405` | source-verified | Effective | Pass |
| Reserve failure → not_sold, relist gate | `auctionMeetsReserve`; listing status machine | `engine/machinery.ts:1251-1288`; `machinery-auction.ts:199-222,318-428` | source-verified | Observable | Pass |
| Lien-release gate on all outlets | `lienSaleGuard` in sell/list/settle/relist | `engine/lender.ts#lienSaleGuard`; `machinery.ts:526-540`; `machinery-auction.ts:158-173,348-363` | source-verified | Reachable | Pass |
| Cash/receivable/NAV post once, balanced | ledger postings + `sellMachine({cashAlreadyPosted:true})` | `machinery.ts:559-610`; `machinery-auction.ts:232-295`; `engine/effects.ts:136` | source-verified | Settled | Pass |
| Leased machine cannot be auctioned/sold | gate reads never-set `leased` field | `machinery-auction.ts:44-50`; `machinery.ts:785-837` | source-verified | Effective | **Fail — F01** |
| NAV basis after cold exposure | cold write skips haircut while scoring reads `resaleValueCents` | `machinery-system.ts:1107-1118`; `scoring.ts:461-462` | source-verified | Settled | **Fail — F02** |

## Full trace

**Public tool/action and exact schema.** `sell_machine` (machinery/sell, `M/A/E`, key `machineId`), `list_machine_auction` (`machineId`, optional `reservePriceCents`), `settle_machine_auction` (`listingId`/`id`), `relist_machine_auction` (`listingId`, optional new reserve) — `tools/registry/machinery.ts:508-633`; `tools/registry/machinery-auction.ts:25-428`; `input-schema-fallbacks.json` confirms no buyer-price key for these tools. `release_lien` exists in `tools/registry/finance-credit.ts:618+` as the advertised recovery.

**Registration/availability predicate.** Auction tools imported once via `...auctionToolEntries` (`registry/machinery.ts:634`); no domain predicate. All outlets check `boundMachineIds(state.workOrders)` before listing/selling; lien check uses `state.programsState?.applications`.

**Handler and engine mutation.** `sell_machine` computes `gross = machineSaleQuoteCents(machine)`, `settlement = auctionSettlement(gross)`, `bookValue = machineBookValueCents(machine, accountBalanceCents(ledger,'equipment'))`, posts cash debit/equipment credit plus gain/loss, and calls `sellMachine` with `cashAlreadyPosted: true` so cash is not doubled (`machinery.ts:548-610`). `list_machine_auction` creates a listing with optional caller reserve but never a caller price. `settle_machine_auction` derives `bookCents = fullConditionValueCents(machine)`, draws `auctionRealisedGrossCents` on the seeded `machinery.auction` stream, gates with `auctionHammerWithReserve`, then settles net of commission/transport and removes the asset (`machinery-auction.ts:174-315`). `relist_machine_auction` charges 7500¢ to `contractor_expense`/`cash` and reopens the listing (`:364-425`).

**Scheduler/Night caller.** Sales are synchronous tool mutations (no Night caller); auction settlement is likewise synchronous. Ledger effects reconcile cash at `engine/effects.ts:136`; Night finance reconciles receivables/obligations (`finance-system.ts`/`obligations-night.ts`).

**Persisted state and invariants.** Removes the machine from `state.machinery.machines`, updates `machineAuctions` listing status and realised price, posts ledger entries. Invariants check unique machine ids, unique bound ids, non-negative machine values and ledger balance (`state/invariants.ts:697-714,789-844,896-903`). No invariant enforces lease-ownership consistency (F01).

**Observation/alert.** Specific codes `SALE_REQUIRES_LIEN_RELEASE` (with `enablingTool: 'release_lien'`), `MACHINE_IN_USE`, `LEASED_MACHINE`, `NEEDS_RELIST`, `AUCTION_CLOSED`, `AUCTION_STATE` — all non-destructive. Response data exposes gross, commission, transport, book value, gain/loss and noise.

**Ledger/NAV settlement.** Balanced postings ensure cash equals ledger cash. NAV machinery bucket reads `resaleValueCents` (`scoring.ts:461-462`), forced-liquidation applies 0.75 haircut (`:656-686`). A sale realizes cash once and removes the asset; a gain/loss account balances the difference. Source-derived impossibility: with book-based hammer, a worn/high-hour tractor cannot realise its new price.

**Exact source symbols.** `engine/machinery.ts#resaleValueAtCondition#realisticResaleValueCents#machineSaleQuoteCents#machineBookValueCents#auctionRealisedGrossCents#auctionMeetsReserve#auctionSettlement#AUCTION_RELIST_COST_CENTS`; `tools/registry/machinery.ts#sell_machine`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `engine/equipment-acquisition.ts#sellMachine`; `engine/lender.ts#lienSaleGuard`; `engine/scoring.ts#computeNav#forcedLiquidationNav`.

**Evidence class.** All source-verified. Prior-audit remediation notes about stable value basis are historical/committed-artifact only; current code was read directly.

## Stage verdict

**Partially functional.** Sale/auction economics, lien gates, reserve/relist flow and once-only settlement are implemented. Leased ownership is not enforced on disposal (F01), and the cold-exposure write distorts the NAV basis (F02).
