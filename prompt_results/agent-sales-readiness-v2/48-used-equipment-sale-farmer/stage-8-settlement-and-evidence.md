# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash/NAV, or is the mechanic cosmetic?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Cash + gain/loss + removal | tools/registry/machinery.ts:1495-1576 | source-verified | Real in source |
| NAV bucket | scoring.ts:575 | source-verified | Real in source |
| Scripted driver sale | `runner/lifecycle-drivers.ts:1055` invokes `sell_machine` | source-verified | Driver usage exists |
| 365-day landing | not re-probed | not re-probed | Unverifiable here |

## Trace

Source and an in-repo driver call site show the sale is exercised and settles. The brief forbids running the harness, so no seed-42 numbers were produced.

## Agent view

- **Works:** the mechanic is not cosmetic in source.
- **Broken:** runtime magnitude unverified.
- **Fix:** run an authorised seed-42 probe buying, repairing and selling one machine, diffing cash, equipment, other_income/equipment_disposal_loss and NAV.
