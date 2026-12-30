# Gate 8 — Valued and refused correctly

## Required proof

Repair/resale/auction/collateral consume the same condition and history; caller price or condition cannot mint value.

## Trace tuple

| Valuation / refusal | Public action | Formula / authority | Caller-supplied label? | Ledger / NAV effect | Source symbol | Evidence class |
|---|---|---|---|---|---|---|
| Repair quote | `repair_machine` (or `dry_run: true`) | `dealerRepairQuoteCents(machine, gain, express)` = `repairQuoteCents(realisticResaleValueCents(machine, condition), gain, express)`; yard labour half + parts value; `machineRepairQuote` total | no caller price; `conditionGain` is bounded to 100 and the resulting `conditionGainApplied` is recomputed from state; no caller condition | quote backs the `repairs` debit; `repairValueGainCents` uses the same resale basis | `machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#machineRepairQuote`, `#repairValueGainCents`, `#repairNetNavCents` | source-verified |
| Repair vs replace | compare `repairNetNavCents` (returned by `repair_machine` / preview) with `machineSaleQuoteCents` (returned by `get_machinery_status.saleQuoteCents` and `sell_machine`) | both from `realisticResaleValueCents`: condition once via `resaleValueAtCondition`, hours/age depreciation via `appraisalResaleCents`, single `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; leased machines worth 0 | no caller value accepted; `sell_machine` echoes price-like keys in `ignoredArgs` | sale posts `cash` debit, `equipment` credit capped at ledger balance, gain `other_income` / loss `equipment_disposal_loss` | `machinery.ts#machineSaleQuoteCents`, `#realisticResaleValueCents`, `#machineBookValueCents`; `registry/machinery.ts#sell_machine` | source-verified |
| Auction | `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` | `auctionRealisedGrossCents` = `appraisalResaleCents(book*condition, engineHours, ageYears, 0.25)` × seeded `machinery.auction` noise (`AUCTION_MARKET_NOISE_PCT`); reserve via `auctionMeetsReserve`; settlement `auctionSettlement` (3% commission + transport) | no caller price; reserve is a listing floor, not settlement | proceeds ledger with gain/loss and auction clearing | `machinery.ts#auctionRealisedGrossCents`, `#auctionMeetsReserve`, `#auctionSettlement`; `registry/machinery-auction.ts` | source-verified |
| Collateral / lien | `record_collateral_pledge`, `pay_off_lien`, `release_lien`, `sell_machine`, auctions | `lienSaleGuard(applications, collateralId)` (machine id or equipment id checked by `sell_machine`); `machinery` NAV partition is lien-agnostic (LC-16); `pledgedCollateralValueCents` advances headroom at 60% | caller cannot release by sale; `SALE_REQUIRES_LIEN_RELEASE` names `pay_off_lien` or `release_lien` | pledged asset still held in NAV; no minting by pledge | `lender.ts#lienSaleGuard`, `#pledgedCollateralValueCents`; `registry/machinery.ts#sell_machine` | source-verified |
| Forced liquidation | `computeNav` / `forcedLiquidationNav` | `FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75`, applied to the recorded resale value | no | terminal only; holding run posts nothing | `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#FORCED_LIQUIDATION_HAIRCUTS` | source-verified |
| Upkeep debt valuation | `defer_upkeep`, `get_upkeep` | `assetDebtHaircutPct` = `min(0.3, points*0.001)`; **published only in `v6.upkeep`, not posted to resale or NAV** | **F2**: caller supplies `debtPoints`, `hours`, `materialsCostCents`; `complete_upkeep` charges from those values | advisory only; `complete_upkeep` posts labour+materials | `upkeep.ts#assetDebtHaircutPct`; `observe.ts#v6ObservationViews`; `registry/finance.ts#defer_upkeep`, `#complete_upkeep` | source-verified |
| Caller attestation stripping | all permissive tools | `CALLER_ATTESTATION_ARG_KEYS` (grade/moisture/health/price aliases) echoed as `ignoredArgs`, not settled; closed schemas reject unknown keys | no attested value is authoritative | none | `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs` | source-verified |

## Anti-laundering checks

- Repair to 100, sale, ownership transfer, work-order cancellation, caller-supplied condition/price and a second repair claim cannot mint value:
  - `repair_machine` clamps gain to 100 and re-derives resale from the full-condition basis; `repairMachine` cannot set condition above 100; `conditionGainApplied` is engine-computed.
  - `sell_machine` uses `machineSaleQuoteCents(machine, state.clock)` and ignores price arguments; `machineBookValueCents` caps the `equipment` credit at the live ledger balance; `sell_machine` refuses leased, bound, herd-referenced, lien-pledged, contaminated-sprayer machines.
  - Work-order cancellation does not refund or heal the machine; `cancelWorkOrder` releases bindings only.
  - `complete_upkeep` clears the debt (`status: done`) but posts the actual labour + materials ledger debit; it cannot erase the fact that a deferral happened from ledger history.
- **Gap (F2):** `defer_upkeep` accepts caller-supplied `debtPoints`, `hours` and `materialsCostCents`; a caller can create a dormant ledger with arbitrary points (driving breakdown odds and the annual cap) or zero-cost "complete upkeep". This is a caller-side debt authority, not a price-mint, but the debt number and its clearing cost are not state-derived.
- **Gap:** `assetDebtHaircutPct` is advisory-only — deferred upkeep debt does not lower machinery resale or NAV despite the published helper's promise.

## Verdict

**Functional on valuation/refusal; Partially functional on debt.** Repair, sale, auction, collateral and forced liquidation all consume the same written-down resale basis and ignore caller price/condition. The deferred-upkeep ledger is caller-defined and its valuation haircut is advisory.

- Evidence class: source-verified (no runtime probe).
