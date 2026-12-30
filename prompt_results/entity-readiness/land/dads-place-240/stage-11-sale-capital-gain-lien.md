# Stage 11 — Sale, capital gain and lien

**Verdict: Partially functional (source-derived; runtime not re-probed).**
`sell_land` checks `lienSaleGuard` (blocking pledged collateral with `SALE_REQUIRES_LIEN_RELEASE` and naming `pay_off_lien`/`release_lien`), prices from the engine revaluation, posts cash/closing/gain (+ loss) once, nets outstanding lease rent into the same posting, pays off land mortgages, removes the parcel and fields from state so a second sale returns `UNKNOWN_PARCEL`, and clears crop/pond/enterprise/asset encumbrances. Defects: the ledger cost basis comes from the catalog list price rather than the persisted basis (DP-02), and post-sale collateral pledge/release markers are not cleared.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `lienSaleGuard` reads pledge/release markers and returns `SALE_REQUIRES_LIEN_RELEASE` + enabling tool | `engine/lender.ts:912`; `leases.ts:1226-1237` | source-verified |
| `parcelSaleQuoteCents` + `revaluedLandQuoteCents`; `parcelSaleNetCashCents`; `parcelCapitalGainCents` / signed loss | `leases.ts:1300-1335`; `parcel-transfers.ts:105-162` | source-verified |
| Closing at 2% and net cash | `leases.ts:1340`; `parcel-transfers.ts:157` | source-verified |
| Land mortgage payoff (`landMortgageLoans`) before proceeds | `leases.ts:1349-1356`; `lender.ts:830` | source-verified |
| Single ledger posting: cash/debit-credit, `professional_fees`, `rent`, `term_loan` debit, `land` credit, `other_income`/`losses` | `leases.ts:1419-1495` | source-verified |
| Removes parcel, fields, leases, scheduled, ponds, protected structures, land enterprises, infrastructure assets | `leases.ts:1550-1620` | source-verified |
| Second sale returns `UNKNOWN_PARCEL` (parcel removed) | `leases.ts:1217-1220` | source-verified |
| Growing crop, work order and installed machine block the sale with named enabling tools | `leases.ts:1240-1320` | source-verified |
| Land basis read from persisted `landBasisKey` by `postLandSaleGain`; `sell_land` itself uses catalog price | `leases.ts:1325`; `tax.ts:1108-1200` | source-verified (DP-02) |
| Year-end tax reclassification re-derives gain from persisted basis and holding period | `tax.ts:1410-1450` | source-verified |
| Collateral pledge/release markers are not cleared on sale | `leases.ts` sale path (no collateral cleanup) | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tool | `sell_land` (leases, M/A/E, order 29.2; no hand-written schema / no `REQUIRED_TOOL_ARGS` entry — DP-06) |
| Handler | `leases.ts#sell_land` |
| Engine helpers | `lienSaleGuard`, `parcelSaleQuoteCents`, `revaluedLandQuoteCents`, `parcelCostBasisCents`, `parcelCapitalGainCents`, `parcelSaleNetCashCents`, `parcelClosingCostsCents`, `landMortgageLoans`, `postLedgerEntry` |
| Night/scheduler caller | `tax.ts#postLandSaleGain` at the year-end tax audit; `computeNav` immediately after the sale |
| Persisted state | parcel/fields/leases removed; `finance.termLoans` minus paid loans; `ledger`; `programsState.applications` minus CRP key; `programsState.funds` basis retained |
| Observation | `observation.assetSales.parcels` quote/netCash; released by invariant |
| Ledger/NAV | one posting; `landMarketValueCents` drops the parcel, obligations drop `mortgageBalanceCents`, cash gets net proceeds |
| Invariants | parcel deletion clears every field-bound encumbrance in the same mutation |

## Findings

- **DP-02 (Medium)** — `sell_land` computes the gain from the catalog list basis, not the persisted acquisition basis; an over-list auction purchase is mis-basis-ed.
- **DP-06 (Low)** — `sell_land` lacks a required-argument boundary schema; empty call returns `UNKNOWN_PARCEL`.
- **DP-01 (High)** — if sold after financing, the payoff includes accrued interest while NAV carried only principal; the drift is realized at sale, not before.

