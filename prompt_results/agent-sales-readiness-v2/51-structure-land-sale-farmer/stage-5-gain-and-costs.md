# Stage 5 — Gain and costs

This stage was the central v1 advisory seam and is now largely repaired: `parcelCapitalGainCents` is the actual posted `other_income` amount, and `parcelClosingCostsCents` debits cash on the sale as well as the purchase. The residual issue is economic rather than wiring — the "market price" fed into both helpers is a static book mark.

## What works

- `parcelCapitalGainCents(quote, basis)` (`src/farmbench/engine/parcel-transfers.ts:36-47`) has one production caller, `sell_land` (`src/farmbench/tools/registry/leases.ts:454-457`), and its value is posted as `other_income` (`:481-489`) and echoed as `data.capitalGainCents` (`:513`) — no longer memo-only. [[lat.md/land-water#Parcels and ownership]]
- `parcelClosingCostsCents` (`parcel-transfers.ts:28-33`) is called on both sides: `buy_land` adds it to the purchase debit (`leases.ts:251-252`), and `sell_land` posts it to `professional_fees` (`:458,472-475`).
- `parcelSaleNetCashCents` (`parcel-transfers.ts:91-96`) is the actual cash debit (`:459,467-470`), so net cash = quote − 2% closing, auditable in result data (`:511-515`).
- `parcelCostBasisCents` (`parcel-transfers.ts:55-78`) derives basis from catalog price + closing (or recorded market value), not from a caller; the recorded basis set by `buy_land` is at `leases.ts:302`.

## What is broken or missing for an AI agent

- **F-05:** quote and basis both derive from the same stored purchase-cost mark (`parcel-transfers.ts:80-89`), so `capitalGainCents` is almost always zero except for the catalog-vs-market fallback. An agent cannot realize a genuine land appreciation gain.
- The committed `structure_land_sale` scenario marks its parcel at 5,000,000, sells for 4,900,000 net, and ends 100,000c lower in NAV — the 2% closing cost is a pure value leak with no offsetting land valuation.
- No `sell_structure` analogue of `parcelCapitalGainCents` exists: the structure sale computes gain inline (`src/farmbench/tools/registry/structures.ts:115-116`), so gain/cost logic is split across two modules.

## How to fix

1. Introduce a documented land-value index or calibrated band for `parcelSaleQuoteCents`, store the quote source in result data, and publish a gain/cost reconciliation to cash and NAV.
2. Unify gain/loss computation across land and structure sales behind one helper with an auditable basis.
3. Assert in a regression test that net cash = quote − closing and `other_income` = helper gain.

## Evidence

`src/farmbench/engine/parcel-transfers.ts:28-33,36-47,55-96`; `src/farmbench/tools/registry/leases.ts:251-252,302,424-491,511-523`; `src/farmbench/tools/registry/structures.ts:115-116`; `docs/reference/scripted-year-baseline.json` (`structure_land_sale`: −100,000 profit, 4,900,000 value flow). [[lat.md/land-water#Parcels and ownership]] Probe unavailable (EIO), see F-10.
