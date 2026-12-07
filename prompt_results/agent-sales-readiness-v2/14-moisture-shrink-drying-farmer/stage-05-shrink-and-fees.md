# Stage 5 - Shrink and fees

Trace `elevatorScaleShrink` and `elevatorDryingFeeCents` into the settlement
ticket and net cash.

## Trace

In `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`):

1. The catalog grain profile supplies `elevator_drying_gate_pct`,
   `elevator_drying_fee_cents_per_bu_per_point` and
   `elevator_shrink_pct_per_moisture_point` (`:459-465`).
2. A lot above the severe gate returns `ELEVATOR_REJECTED` with
   `enablingTool: 'manage_storage'` (`:482-506`).
3. `elevatorDryingFeeCents(quantityBu, moisture, dryingGate, feeRate)` (`:520-533`)
   and `elevatorScaleShrink(...)` (`:534-552`) are computed from the lot's
   moisture, not from any caller argument.
4. `paidQuantity` is the shrink-adjusted bushels (`:555-564`).
5. `sellSpotLot` prices `paidQuantity * settlementPrice` and subtracts the
   drying fee (`markets.ts:950-954`); the ledger debits proceeds, debits
   `storage` for the fee, and credits `crop_sales` for gross (`:965-997`), so
   cash falls by exactly the fee.

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Rate source | catalog grain profile | markets-tool-sell-spot.ts:459-465 | source-verified |
| Severe reject | `ELEVATOR_REJECTED` | markets-tool-sell-spot.ts:482-506 | source-verified |
| Drying fee | `elevatorDryingFeeCents` | elevator.ts:209; markets-tool-sell-spot.ts:525 | source-verified |
| Shrink | `elevatorScaleShrink` | elevator.ts:251; markets-tool-sell-spot.ts:539 | source-verified |
| Paid quantity | shrink applied | markets-tool-sell-spot.ts:555-564 | source-verified |
| Cash | gross = paidQty*price, less fee | markets.ts:950-954 | source-verified |
| Ledger | storage debit, cash effect | markets.ts:983-997 | source-verified |

## Assessment

Shrink and drying are live on the spot path and correctly reduce cash. The
shrink is applied as fewer paid bushels, not as a ticket deduction.
