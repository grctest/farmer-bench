# Stage 6 - NAV aggregation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/scoring.ts#collectRawSums` (766), structures bucket (790-796), `#structureNavBasisCents` (431), `#structureWriteDownCents` (440).

## What works

- The structures bucket sums `structureNavBasisCents` (full-condition basis when stamped) plus registered infrastructure and manure facilities, and `structureWriteDownCents` applies exactly one condition write-down so the net equals the recorded condition-scaled resale.
- That value is realizable: `sell_structure` prices the same condition-scaled resale and converts it to cash. The structures bucket is therefore not a paper NAV.
- On the forced basis structures are haircut at 0.5, so the sale is still better than liquidation for a healthy structure.

## What is broken

No aggregation defect. The `sell_structure` book-credit issue from stage 2 affects the ledger, not this bucket.

## Fix

None here.
