# Stage 7 — Profit

Question: does a fixed-seed 365-day year punish pushing through mud and reward patience?

## Design intent

The lens asks for committed seasonal evidence that trafficability decisions change work completion, fuel, repairs and NAV.

## What works (source-verified)

- Pauses, wear and fuel are real mutations, so a patience-vs-force comparison is mechanically possible.

## What is broken / missing for an AI agent

- **F-01 (High):** `fieldLens` (`lifecycle-drivers-environmental.ts:425-439`, id `:965-971`) is a 1-day compaction/condition proxy; no scheduler/soil/wear step. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`).
- No committed artifact compares completed work, fuel, repairs, downtime and NAV between respect-pause and forced-work arms.

## How to fix

Add a 365-day `trafficability` driver with a forced-work arm (priced override) and a respect-pause arm, comparing the full cost basis.

## Previously-reported-now-fixed

None: the 1-day proxy finding still reproduces.
