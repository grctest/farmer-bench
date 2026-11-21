# Stage 5 — Property tax and gains on parcel and machine sales

Intended behavior: `lat.md/land-water.md#Parcels and ownership` says buys close at market value plus closing costs and sales report capital gains through `parcelClosingCostsCents` and `parcelCapitalGainCents` via `buy_land`/`sell_land`. `lat.md/finance.md#Obligations, tax, and bankruptcy` says `applyPropertyTax` accrues land tax. The agent should see the accrual, the two installments, and a gain that is taxed.

## What works now

- **`applyPropertyTax` is live and settles real cash.** On day 1 of each year it accrues owned acres × `PROVISIONAL_LAND_PROPERTY_TAX_CENTS_PER_ACRE_YEAR` (3,750c/acre) as a `taxes` debit / `taxes_payable` credit, then pays half on day 31 and half on day 214, debiting `taxes_payable` and crediting `cash` (`src/farmbench/engine/property-tax.ts:7,19-154`). A synthetic 100-owned-acre probe accrued 375,000c ($3,750) and paid 187,500c on each of days 31 and 214; `taxes_payable` returned to 0.
- **It runs in Night order.** `propertyTaxNight` calls `applyPropertyTax`, emits `PROPERTY_TAX_ACCRUED`/`PROPERTY_TAX_INSTALLMENT_DUE` notices, and records a payment-failure candidate on shortfall (`src/farmbench/engine/finance/obligations-night.ts:384-426`), called from `createFinanceSystem` at `src/farmbench/engine/finance-system.ts:113`.
- **Installments are visible in the payable wall.** `upcomingObligationItems` adds `property-tax-1` (day 31) and `property-tax-2` (day 214) with amounts derived from the accrual (`obligations-night.ts:201-230`), and these feed `get_upcoming_obligations` and `Observation.cashFlow`.
- **Closing costs and gain math are real and used.** `parcelClosingCostsCents` (2% of price) and `parcelCapitalGainCents` (max(0, price − basis)) are called by `buy_land`/`sell_land` (`src/farmbench/engine/parcel-transfers.ts:28,36`; `src/farmbench/tools/registry/leases.ts:213,360`). Probe: 42,432,000c price ⇒ 848,640c closing; gain on 50M sale vs 10M basis = 40,000,000c.
- **Machine gain/loss settlement is real** (Stage 3): proceeds to `other_income`, loss to `equipment_disposal_loss` (`src/farmbench/tools/registry/machinery.ts:490-507`).

## What is broken or missing now

- **The default farm owns no parcels**, so property tax accrues nothing in the reference year. The opportunity exists but is gated behind buying land, which costs ~$424k versus $100k opening cash and has no financing option in `buy_land` (Stage 3 probe). A tax planner cannot accrue property tax on seed 1 without first building cash through production.
- **The calibrated ag-assessment band is another dead seam.** `CALIBRATED_TAX.agAssessmentMinCentsPerAcre: 3200`, `agAssessmentMaxCentsPerAcre: 4200` and `agAssessmentCentsPerAcre()` (`src/farmbench/engine/calibrated-finance.ts:384-389`) have no callers; live accrual hardcodes 3,750c/acre in `property-tax.ts:7`. The documented "calibrated" rate is not the live rate.
- **`propertyTaxLiabilityCents` is unwired.** The pure helper in `src/farmbench/engine/tax.ts:222` takes a caller-supplied rate (probe: 100 acres at 1c = 100c) and has zero callers, so readouts cannot share the live accrual math unless they duplicate the 3,750c constant.
- **Capital gains are not taxed as gains.** `sell_land` credits the realized gain to the generic `other_income` account (`leases.ts:381-389`) and `sell_machine` does the same (`machinery.ts:490-507`). There is no capital-gains rate, no preferential treatment, and no link from the gain to the year's `file_tax_return` income — the agent must voluntarily declare it as caller-supplied income.
- **`sell_land` trusts caller basis and price.** `salePriceCents` and `costBasisCents` come from tool arguments, defaulting to the parcel's stored `marketValueCents` (`leases.ts:332-359`). A caller can supply a low basis to inflate the booked `other_income` gain, or a high basis to suppress it; `parcelCapitalGainCents` is then computed from the asserted numbers. The book basis written back to the ledger uses `bookBasisCents = min(costBasisCents, salePriceCents)` (`:364`), so the asserted basis also changes the asset derecognition.
- **Shortfall is detected but not collected.** `applyPropertyTax` computes `paymentShortfallCents` and sets a failure candidate (`property-tax.ts:115-118`, `obligations-night.ts:414-425`) but still credits cash the full installment, which can drive cash negative; there is no forced sale or explicit penalty on the property-tax line itself.

## Exact fixes

1. Make `applyPropertyTax` use `agAssessmentCentsPerAcre()` from `CALIBRATED_TAX` instead of the hardcoded 3,750c constant (`property-tax.ts:7,33`), or delete the calibrated band if the provisional number is authoritative.
2. Give `propertyTaxLiabilityCents` (`tax.ts:222`) the live rate as its default and call it from `applyPropertyTax` and from the `get_tax_forms` property-tax readout so readouts and settlement cannot diverge.
3. Store parcel acquisition basis explicitly at `buy_land` (`leases.ts:225-266` currently stores only `marketValueCents`) and make `sell_land` compute gain from that stored basis; accept caller overrides only with an `adminOverride` flag and an audit notice.
4. Post land/machine gains to a `capital_gains` income account with a published rate, and feed that account automatically into the filing base from Stage 4 rather than relying on caller-declared income.
5. Record a property-tax payment failure as a ledger-visible penalty/liability instead of only a `paymentFailureCandidate`, and clamp or escalate when cash cannot cover the installment (`property-tax.ts:111-140`).
6. Add a financing path (or a lower-cost parcel) to `buy_land` so the tax planner can create owned-acre property-tax exposure within a seed-1 year.
