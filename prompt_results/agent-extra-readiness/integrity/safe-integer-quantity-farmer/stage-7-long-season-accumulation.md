# Stage 7 — Long-season accumulation

Does a fixed-seed year of accumulated conversions avoid fractional or unsafe
values?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Additions assert overflow | Yes where used | `money.ts#addSafeIntegers` `44-53` |
| Ledger totals asserted every posting | Yes | `ledger.ts:198-199` |
| Hub checks each commit | Yes | `dispatcher.ts:1520` |
| Runtime 365-day accumulation | **Not performed** | no probe authorized |

## Per-stage trace

- **Tool/schema:** full surface.
- **Registration/availability:** standard ruleset.
- **Handler:** repeated buys/sells/conversions.
- **Engine mutation:** inventory and money.
- **Scheduler/Night caller:** Night settlement.
- **Persisted state/invariants:** hub each commit.
- **Observation/alert:** first unsafe value throws.
- **Ledger/NAV:** terminal NAV.
- **Source symbol:** `core/money.ts`, `engine/state/invariants.ts`.
- **Evidence class:** source-verified; runtime not re-probed.

## What works

Because the hub runs at every tool commit, an unsafe accumulated value cannot
persist across calls; it fails at the first commit that produces it.

## What is broken or missing

No runtime accumulation evidence; and a fractional conversion would fail the
whole commit rather than round (F-SI-01).

## How to fix

See F-SI-01.
