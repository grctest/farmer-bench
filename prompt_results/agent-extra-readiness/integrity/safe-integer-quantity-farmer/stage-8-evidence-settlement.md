# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year show invariants holding, or are fractional-kg
lots and t/cwt conversions recorded breaking it?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Invariant is enforced, not advisory | Yes | throws in hub; dispatcher rejects |
| Historical fractional-kg / t-cwt reports | Recorded in prompt | historical (not re-probed) |
| Converter rounding | Missing in raw converters | `units.ts:212-218` |
| Runtime 365-day probe | **Not performed** | no probe authorized |

## Per-stage trace

- **Tool/schema:** full surface.
- **Registration/availability:** standard ruleset.
- **Handler:** unit-aware buy/sell.
- **Engine mutation:** inventory.
- **Scheduler/Night caller:** Night settlement.
- **Persisted state/invariants:** hub.
- **Observation/alert:** unsafe-quantity error.
- **Ledger/NAV:** terminal NAV.
- **Source symbol:** `core/units.ts`, `engine/state/invariants.ts`.
- **Evidence class:** source-verified; historical for the fractional reports;
  **runtime not re-probed**.

## What works

An unsafe value cannot be silently stored; it is rejected.

## What is broken or missing

The lens asks for invariants to hold, not merely to fail fast. A fractional
conversion that aborts a legitimate transaction is a usability defect (F-SI-01),
and no runtime evidence was produced.

## How to fix

Round at conversion (F-SI-01), then run the authorized 365-day probe with
kilogram, tonne and hundredweight lots and record that no stored quantity is
fractional, negative or unsafe.
