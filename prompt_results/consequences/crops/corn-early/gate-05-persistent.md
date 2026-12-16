# Gate 5 — Persistent (corn_early)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` survives the Day-365 rollover (clock rollover only; no code clears `cropStand`), and an existing stand blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- Seedbank, compaction, pathogen pressure, lot grade/moisture and debts persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `corn_early` (nor `corn`) entry, so an unharvested hybrid writes no carry-over marker and the successor gets fitness 1. The "horizon marker into next year" expectation is unmet.

Evidence: source-verified.
