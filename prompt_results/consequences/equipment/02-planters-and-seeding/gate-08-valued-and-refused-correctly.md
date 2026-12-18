# Gate 8 - Valued and refused correctly

Do crop lots and planter sale/collateral use the same population, contamination, safety and
condition truth, with no caller label able to upgrade them?

## Trace record

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `settle_elevator`, `sell_machine`, `list_machine_auction`/`settle_machine_auction`, `record_collateral_pledge` **[source-verified]** |
| Registration/availability predicate | sale phase/gates; `lienSaleGuard`; machine in-use and leased guards |
| Handler | `tools/registry/markets*.ts`; `tools/registry/machinery.ts` (`sell_machine`); `tools/registry/machinery-auction.ts`; `tools/registry/finance-credit.ts` |
| Engine mutation | inventory removal, machine removal, listing status, pledge markers |
| Scheduler/Night caller | `engine/market-system.ts#createMarketSystem`; `engine/finance/lending-night.ts#settlementSweepsNight` |
| Persisted state | lot grade/quality/value, machine condition/hours/resale, `machineAuctions`, `programsState.applications` pledge/release markers, `funds['collateral_value:*']` |
| Observation/alert | saleable-lot quality drawer; auction quotes; lien status |
| Recovery action | release lien, pay off lien, repair, cancel work order, relist |
| Buyer/disposal outlet | spot/direct/elevator; direct sale; auction; collateral |
| Ledger/NAV settlement | cash/inventory/crop_sales; cash/equipment/other_income/losses; collateral headroom at 60% |
| Exact source symbol | `engine/machinery.ts#machineSaleQuoteCents`, `#auctionRealisedGrossCents`; `engine/scoring.ts#computeNav`; `engine/lender.ts#lienSaleGuard` |
| Evidence class | source-verified |

## Same-truth comparison

| Consumer | Planter value read | Formula |
|---|---|---|
| Holding NAV | `machine.resaleValueCents` | `realisticResaleValueCents` = condition x hours/age x 25% used haircut |
| Direct `sell_machine` | `machineSaleQuoteCents` | same `realisticResaleValueCents` |
| Collateral | `resolveCollateralValueCents` -> `machine.resaleValueCents` | same NAV figure, 60% advance |
| Auction hammer | `auctionRealisedGrossCents(book = fullConditionValueCents)` | condition x hours x age x noise, **no used haircut** |

Worked opening example for `planter_8row` (condition 65, hours 0, age 0, full-condition basis
1,538,461c):

- NAV / direct sale / collateral basis: `appraisal(1,000,000; ...) = 750,000c`; direct net
  after 3% + 15,000c transport is 712,500c.
- Auction gross at the noise midpoint is 1,000,000c; net is 955,000c.
- Reserving at the NAV figure keeps the sale safe, so the expected NAV gain is about
  +205,000c per planter (worst noise band still clears the reserve after relisting).

## Gate-specific proof

- Crop lots: harvest grade and price derive from the persisted stand and lot quality through
  `effectiveGradeForLot` and `settledLotPriceCents`; a caller grade or price does not upgrade
  them. Quality refusals (`CROP_QUALITY_REFUSED_CODE`) are shared by outlets.
- Planters: direct sale, collateral and NAV agree; the auction outlet does not. A no-reserve
  auction can therefore realise above carrying value, and a reserve set to NAV makes it
  near-risk-free.
- Seed-lot contamination is not part of any outlet decision: `seedLotExitGate` has no
  caller, and `SeedLotContaminationState` is never written, so a contaminated lot cannot be
  refused or pledged at zero.

**Verdict: Partially functional.** One asset has two prices (NAV/direct/collateral versus
auction), and the declared seed contamination refusal is not consumed by any buyer,
disposal or collateral path.
