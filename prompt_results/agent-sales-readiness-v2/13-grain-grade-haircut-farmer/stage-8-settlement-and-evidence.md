# Stage 8 — Settlement and evidence

The terminal question is whether the grade haircut lands in cash, receivables, NAV or buyer standing, or is cosmetic. Source and the committed mechanic artifact say it lands: `sell_spot`/`settle_elevator` settle at the grade-adjusted price and record elevator reputation. No fixed seed, however, makes a grade-aware year profitable, and published profit prose disagrees with the artifact.

## What works

- `sell_spot` computes `settledPricing.priceCentsPerUnit` from `settledLotPriceCents` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:398-427`), executes `sellSpotLot` (`:468-489`) and calls `recordSaleReputation(state, 'elevator', revenueCents)` (`:491-493`), so price, cash and buyer standing all move. [[lat.md/events-markets#Markets and prices]]
- `settle_elevator` posts dockage adjustments to the ledger (`src/farmbench/tools/registry/logistics.ts:1184-1200`) and recomputes `finance.cashCents`.
- `docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` with `outcome: completed`, a positive target cash flow (asserted in `tests/unit/runner/p0-driver-evidence.test.ts:63-70`) and `profitCents: -6309`; full-year seeds are −470,673 / +883,993 / +1,511,275 with `profitable:false/true/true`. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-07:** no fixed seed is profitable and there is no grade-weighted full-year driver or grade-to-cash NAV band; the mechanic scenario nets a 6,309-cent loss, so an agent cannot verify that grade discipline pays at scale.
- **F-07 — prose drift:** `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 instead of the artifact figures.
- **F-03/F-04:** the quoted ticket and diagnostic haircut are not the posting authority, so artifact-level reconciliation of "ticket vs cash" is not published.

## How to fix

- Publish a grade-vs-feed counterfactual with a NAV band and a `ticketNetEqualsCashDelta` assertion.
- Regenerate README/CHANGELOG/lat prose from `docs/reference/scripted-year-baseline.json` and keep `scripts/check-reference-year.ts` authoritative. [[lat.md/validity#Publication gates]]

## Evidence

Source-verified: `markets-tool-sell-spot.ts:398-427,468-493`; `logistics.ts:1184-1200`; `docs/reference/scripted-year-baseline.json`; `tests/unit/runner/p0-driver-evidence.test.ts:63-70`; `README.md:3`. Runtime seed-1 probe unavailable (EIO), see folder README.
