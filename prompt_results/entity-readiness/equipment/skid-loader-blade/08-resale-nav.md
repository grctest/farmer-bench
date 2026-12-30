# Stage 8 — Resale and NAV

**Stage verdict: Fully functional (source-verified).** `sell_machine`, the
auction trio and the lien gate settle the blade once; NAV carries it as its own
machine row. No runtime probe was performed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days.

## Requirement

`sell_machine`, `resaleValueAtCondition`, auction commission/transport/relist
and the lien gate settle the blade once; it contributes to NAV separately from
the loader.

## Evidence matrix

| Gate | Status | Class | Exact source |
|---|---|---|---|
| Direct sale tool | pass | source-verified | `sell_machine` (`src/farmbench/tools/registry/machinery.ts`, order 45, phase M/A/E) |
| Quote basis | pass | source-verified | `machineSaleQuoteCents` → `realisticResaleValueCents(machine, machine.condition)` — condition via `resaleValueAtCondition`, minus hours/age depreciation and the 25% haircut |
| Auction settlement | pass | source-verified | `src/farmbench/engine/machinery.ts#auctionSettlement`: 3% commission (`AUCTION_COMMISSION_RATE`), 15,000¢ transport (`AUCTION_TRANSPORT_CENTS`), net proceeds |
| Auction list / settle / relist | pass | source-verified | `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts`); reserve compared to gross hammer; failed sale posts the 7,500¢ fee once; relist does not recharge |
| Leased kit cannot be sold | pass | source-verified | `sell_machine` and `list_machine_auction` return `LEASED_MACHINE` |
| In-use / referenced kit cannot be sold | pass | source-verified | `MACHINE_IN_USE` via `boundMachineIds` and `herdsReferencingMachine` |
| Lien gate | pass | source-verified | `lienSaleGuard` checks both `machineId` and `equipmentId`; refusal `SALE_REQUIRES_LIEN_RELEASE` with the guard's `enablingTool` (`pay_off_lien` then `release_lien`) |
| Single balanced posting | pass | source-verified | one `applyEffects` post: `cash` debit proceeds, `equipment` credit book value, `other_income`/`equipment_disposal_loss` for gain/loss; then `sellMachine(..., { cashAlreadyPosted: true })` |
| Machine removed, refs detached | pass | source-verified | `src/farmbench/engine/equipment-acquisition.ts#sellMachine` filters the machine and `detachSoldMachine` clears any machine/configure binding to it; sprayer hygiene released |
| Auction listings closed on sale | pass | source-verified | `closeMachineAuctionListings` |
| NAV counts the blade separately | pass | source-verified | `src/farmbench/engine/scoring.ts#computeNav` `machinery = state.machinery.machines.reduce((t, m) => t + m.resaleValueCents, 0)`; `NAV_BUCKET_BASES.machinery = 'basis'` |
| NAV survives a tick / lease expiry | pass | source-verified | machine record persists; `repossessExpiredLeases` runs at Night; leased machines carry 0 resale |
| Structure value share | n/a | source-verified | structures are a separate NAV bucket (`structureNavBasisCents`), so the blade's construct gain is not folded into `machinery` |
| Once-only on retry | pass | source-verified | after a successful sale the machine id is gone, so a second call returns `UNKNOWN_MACHINE`; the dispatcher idempotency key also replays the same result within a round |

## End-to-end trace

- **Exposed** — `sell_machine`; `list_machine_auction` (45.5), `settle_machine_auction`
  (45.6), `relist_machine_auction` (45.7); all provider-visible in `machineryToolEntries`.
- **Reachable** — any owned, non-leased, non-bound blade; lien-free; auction
  live-lot cap (`FOUNDATION_BOUNDS.maxMachineAuctions`) is shared but small.
- **Executed** — `sell_machine` computes the quote, nets commission/transport,
  posts the ledger and removes the machine. `settle_machine_auction` applies the
  seeded hammer and fee once; `relist_machine_auction` reopens without the fee.
- **Effective** — cash, equipment book value and gain/loss move; NAV falls by
  `resaleValueCents` and rises by the cash proceeds.
- **Observable** — `sell_machine` returns `proceedsCents`, `grossCents`,
  `commissionCents`, `transportCents`, `bookValueCents`,
  `conditionAppliedCents`, `ageYears`, `gainCents`/`lossCents`; observation has
  the per-machine quote and auction watches.
- **Settled and durable** — one balanced entry per sale; removed machine cannot
  re-settle; a lease is repossessed at expiry.
- **Repeatable** — after sale, a new blade can be bought for a second cycle.

## Notes

- No runtime probe was performed.
