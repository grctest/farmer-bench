# Stage 5 - Mass-balance reconciliation

Applied N minus uptake, export and losses versus the measured pool.

## What works

- `updateSoilWithFlux` calls `assertNutrientMassBalance` on every update
  (`src/farmbench/engine/soil.ts:652`), which fails closed on any N/P/K
  residual above 1e-6 kg/ha (`soil.ts:1114-1132`).
  `source-verified` - the prompt's "assertion is now called inside" note is
  confirmed.
- `nutrientMassBalance` reconciles applied, uptake and losses for all three
  nutrients and includes active organic N on both sides so mineralization
  transfers cancel (`soil.ts:1000-1065`). `source-verified`.
- The N process ledger accumulates mineralized, denitrified and leached totals
  with a tick key so a repeated tick is not double-counted
  (`soil.ts:1067-1112`), and the observation publishes the season totals
  (`observability.ts:2721-2730`). `source-verified`.

## Gaps

- Conservation is enforced per call, but the book is not reconcilable by the
  agent end to end: the readout shows one daily-rate estimate
  (`get_nitrogen_balance`), the ledger shows four-times-larger season totals
  from the same rates, and applied N from fertiliser orders is only visible as
  a pool change. There is no published equation tying opening pool + applied -
  uptake - losses to the closing pool.
- The observation's leaching estimate uses `effectiveDrainageCoefficientMmPerDay`
  (a full day) while the tick leaches on actual quarter-day drainage
  (`observability.ts:2706-2720` versus `soil.ts:605-610`), so the displayed
  leaching cannot equal the ledger's.
- Non-nitrate pools are published by `get_nutrient_status`
  (`observability.ts:2639-2644`), but the `nutrientMassBalance` N residual
  treats `nitrogenKgHa` and `activeOrganicNitrogenKgHa` together, so the tool
  cannot show which pool absorbed a discrepancy.

## Agent consequence

The engine cannot silently drain a pool - the assertion would throw - but the
agent cannot audit the N budget it is shown. Reconciliation is internal, not
agent-facing.
