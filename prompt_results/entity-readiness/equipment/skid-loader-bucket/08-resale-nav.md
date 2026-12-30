# Stage 8 — Resale and NAV

**Verdict: Fully functional (source-verified).** Evidence class:
`source-verified`.

## What is checked

`sell_machine`, `resaleValueAtCondition`, auction commission/transport/relist
and the lien gate settle `skid_loader_bucket` once, and the bucket contributes
to NAV as a separate machine rather than being folded into the loader.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| `sell_machine` (order 45, phase `M/A/E`) | refuses `UNKNOWN_MACHINE`, `LEASED_MACHINE` (leased kit has no buyout), `SALE_REQUIRES_LIEN_RELEASE` (checks both `machineId` and `equipmentId` in `lienSaleGuard`), `MACHINE_IN_USE` (bound work orders, herd references), sprayer hygiene | source-verified |
| Quote | `gross = machineSaleQuoteCents(machine, clock) = realisticResaleValueCents(condition, asOf)` — condition × hours/age depreciation × 25% haircut (`USED_MACHINE_SALE_HAIRCUT_PCT`); leased = 0 | source-verified |
| Settlement | `auctionSettlement(gross)`: 3% commission (`AUCTION_COMMISSION_RATE`), 15,000¢ transport (`AUCTION_TRANSPORT_CENTS`), net = proceeds; caller price keys ignored and echoed in `ignoredArgs` | source-verified |
| Ledger | balanced posting: `cash` debit proceeds, `equipment` credit capped at `machineBookValueCents(machine, equipmentBalance)`, gain to `other_income` or loss to `equipment_disposal_loss` | source-verified |
| Engine mutation | `src/farmbench/engine/equipment-acquisition.ts#sellMachine`: removes the bucket, detaches it from any machine's `attachmentId`/`configure.attachmentId`/`headerId` (`detachSoldMachine`), releases sprayer registration; `closeMachineAuctionListings` closes open listings | source-verified |
| Auction | `list_machine_auction` (leased/lien refused, reserve compared to gross, 1 listing per machine), `settle_machine_auction` (hammer from `machinery.auction` stream; `not_sold` posts the 7,500¢ failed-sale fee once, `relistCostCents` stamped), `relist_machine_auction` (never re-charges the fee; leased refused) | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#collectRawSums` sums `machine.resaleValueCents` over every machine into the `machinery` bucket (one entry per machine; the bucket is not folded into the loader); forced basis applies `FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75`; bucket basis label `'basis'` | source-verified |
| Structure NAV | `applyStructureConstruction` updates `structure.resaleValueCents`/`fullResaleValueCents`; `structureNavBasisCents` + `structureWriteDownCents` price the structures bucket | source-verified |
| Invariants | `assertStateInvariants` runs post-invoke (`dispatcher.ts:1660`) with money bounds and reference checks; a sold machine leaves no dangling `attachmentId` in `boundAttachmentIds` | source-verified |

## Findings

None at this stage. (The bucket's sale proceeds are small relative to the
construct NAV uplift; see Stage 4 / 10.)
