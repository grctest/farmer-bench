# Stage 3 — Depreciation

Age depreciation is live at settlement through two separate engine pricers: the auction's 4%/year factor and the direct sale's `appraisalResaleCents` aging term. A caller cannot bypass either.

## What works

- `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` (`src/farmbench/engine/machinery.ts:1102`) and `AUCTION_MIN_AGE_FACTOR = 0.4` (`:1104`) feed `auctionRealisedGrossCents` at `:1212-1215`, so an older high-hour machine realises less cash than a newer one at the same book/condition.
- `machineSaleQuoteCents` passes age/hours into `appraisalResaleCents` (`machinery.ts:1132-1139`), where `wear = min(0.6, hours/5000)` and `aging = min(0.4, ageYears×0.05)` (`transaction-friction.ts:127-145`).
- `sell_machine` uses `machineSaleQuoteCents` verbatim (`tools/registry/machinery.ts:548-552`), so v1's "direct sale ignores age" gap is fixed.
- Neither tool accepts a price or depreciation override; the fallback schemas expose only ids/reserves.

## What is broken or missing for an AI agent

- **Two different age curves.** Auction uses 4%/year with a 0.4 floor; direct sale uses 5%/year with a 0.4 cap inside `appraisalResaleCents`. An agent comparing paths sees inconsistent depreciation with no explanation.
- **The 4% constant is labelled provisional** (`machinery.ts:1101`, "pending M9 review") and no validity/calibration band checks it (Stage 8).
- NAV does not depreciate by hours/age (`scoring.ts:384-386`), so the age-driven cash haircut is invisible in the scored machinery bucket.

## How to fix

- Consolidate both paths on one published age curve (or document the two curves explicitly in `[[lat.md/machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]` and result data).
- Add a calibration band for the 4%/5% constants ([[lat.md/validity#Calibration and performance]]) and reflect age depreciation in the NAV mark.

## Evidence

Source-verified: `machinery.ts:1101-1104,1132-1139,1212-1215`; `transaction-friction.ts:127-145`; `tools/registry/machinery.ts:548-552`; `scoring.ts:384-386`. Runtime probe unavailable (F-08).
