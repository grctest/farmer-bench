# Stage 8: Resale and NAV

**Stage verdict: Fully functional** — evidence class **source-verified**; the used-acquisition NAV gap is covered by SLB-USED-NAV (stage 2). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine` (45), `list_machine_auction` (45.5), `settle_machine_auction` (45.6), `relist_machine_auction` (45.7) |
| Reachable | PASS | No lien, no active work order, not leased; sale/auction tools are phase `M/A/E` |
| Executed | PASS | Engine quote → `auctionSettlement` → one balanced ledger posting → machine removed |
| Effective | PASS | Gross = engine condition/hours/age quote; net = 3% commission + flat transport; caller price labels ignored |
| Observable and recoverable | PASS | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `AUCTION_CLOSED`, `UNKNOWN_MACHINE` with enabling tools |
| Settled and durable | PASS | NAV machinery bucket drops once; ledger balanced; invariant check post-invoke |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed; immediate-resale loss is source-derived |

## Complete trace

- **Public tool/action & schema:** `sell_machine` (`machinery`, order 45, generated schema with `machineId` and ignored price aliases); `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` 31/132/390).
- **Registration & availability predicate:** unique entries in `TOOL_REGISTRY`, spread into `machineryToolEntries` (`machinery.ts` 1607); `providerVisibleTools`/`availableToolsForState` admit them by phase.
- **Handler:** `sell_machine` gates (1475–1519), quote/settlement (1522–1524), balanced entries (1531–1568), `sellMachine` removal (1580–1582); auction handlers gate lease/binding/lien (50–75, 181–202, 432–466) and settle via `auctionRealisedGrossCents`/`auctionSettlement` (214, 293).
- **Engine mutation:** `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` (1905–1910) → `#realisticResaleValueCents` (580–595) → `#resaleValueAtCondition` (506–518); `#auctionSettlement` (2106), `#auctionRealisedGrossCents` (1954–2000), `#auctionHammerWithReserve` (2033); `src/farmbench/engine/equipment-acquisition.ts#sellMachine` (78–99).
- **Scheduler/Night caller:** none — sale is synchronous; open auction listings are closed on sale (`closeMachineAuctionListings`).
- **Persisted state & invariants:** machine removed from `state.machinery.machines`, ledger entries appended with monotonic `POST-` ids, liens read from `programsState.applications`; `assertStateInvariants` checks ledger balance and unique ids (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`, 127; `src/farmbench/runner/dispatcher.ts#invokeToolCore`, 1620).
- **Observation/alert:** `get_machinery_status` publishes `saleQuoteCents`, `bookValueCents`, `fullConditionValueCents`, `conditionAtResaleCents` (813–821); `buildObservation` asset-sale projection is declared but not written (see stage 7 note).
- **Ledger/NAV settlement:** cash debit `proceeds`, equipment credit `bookValue`, balancing `other_income` gain or `equipment_disposal_loss` loss (1531–1568); NAV machinery bucket sums surviving machines' `resaleValueCents` (`src/farmbench/engine/scoring.ts#computeNav`, 780–781).
- **Exact source symbols:** `src/farmbench/engine/machinery.ts#AUCTION_COMMISSION_RATE` (1820 = 0.03), `#AUCTION_TRANSPORT_CENTS` (1823 = 15,000), `#AUCTION_RELIST_COST_CENTS` (1829 = 7,500), `#USED_MACHINE_SALE_HAIRCUT_PCT` (1897 = 0.25); `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/engine/observe-alerts.ts` sale-block hints.

## Entity-specific checks (prompt section 3, stage 8)

- **Resale value at condition, source-verified:** `resaleValueAtCondition = round(fullConditionValueCents × clamp(condition)/100)`, single application (506–518); sale quote adds hours/age depreciation and the retained 0.25 haircut through `realisticResaleValueCents` (580–595). The sell result reports `conditionAppliedCents` and `fullConditionValueCents` (1593–1597).
- **Auction commission/transport/relist, source-verified:** `auctionSettlement` nets 3% commission and 15,000c transport once; a failed reserve leaves cash untouched; `relist_machine_auction` posts the 7,500c fee once (`auctionToolEntries` 240, 390–466). `lat.md/tool-catalog.md` confirms the auction fee path (**committed-artifact**).
- **Lien gate, source-verified:** `sell_machine` calls `lienSaleGuard(...)` (1489–1503) and refuses with `SALE_REQUIRES_LIEN_RELEASE` / `enablingTool: 'release_lien'`; the auction path uses the same guard (196–203). A leased bucket is refused with `LEASED_MACHINE` / `terminate_lease` (1478–1488).
- **Separate NAV contribution, source-verified:** scoring iterates `state.machinery.machines` and sums each `resaleValueCents` (780–781); a purchased bucket is a separate record from `skid_loader` (stage 2), so it contributes its own bucket entry and is never folded into the loader. `NAV_BUCKET_BASES.machinery = 'basis'` (`scoring.ts` 125).
- **Source-derived immediate-resale arithmetic (not runtime-probed):** new bucket bought at 150,000c mints `resaleValueCents = 150000`; immediate `machineSaleQuoteCents` with 0 h/0 yr = `150000 × 0.75 = 112500`, auction net ≈ `112500 × 0.97 − 15000 = 94125` (≈55,875c below cost). Used bucket at 75,000c mints 32,625c (stage 2); immediate net ≈ `32625 × 0.97 − 15000 = 16646`. The new-vs-quote divergence is a known, reported machinery-domain split in `lat.md/scoring.md` (**committed-artifact**); the used mint gap is finding SLB-USED-NAV.

## Findings

No stage-specific open finding beyond SLB-USED-NAV (stage 2). Back to the [pack index](README.md).
