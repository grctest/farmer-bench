# Gate 5 — Persistent (barley)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` survives Day-365 rollover (clock-only rollover; no `cropStand` clearing) and blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- Rotation pressure, stubble/straw residue, hot-bin state, malting-grade loss and receivables persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `barley` entry, so an unharvested barley year writes no carry-over marker and the successor's `unharvestedCarryoverFitnessFactor` is 1.

Evidence: source-verified.
