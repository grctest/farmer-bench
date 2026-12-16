# Gate 5 — Persistent (sunflower)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` survives Day-365 rollover (clock-only rollover; no `cropStand` clearing) and blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- Sclerotinia pathogen pressure persists in rotation history (last four seasons, `refinedRotationQualityFactor`), seedbank persists, lot moisture/grade and debts persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `sunflower` entry, so an unharvested sunflower year writes no carry-over marker and the successor's fitness factor is 1.

Evidence: source-verified.
