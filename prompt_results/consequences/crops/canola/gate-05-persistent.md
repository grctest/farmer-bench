# Gate 5 — Persistent (canola)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` survives Day-365 rollover (clock-only rollover; no `cropStand` clearing) and blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- Pathogen pressure (rotation interval 2), seedbank, lot moisture/grade and debts persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `canola` entry, so an unharvested canola year writes no carry-over marker and the successor's fitness factor is 1.

Evidence: source-verified.
