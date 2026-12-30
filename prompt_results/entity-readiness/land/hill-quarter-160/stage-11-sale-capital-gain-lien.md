# Stage 11 — Sale, capital gain and lien

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `sell_land` order 29.2, `domain: leases`, `phase: 'M/A/E'`; one entry |
| Reachable | pass | requires owned parcel; refuses growing stand, bound work order/machine, cancelled CRP, lien |
| Executed | source-verified only | handler computes quote/basis/gain/closing, pays off mortgage, removes parcel/field, honours lien guard |
| Effective | **finding F4** | `lienSaleGuard` is called, but no supported tool can pledge a parcel, so the `SALE_REQUIRES_LIEN_RELEASE` branch is unreachable |
| Observable & recoverable | pass | refusals carry reasons and enabling tools (`terminate_crop`, `cancel_work_order`, `pay_off_lien`, `release_lien`); caller pricing echoed in `ignoredArgs` |
| Settled & durable | pass | sale posts once, removes parcel from `land.parcels` + `fields`, pays off mortgage, cannot be sold twice |
| Repeatable & economical | pass (source) | bounded revaluation (`3%/yr`, max 10 yr) from book value; no per-call claim of profitability |

## Evidence matrix

| Step | Public tool/action | Registration | Handler | Engine | Night | Persisted state | Observation / response | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Sale quote | `sell_land` | 29.2, M/A/E | handler | `parcelSaleQuoteCents`, `revaluedLandQuoteCents`, `parcelCostBasisCents` | — | reads `land.parcels` + catalog | result `salePriceCents`, `costBasisCents`, `priceSource`, `revaluationApplied`, `ignoredArgs` | — | `leases.ts:1205-1640` | source-verified |
| Net cash / gain | — | — | handler | `parcelSaleNetCashCents` (quote − 2% closing), `parcelCapitalGainCents` (floor 0), `parcelCapitalGainSignedCents` | — | — | result gain/loss fields | `cash`, `professional_fees`, `land`, `other_income`/`losses` | `parcel-transfers.ts#parcelSaleNetCashCents`, `#parcelCapitalGainCents` | source-verified |
| Lien guard | — | — | handler | `lienSaleGuard(applications, parcelId)`; refusal `SALE_REQUIRES_LIEN_RELEASE` | — | reads `programsState.applications` | result `enablingTool` = `pay_off_lien` then `release_lien` | — | `leases.ts:1223-1237`, `lender.ts#lienSaleGuard` | source-verified |
| Pledge path | `pledge_collateral` / `record_collateral_pledge` | finance-credit, M/A/E | `resolveCollateralValueCents` | only machine/structure/lot accepted; parcel id returns `UNKNOWN_COLLATERAL` | — | no parcel pledge writer | — | — | `credit.ts#resolveCollateralValueCents`, `finance-credit.ts:990-1055` | source-verified |
| Mortgage payoff | — | — | handler | `landMortgageLoans`, `mortgagePayoffCents`, `term_loan` debit | — | removes paid loan ids from `finance.termLoans` | result `termLoanIds`, `mortgagePayoffCents` | ledger debits `term_loan`; cash net of payoff | `lender.ts#landMortgageLoans`, `leases.ts:1349-1420` | source-verified |
| Parcel removal | — | — | handler | filters parcel/field, clears ponds, protected structures, land enterprises, infrastructure, scheduled items, CRP, leases | — | removes `land.parcels` entry and matching `fields` | result `cleared*` lists | NAV land bucket drops; obligations drop | `leases.ts:1510-1630` | source-verified |
| Double-sale guard | — | — | handler | second call → `UNKNOWN_PARCEL` (parcel gone) | — | — | — | — | `leases.ts:1217-1221` | source-verified |
| Forced liquidation | `get_insolvency_status` | read | `forcedLiquidationBreakdown` / `computeDetailedNav` | land bucket haircut 0.9 | — | — | `get_nav_breakdown` | land included at 0.9 in forced basis | `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `#forcedLiquidationBreakdown` | source-verified |

## Findings

- **F4 (Medium)** — `sell_land` checks `lienSaleGuard(state.programsState?.applications ?? [], parcelId)`, but `pledge_collateral`/`record_collateral_pledge` (`finance-credit.ts`) resolves collateral only against machines, structures or inventory lots via `resolveCollateralValueCents`. There is no writer that records a parcel pledge (financed parcels record only a `land-mortgage-<id>` term loan). So the `SALE_REQUIRES_LIEN_RELEASE` branch is unreachable through the public surface, and a financed parcel can be sold with no lien check. The guard is present but inert for parcels.
- The sale posting is single-shot: the parcel record is deleted from `land.parcels`, and a repeat `sell_land` returns `UNKNOWN_PARCEL`.
- Capital gain is a bounded revaluation over recorded basis (`LAND_MARK_APPRECIATION_PCT = 3`, `LAND_MARK_MAX_YEARS = 10`), not a calibrated per-acre jump; `parcelCapitalGainCents` floors the taxable gain at 0.
- `sell_land` refuses a growing stand (`CROP_STAND_BLOCKS_SALE` with enabling `terminate_crop`/`harvest_field`), bound work orders/machines, and outstanding rent that cannot be covered.
- The CRM/CRP coverage restriction is removed on sale, and scheduled items tied to the parcel/lease are cleared.

## Stage verdict

**Partially functional** — the sale, quote, basis, gain, payoff and removal paths are live and settle once; the parcel-lien branch is unreachable via supported tools (F4).

