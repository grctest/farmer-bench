# Stage 6 - Lot value cap

Does `settledLotPriceCents` keep a booked lot value as a cost basis that can only reduce,
never exceed, the graded engine quote?

- Probe command (intended): `bun run farmbench smoke --seed 1`, sell a florist_c lot whose
  booked `valueCents` is far above the graded quote and compare payable with the quote.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` :474-710, especially
  :674-700 (settled value branch) and :702-709 (market-grade branch).
- `src/farmbench/engine/flower-enterprise.ts:541-557` (book value prorated by take).

## Verdict: works

- When a lot value resolves to a per-unit figure, the payable is
  `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` (:690) unless the value
  factor is explicitly state-derived (:682-689). A caller cannot set either side.
- A zero/unsellable quote cannot be lifted by a booked value: the unsellable guard
  (:597-613) refuses before the value branch.
- The flower-demand settlement computes book value per taken bunch
  (`valueCents / lot.quantity * take`) and hands it to the same authority, so a premium
  book value cannot outrun the graded quote.
- Grade-adjusted market price is the floor for the direct channel and the specialty path.

No defect found in this stage.

Findings: none.
