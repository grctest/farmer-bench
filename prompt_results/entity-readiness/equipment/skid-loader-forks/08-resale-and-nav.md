# Stage 8 — Resale and NAV

Question: do `sell_machine`, `resaleValueAtCondition`, auction commission /
transport / relist and the lien gate settle `skid_loader_forks` once, and does
it contribute to NAV as a separate machine rather than being folded into the
loader?

## Verdict gate

**Fully functional** (source-verified). No runtime probe.

## Evidence matrix

| Gate | Fact | Source symbol | Evidence |
|---|---|---|---|
| Exposed — direct sale | `sell_machine` (domain `machinery`, phase `M/A/E`); ignores caller price labels and echoes them in `ignoredArgs` | `src/farmbench/tools/registry/machinery.ts` (`name: 'sell_machine'`) | source-verified |
| Exposed — auction | `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (domain `machinery`, phase `M/A/E`) | `src/farmbench/tools/registry/machinery-auction.ts` | source-verified |
| Valuation | `resaleValueAtCondition(asset, condition) = round(fullConditionValueCents * condition / 100)`; `fullConditionValueCents` uses stamped `fullConditionValueCents`/`fullResaleValueCents` else derives; `machineSaleQuoteCents = realisticResaleValueCents(machine, condition, asOf)` (hours/age haircut) | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#fullConditionValueCents`, `#realisticResaleValueCents`, `#machineSaleQuoteCents` | source-verified |
| Settlement | `auctionSettlement(gross)` = gross − 3% commission − 15,000¢ transport (floor 0) | `machinery.ts#auctionSettlement`, `#AUCTION_COMMISSION_RATE` (0.03), `#AUCTION_TRANSPORT_CENTS` (15,000) | source-verified |
| Direct sale gates | Refuses leased (`LEASED_MACHINE`), lien (`SALE_REQUIRES_LIEN_RELEASE` → `release_lien`), in-use (`MACHINE_IN_USE` → `cancel_work_order`), herd-referenced, uncontained sprayer spill / dirty sprayer | `machinery.ts#sell_machine` | source-verified |
| Auction gates | Same leased / in-use / lien gates on list, settle and relist; reserve via `auctionMeetsReserve`; hammer via `auctionRealisedGrossCents` | `machinery-auction.ts` | source-verified |
| Ledger once | `sell_machine` posts `cash` debit (proceeds), `equipment` credit (book), `other_income` or `equipment_disposal_loss`; then `sellMachine(..., { cashAlreadyPosted: true })` removes the machine without a second cash movement | `machinery.ts#sell_machine`; `equipment-acquisition.ts#sellMachine` | source-verified |
| Disposal cleanup | `sellMachine` clears sold machine id from every surviving machine's `attachmentId`/`headerId`/`configure` bindings and releases sprayer hygiene record | `equipment-acquisition.ts#detachSoldMachine`, `#sellMachine` | source-verified |
| NAV — separate machine | `computeNav` sums `machine.resaleValueCents` across every `state.machinery.machines` row; the forks row is independent of the loader row | `src/farmbench/engine/scoring.ts#computeNav`, `#collectRawSums` (`machinery`) | source-verified |
| NAV — liquidation mark | forced-liquidation mark uses the machinery bucket too (`liquidation.machinery`) | `scoring.ts` (line ~1848) | source-verified |
| Observation | `assetSales.machines[]` publishes `machineId`, `quoteCents`, `bookCents`, enabling tool; `get_machinery_status` publishes `resaleValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents` | `observe.ts` (`assetSales`); `machinery.ts` (`get_machinery_status`) | source-verified |
| Invariants | `resaleValueCents` non-negative finite; unique machine ids; equipment ledger balance capped by `machineBookValueCents` | `invariants.ts`; `machinery.ts#machineBookValueCents` | source-verified |
| Evidence class | source-verified | — | — |

## Complete trace

- **Public tools**: `sell_machine`, `list_machine_auction`,
  `settle_machine_auction`, `relist_machine_auction` (all `M/A/E`).
- **Registration / availability**: in `machinery.ts` / `machinery-auction.ts`
  entries; phase-gated; no state predicate.
- **Handler**: reads machine row; checks gates; computes `machineSaleQuoteCents`;
  posts settlement; removes machine and clears stale bindings.
- **Engine mutation**: ledger posting; `state.machinery.machines` shrinks;
  bindings detached; auction listing closed.
- **Scheduler / Night caller**: none (sale is synchronous); auction settlement
  is via the settle tool.
- **Persisted state / invariants**: machine removed; survivor attachments
  cleared; unique ids kept.
- **Observation / alert**: asset-sales view updated; `get_machinery_status`
  drops the row.
- **Ledger / NAV settlement**: NAV machinery bucket drops by the machine's
  `resaleValueCents`; sale proceeds post once.
- **Evidence class**: source-verified.

## Notes

- The auction observation mark can differ from the settled hammer because the
  mark books from `machineBookValueCents` while settlement uses
  `auctionRealisedGrossCents` on the full-condition basis; `lat.md` records this
  as a deliberate split (`machinery-labor.md`). It is not a settlement defect.
- `AUCTION_TRANSPORT_CENTS = 15,000¢` is flat; for a used forks at condition 58
  the gross is ≈ 0.58 × 165,000 = 95,700¢ (plus hours/age haircut), net after
  commission and transport ≈ 77,829¢ before the haircut. No defect, but a
  meaningful friction for a low-value attachment.
