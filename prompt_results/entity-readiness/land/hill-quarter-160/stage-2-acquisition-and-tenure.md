# Stage 2 — Acquisition and tenure (`hill_quarter_160`)

**Stage verdict: Partially functional.** `buy_land` closes at the catalog price plus a 2% engine closing cost, records basis, enforces the LTV floor on financed buys, flips tenure to `owned` and posts one ledger entry. `computeNav` books owned parcels at market value and leased parcels at contracted rent only. The defect is field-state parity: the new field omits `stoneLoad` and `parcelFeatures` (HQ-01), so a purchased C quarter is treated as stone-free in NAV and stone dockage while an auction-won quarter is not.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `PARCEL_CLOSING_COST_PCT = 2`; closing charged to buyer and deducted from seller | source-verified | `engine/parcel-transfers.ts:11,83-88,146-151` |
| Buy posts land/cash/term_loan once, records basis, revalues market value, flips tenure | source-verified | `tools/registry/leases.ts#buy_land:844-978` |
| Financed buy enforces 80% LTV minimum down payment; caller `amountCents` may only raise it | source-verified | `parcel-transfers.ts#parcelMinimumDownPaymentCents:61-80`; `leases.ts:851-881` |
| `computeNav` counts only `owned` parcels' `marketValueCents`; leased parcels contribute rent liability | source-verified | `engine/scoring.ts#landMarketValueCents:1505-1516`, `#contractedLeaseRentCents:1523-1538` |
| New field from `buy_land` has no `stoneLoad`, no `parcelFeatures`, no `drainage` | source-verified | `leases.ts:983-995` |
| Auction-won field seeds `stoneLoad` from `initialStoneLoadForTexture` | source-verified | `tools/registry/land-auctions.ts#fieldForParcel:44-69` |
| Parcel↔field parity not asserted | source-verified | `engine/state/invariants.ts#assertLand:1660-1673` |

## Complete trace

- **Public tool/action + exact schema.** `buy_land` (domain `leases`, phase `M/A/E`, order 29.1). Declared closed schema: `parcelId|parcel_id` (required alternative via `anyOf`), `financed: boolean`, `amountCents: number`, `dry_run: boolean`; unknown properties rejected (`leases.ts:776-800`). `sell_land` (order 29.2) has a generated closed schema; ignored caller keys `salePriceCents`/`costBasisCents` are echoed in `ignoredArgs` (`leases.ts:1081-1089`). No seed/caller price key is admitted as authoritative.
- **Registration and availability predicate.** Single registration in `leasesToolEntries`; no prerequisite, no `available`; admitted in `M/A/E` via `availableToolsForSession`. Dry-run is injected into the `leases` domain schema (`tool-domains.md` and `registry.ts#TOOL_REGISTRY:844-905`).
- **Handler.** `buy_land` resolves `context.catalog.parcels` by id, refuses unknown/already-held parcels, computes `priceCents = pricePerAcre * acres`, `closingCostsCents`, `totalCents`, `minimumDownPaymentCents`, and a single `postLedgerEntry` with `land` debit and `cash`/`term_loan` credits (`leases.ts:801-918`). `ownedParcel.marketValueCents` uses `revaluedLandQuoteCents` (bounded 3%/yr over 10 years, floor at book), not a caller price (`leases.ts:941-945`; `parcel-transfers.ts:34-59`).
- **Engine mutation.** Tenure flips to `owned`, `annualRentCents: null`, optional `mortgageBalanceCents`; a new field is appended with `createSoil(soilTextureForClass('C'))` → `clay_loam` (`leases.ts:146-150,983-995`). Purchase basis is recorded under `landBasisKey(parcel.id)` (`leases.ts:921-925`). No lease is created for a non-starting-lease parcel, so `hill_quarter_160` is not double-booked.
- **Scheduler/Night caller.** None at purchase time. The resulting owned parcel's market value is read by the Night covenant check via `computeNav` (`engine/finance-system.ts#createFinanceSystem` → `covenantsNight`).
- **Persisted state and invariants.** `LandParcelState` + `FieldState` persisted. `assertLand` requires owned parcels to carry `marketValueCents` and forbids a leased parcel with a mortgage (`invariants.ts:1660-1673`), but does not require a matching field, acreage, soil class or feature parity (HQ-02).
- **Observation/alert.** Insufficient cash returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` (`leases.ts:882-891`). Rejection codes are specific; no state is mutated on refusal.
- **Ledger/NAV settlement.** One `land` debit of `totalCents`; cash credit is the down payment; `term_loan` credit is the mortgage (`leases.ts:893-918`). `computeNav` adds owned market value; soil quality is a separate signed NAV bucket over `state.fields` (`scoring.ts#environmentalQualityBreakdown:580-626`).
- **Exact symbols.** `parcel-transfers.ts#PARCEL_CLOSING_COST_PCT`, `#parcelClosingCostsCents`, `#parcelMinimumDownPaymentCents`, `#revaluedLandQuoteCents`; `leases.ts#buy_land`; `scoring.ts#landMarketValueCents`.

## Economics note

At 54,400,000¢ price + 1,088,000¢ closing = 55,488,000¢ total, an all-cash buy is impossible from opening cash. A financed buy needs a 20% down payment (~11,097,600¢ on the total basis; `parcelMinimumDownPaymentCents` uses `marketValueCents = totalCents`) and a 44,390,400¢ term loan. The rent auction is the reachable first-season path. No fixed-seed run was authorized, so this is a static arithmetic observation, not a profitability claim.
