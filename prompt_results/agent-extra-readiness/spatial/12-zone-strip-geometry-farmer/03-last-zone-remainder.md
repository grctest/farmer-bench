# Stage 3 — Last-zone remainder

Question: does the final zone take the leftover rows so no cell is dropped or duplicated?

## What works

- **source-verified** `usableRows` is fully allocated: the floors plus the largest-remainder loop consume exactly `usableRows` rows (`grid-tick.ts:599-614`), and the running `row` cursor advances by each allocation so strips tile `[0, usableRows)` without gaps or overlaps (`:615-625`).
- **source-verified** a dropped/duplicated cell would require a negative or missing allocation; the remainder loop breaks when `remainder <= 0`, and allocations only increase.

## Gaps

- The prompt's framing ("the final zone takes the leftover rows") is not what the code does: the remainder goes to the zones with the largest fractional parts, which may not be the last zone. This is a deliberate, fairer rule, but the documented expectation differs from the implementation.

## Fix

- Update the docs to state largest-remainder distribution (or change the code if last-zone remainder was intended).

## Evidence

source-verified.
