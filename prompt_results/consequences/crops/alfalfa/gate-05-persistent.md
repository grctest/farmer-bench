# Gate 5 — Persistent (alfalfa)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` and its stand age survive Day-365 rollover (clock-only rollover; no `cropStand` clearing), so a multi-year perennial stand persists and continues to decay toward the 0.65 floor.
- Missed-cut history, rotation legacy, bale state and receivables persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `alfalfa` entry, so an unharvested cutting/year writes no carry-over marker and the successor's fitness is 1.

Evidence: source-verified.
