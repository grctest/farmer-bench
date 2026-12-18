# Gate 08 - Valued and refused correctly

**Gate goal:** repair/resale/auction/collateral consume the same condition and history; a caller price or condition cannot mint value.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `repair_machine`, `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`, `record_collateral_pledge`, `release_lien`, `pay_off_lien`, `get_insolvency_status` |
| Registration / availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; phase-only |
| Handler | `src/farmbench/tools/registry/machinery.ts:1466-1604` (`sell_machine`); `src/farmbench/tools/registry/machinery-auction.ts:27-513`; `src/farmbench/tools/registry/finance-credit.ts:780-892` (`record_collateral_pledge`), `:895-995` (`release_lien`), `:1000-1130` (`pay_off_lien`) |
| Engine mutation | Machine removed from fleet on sale (`#sellMachine`), listing status written, pledge/release markers appended to `programsState.applications` |
| Scheduler / Night caller | Auction settlement and sale are interactive; forced liquidation is read by `src/farmbench/engine/scoring.ts#forcedLiquidationNav` (`:1242`) and `#terminalSettlementPayout` |
| Persisted state | `machine.resaleValueCents`, `fullConditionValueCents`, `engineHours`, `acquisitionYearIndex/Day`, `machineAuctions[].status/realisedPriceCents/relistCostCents`, `programsState.applications` (`collateral_pledge:`/`lien_release:`/`lien_payoff:`), `funds[collateral_value:*]` |
| Observation / alert | Sale result echoes `ignoredArgs`, `fullConditionValueCents`, `conditionAppliedCents`, `ageYears`, `gainCents`, `lossCents` (`machinery.ts:1586-1602`); lien refusals name `release_lien`/`pay_off_lien` (`lender.ts:844-871`) |
| Recovery action | `release_lien` after `pay_off_lien`; repair before sale |
| Buyer / disposal gate | `sell_machine` refuses leased kit, pledged collateral without release, and a machine held by a live work order; `settle_machine_auction` repeats in-use and lien checks before posting; forced liquidation applies the published haircuts |
| Ledger / NAV settlement | Sale books `cash` debit against `equipment` credit plus `other_income`/`equipment_disposal_loss` (`machinery.ts:1531-1582`); auction settlement nets 3% commission and 15,000c transport (`machinery.ts:2106-2125`); NAV reads `machine.resaleValueCents` (`scoring.ts:780-783`) and the forced basis applies `machinery: 0.75` (`scoring.ts:1054-1080`) |
| Exact source symbol | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` (`:1905`), `#auctionRealisedGrossCents` (`:1954`), `#auctionSettlement` (`:2106`); `src/farmbench/engine/lender.ts#lienSaleGuard` (`:844`), `#resolveCollateralValueCents` (`:706`) |
| Evidence class | source-verified |

## Same-condition / same-history consumption

| Outlet | Basis read | Caller price/condition |
|---|---|---|
| NAV holding | `machine.resaleValueCents` (written only by `#withRecomputedResale`) | not possible |
| Direct sale | `#machineSaleQuoteCents` = `#realisticResaleValueCents` (condition once, hours/age, 25% haircut) then `#auctionSettlement` | `IGNORED_SELL_MACHINE_PRICE_KEYS` echoed in `ignoredArgs` (`machinery.ts:1468-1470`) |
| Auction | `bookCents = #fullConditionValueCents`, then `conditionFactor * hoursFactor * ageFactor * noise`; reserve gates the gross | reserve is a listing term; hammer is seeded engine value; no caller price |
| Collateral | `#resolveCollateralValueCents` = machine `resaleValueCents` | `collateralValueCents` echoed as ignored (`finance-credit.ts:800-807`) |
| Forced liquidation | `FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75` on the same bucket | n/a |

The repair quote is also state-derived: `#machineRepairQuote` reads machine condition and `#dealerRepairQuoteCents` uses `resaleValueAtCondition(machine, machine.condition)`; `conditionGain` is a paid requested amount, clamped by `100 - condition`, never a condition write.

## Refusals verified

- A pledged machine cannot be sold or auctioned until a lien release is recorded (`lienSaleGuard` at `machinery.ts:1489-1503` and `machinery-auction.ts:192-207`, `:456-471`).
- Leased machines cannot be sold or auctioned (`machinery.ts:1478-1487`; `machinery-auction.ts:50-56`).
- A machine bound to a live order is refused with `MACHINE_IN_USE` (`machinery.ts:1504-1519`).
- A failed auction reserve posts the flat fee once and relisting never recharges it (`machinery-auction.ts:234-290`, `:489-505`).

## Valuation gap

Deferred-upkeep debt is not consumed by any valuation: `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct` has no production caller (only public exports at `src/farmbench/public/engine.ts:303` and `src/farmbench/public/engine-finance.ts:253`), so a debt-laden machine carries the same NAV, sale quote and collateral value as a clean one of equal condition. `lat.md/machinery-labor.md:69` describes the 30% haircut as live. The separate, documented NAV-vs-sale-quote split (`lat.md/scoring.md:23`) is a known valuation difference, not re-derived here.

## Verdict

**PASS with one gap.** Every live outlet consumes persisted condition/history and discards caller price labels, and liens refuse disposal. Deferred-upkeep debt is the one history element no outlet consumes.
