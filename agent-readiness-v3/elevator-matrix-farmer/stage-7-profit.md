# Stage 7 — Profit

## Intended behavior

The persona exists to test whether smart elevator choice can turn a 365-day grain season into a profit through net delivered price. `lat.md/scoring#Scoring and benchmark#NAV and outcomes` defines NAV/profit; `lat.md/runner-scripts#Scripted runs and runners#Scripted farm driver` says the reference year dries and delivers grain before `sell_spot`; `lat.md/testing-readiness` and `lat.md/agent-readiness#Agent readiness audits` record that fixed-cost/yield calibration and profitability floors remain open across personas.

## What works now

- Cash revenue from a graded grain sale is real: `sellSpotLot` posts cash and reduces inventory value (`src/farmbench/engine/markets.ts:419-501`), and `settle_elevator` adds dockage, drying, and queue postings on top (`src/farmbench/tools/registry/logistics.ts:801-857`). Grade and moisture materially change net cash (stage 4 probe).
- The scripted reference year actually delivers its grain before selling (`lat.md/runner-scripts#Scripted farm driver`), so crop revenue is no longer stuck at zero.
- The full suite passes and the reference is reproducible; `docs/reference/scripted-year-baseline.json` pins opening/terminal NAV, profit, and harvested-lot counts.

## What is broken or missing now

- **Destination does not change profit.** `sell_spot` uses one elevator reputation quote regardless of `destination` (stage 2 probe), and `settle_elevator` has no destination input. Ranking's `netRevenueCents` only appears in `data`, never in the ledger. A perfect elevator matrix and a naive "sell to the first buyer" strategy realize the same cash.
- **The fixed-seed year is loss-making.** Seed 1 reference profit is **−5,634,594c** (terminal NAV 20,951,406c vs opening 26,586,000c); seeds 2 and 3 are −5,100,325c and −4,928,778c (`docs/reference/scripted-year-baseline.json:14-44`). `lat.md/agent-readiness` and `lat.md/validity-evidence#Baselines` note that `scripts/check-reference-year.ts` verifies recorded values but enforces no profitability floor because the economics are not calibrated.
- **No elevator-matrix driver or persona exists.** `src/farmbench/runner/lifecycle-drivers.ts` and `personas.ts` have no delivery-optimizer strategy to learn or score; the only published year uses the generic scripted path. The one harvested crop lot in the reference (`harvestedCropLots: 1`) is too thin to exercise a ranking strategy.
- **The live route is blocked by the F-01 crash and F-02 activation gap**, so even a hand-played season cannot currently settle a hauled lot without an injected structure.

## Exact fixes

1. Land F-01/F-02 first, then wire ranked net revenue into the actual sale price (stage 2 fix) so destination choice produces a measurable cash difference.
2. Add an `elevator_matrix_year` driver/persona: plant a grain crop, dry to gate, rank destinations, book the top slot, haul/activate, settle with `inspect: true`, and assert in a regression test that seed 1's chosen buyer yields strictly more cash than the worst ranked buyer.
3. Add a profitability floor to that driver's band in `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` once external fixed-cost/yield calibration data is supplied; do not fabricate constants for the generic reference (this remains a still-open cross-persona item per `lat.md/agent-readiness`).
4. Pin a seed-1 elevator regression in `docs/reference/` that records the realized net price per destination, so "destination is cosmetic" cannot silently return.
