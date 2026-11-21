# Stage 3 — Capital timing: purchases that create depreciable basis

Intended behavior: `lat.md/machinery-labor.md#Acquisition and auctions` documents `buyMachine`/`sellMachine`, auction settlement and resale basis. `lat.md/finance.md#Ledger` says every money movement is a balanced posting against a fixed chart of accounts. For a tax planner, a machine or structure purchase should create a depreciable basis that can be expensed or depreciated under an election, and a later sale should realize a gain against that basis.

## What works now

- `buy_machine` is reachable and settles real cash: the tool finds a catalog equipment item, optionally finances it with an `equipment_loan`, posts a balanced `equipment` debit / `cash` credit, and stamps `purchaseCostCents`, `fullConditionValueCents` and `resaleValueCents` on the machine record (`src/farmbench/tools/registry/machinery.ts:220-429`). Seed-1 probe: buying `utility_tractor_75` cost 2,800,000c and left an `equipment` ledger balance of 2,800,000c.
- `sell_machine` is reachable and settles: it computes resale less 3% commission and transport via `auctionSettlement`, posts cash proceeds, credits `equipment` for book value, and books any gain to `other_income` or loss to `equipment_disposal_loss` (`machinery.ts:436-536`). Probe sale returned `proceedsCents: 538264`, `commissionCents: 17111`, `transportCents: 15000`; `other_income` rose by 538,264c.
- `buy_land` is reachable but expensive: it posts `price × acres + 2% closing` to the `land` asset (`src/farmbench/tools/registry/leases.ts:180-293`, `src/farmbench/engine/parcel-transfers.ts:28`). A seed-1 probe against `river_bottom_80` required 42,432,000c while opening cash is 10,000,000c, so the default farm cannot buy land without first financing production.
- Structure capital exists as a ledger concept (`structures` asset account, `CHART_OF_ACCOUNTS`, `src/farmbench/engine/ledger.ts:62`) and structures are present in the opening state (6 on seed 1).

## What is broken or missing now

- **No election is expressible on a purchase.** `buy_machine` arguments cover `equipmentId`, `used`, `financed`, `machineId` and factory options (fallback schema keys in `input-schema-fallbacks.json` confirm no election flags). The purchase stores `purchaseCostCents` but never records §179/bonus/MACRS choice or begins a depreciation schedule.
- **Nothing depreciates the capital after purchase.** `CHART_OF_ACCOUNTS` has no `depreciation` expense account and no accumulated-depreciation contra account (`ledger.ts:55-108`). The `equipment` asset balance stays at cost until a sale; there is no nightly pass that posts depreciation. `advanceFinancialLifecycles` (`src/farmbench/engine/financial-lifecycle.ts:53`) handles options, negotiations, ecosystem contracts and land auctions — no depreciation seam. `depreciationScheduleCents` is only called inside `get_tax_forms` on caller arguments.
- **`buyMachine`/`sellMachine` engine helpers are marked unwired.** `src/farmbench/engine/equipment-acquisition.ts:1` carries `// @intentional-unwired`; those helpers mutate `finance.cashCents` directly rather than posting ledger entries, so any caller using them would desync cash from the ledger (the live tool path does post correctly). `leaseMachineCostCents`/`contractorHireCents` in the same file are likewise unused by the tool path.
- **Timing leverage is limited to availability/settlement, not tax.** New large equipment has catalog lead time (delivered next year when ordered late), used kit is immediate (`machinery.ts:349-387`). This is real capital timing, but because elections are filed as free-form numbers at year end (Stage 2), shifting a purchase by a day never changes taxable income.
- **Gain on sale is ordinary `other_income`**, not a capital-gain account with its own rate (`machinery.ts:490-507`), and it is not linked back to the year's return.

## Exact fixes

1. Extend `buy_machine` (`src/farmbench/tools/registry/machinery.ts:226`) with `taxMethod?: 'section179'|'bonus'|'macrs'` and `usefulLifeYears?: number`; on purchase, write a `TaxAssetBasis` record (asset id, basis, method, year, schedule) into the new tax seam from Stage 2.
2. Add a `depreciation` expense account and an `accumulated_depreciation` contra-asset to `CHART_OF_ACCOUNTS` (`ledger.ts:55`), and a Night pass (next to `taxAuditNight` in `src/farmbench/engine/finance-system.ts:104`) that posts the scheduled depreciation for each `TaxAssetBasis` once per year, reducing book value.
3. Route `sell_machine` gain/loss through a `capital_gains` account (or at minimum tag the posting) and compute it against book value net of accumulated depreciation, not raw `purchaseCostCents` (`machinery.ts:465-508`).
4. Remove the `@intentional-unwired` helpers or make `buyMachine`/`sellMachine` post through `postLedgerEntry` so alternative callers cannot desync cash (`equipment-acquisition.ts:7-43`).
5. Make the capital-purchase audit compare filed expensing/depreciation with the recorded `TaxAssetBasis` sum so timing a purchase actually changes the tax outcome.
