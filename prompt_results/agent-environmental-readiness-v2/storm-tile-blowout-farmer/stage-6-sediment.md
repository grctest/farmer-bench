# Stage 6 - Sediment: are erosion losses settled with real consequences?

## What works (source-verified)

- `waterwaySedimentLossKgHa` prices sediment from rain, slope, waterway fraction and condition,
  capped at 5,000 kg/ha (`src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa`), and
  `waterwaySedimentLossForField` routes the conveyance share so a maintained waterway loses less
  (`#waterwaySedimentLossForField`).
- The agronomy tick adds the waterway term to the erosion rate for managed fields and, at Night,
  debits the soil through `applyErosionSoilDebit` (organic matter, nitrate N, P, K) with the
  persisted `erosionLossKgHa` written back to the field
  (`src/farmbench/engine/agronomy.ts#createAgronomySystem`,
  `src/farmbench/engine/soil.ts#applyErosionSoilDebit`). The crop stand also accrues
  `soilLostKgHa`, so the loss is visible.
- `get_erosion_status` exposes season soil loss, P/K runoff and waterway sediment to the agent.
- A paired lens prices the soil side: `soilLens('storm-tile-blowout-farmer', 'soil.N/P/K',
  FERTILE, DEPLETED, ['drained', 'blown-out'])`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## What is broken or missing

- **Sediment only settles on tiled fields.** The waterway term is computed only when
  `drainage?.tileInstalled === true`; a field with a configured waterway and no tile never pays
  waterway sediment loss, so erosion is tied to an unrelated drainage investment.
- **Unit mismatch.** `waterwaySedimentLossKgHa` is computed from the same day's runoff (a daily
  quantity) but is added to an annual erosion rate and then divided by 365 before settling
  (`nightlySoilLossKgHa = erosionLossKgHa / 365`), understating (or mis-scaling) the waterway
  contribution by roughly two orders of magnitude.
- The settled magnitude is tiny in practice: `lossFraction = min(0.002,
  nightlySoilLossKgHa / 100_000)`, so the nutrient debit is a small fraction of a percent per
  night unless the loss is extreme.
- The waterway condition that drives the loss can never be maintained or restored (Stage 4), so
  the curve only degrades.

## How to fix

1. Settle waterway sediment whenever a waterway fraction exists, independent of `tileInstalled`.
2. Use one time basis: either treat the waterway loss as annual (use annual runoff) or settle it
   directly as a daily loss without dividing by 365.
3. Publish the settled kg/ha and nutrient debit so an agent can see the consequence.
4. Add waterway maintenance (Stage 4).
