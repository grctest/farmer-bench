# Stage 4 — Drying recovery

The prompt asks whether drying restores grade and therefore price. The wiring is real: `grainGradeAfterDrying` is called by both the drying engine and the storage tools and writes a regraded `lot.grade`, so drying is not advisory. The limitation is that the helper only converts `high moisture` to a numbered grade — it cannot recover a grade that aged down from US No.1 to US No.3 or feed — so "drying recovers sale price" holds only for the wet-at-harvest case, not for the storage-aged case that this persona centers on.

## What works

- `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts:798-807`) regrades `high moisture` to `US No.2` at ≤15% moisture, `US No.3` at ≤18%, and otherwise keeps the label; any other grade passes through unchanged. Given `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) of 12% for `high moisture`, 2% for US No.2 and 5% for US No.3, removing water lifts the grade-adjusted quote by up to ~10 percentage points.
- The helper has live production callers in both layers:
  - Engine: `dryGrainLot` at `drying.ts:220-254` (grade at `:247`) and `aerateGrainLot` at `:586-677` (grade at `:656`).
  - Public tools: `manage_storage action=dry_batch|dry` at `tools/registry/storage.ts:425-638` (grade at `:467,478-481,548,608`) and `action=aerate` at `:640-660`.
- Drying is a real cash-and-state mutation: `dryGrainLot` reprices `valueCents` at the pre-dry unit price on the reduced bushel quantity (`drying.ts:240-248`), the storage tool posts a drying-fee ledger entry against cash (`storage.ts:483-499`), and the regraded lot is written into `state.inventory` (`:610-621`). The seed-1 probe confirmed `manage_storage` is exposed in the morning tool set with `lotId`, `targetMoisturePct`, `bushels`, `action` schema keys.
- The elevator itself enforces drying: `sell_spot` returns `ELEVATOR_REJECTED` with `enablingTool: 'manage_storage', action: 'dry_batch'` when moisture exceeds the severe gate (`tools/registry/markets.ts:352-374`), so the agent is directed to the recovery tool. [[lat.md/marketing-channels#Elevator and freight]]

## What is broken or missing for an AI agent

- **Aged grades are not recoverable.** `grainGradeAfterDrying` returns the input grade unchanged unless it is exactly `high moisture` (`crop-quality.ts:802`). A lot downgraded to `US No.3` or `feed` by nightly aging (Stage 3) keeps that grade after drying; the persona's "drying should recover sale price" cannot reverse storage aging, only wet-at-harvest docking.
- **No grade-outcome preview.** `manage_storage` default estimate returns drying cost, shrink, moisture and fuel but **no** projected grade (`storage.ts:996-1019`); the agent only sees the new grade after it pays for the batch (`:603-609`). There is no `gradeAfterDrying` field in the estimate data.
- **Drying can lower total cash.** Because `valueCents` is recomputed as pre-dry unit price × shrink-reduced bushels (`drying.ts:240-248`, `storage.ts:471-482`), a dry-down reduces book value; the recovery only materializes if the grade discount drop (12%→2%) exceeds the shrink. No tool exposes this net comparison.
- Aeration regrades grade via moisture (`drying.ts:656`) but charges only a fan cost and does not change `valueCents`, so it can upgrade the price floor without a value write-down; the two drying paths are economically inconsistent and neither is documented in `[[lat.md/crops#Crop quality and rotation memory]]`.

## How to fix

- Extend `grainGradeAfterDrying` (or add `grainGradeAfterReconditioning`) so drying a lot whose grade fell from aging can recover one step toward its harvest grade, bounded by a published storability/damage rule — not only the `high moisture` case. Keep IP/malting designations protected.
- Add `gradeBefore`, `gradeAfter`, `priceBeforeCents`, `priceAfterCents` to `manage_storage` estimate data by calling `qualityAdjustedPriceCents` on both grades, so the agent can decide before paying.
- Make aeration and hot drying use the same value repricing rule, and document both in [[lat.md/crops]] with a `@lat` code reference.

## Evidence

Source-verified: `crop-quality.ts:798-807`; `market-sale-paths.ts:22-37`; `drying.ts:220-254,240-248,586-677,656,163-198`; `storage.ts:425-638,467,478-481,548,608,483-499,610-621,996-1019`; `tools/registry/markets.ts:352-374`; `tools/registry/observe.ts:333-356`. Probe: seed-1 tool surface exposed `manage_storage` with drying arguments; no wet grain lot existed to dry on day 1, see folder README.
