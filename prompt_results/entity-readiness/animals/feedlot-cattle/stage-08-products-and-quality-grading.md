# Stage 8 — Products and quality grading (feedlot)

Intent: graded carcass at 210¢/lb; price driven by live weight and grade at sale; no caller override.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| 210¢/lb | source-verified | `products/livestock.json` `graded-carcass` 210 cents/lb. |
| Grade from state | runtime-probed + source-verified | `beefCarcassGrade:209-243` uses weight, ration completeness, health and disease; probe finished→`prime`, grass-only→`standard`; live via `beefCarcassGradeForHerd:246` in `markets.ts:1239`. |
| Price by graded lb | source-verified | catalog price + persisted grade; price aliases ignored (`markets.ts:114-116`). |
| Gate | source-verified | `livestockSaleGate:274+` at both outlets. |

## Works / gaps
A higher-grade carcass visibly earns more than a lower-grade one at the same weight (grade ladder + discounts). No seeded cash comparison run.

## Fix / regression
Add a seeded two-pen probe comparing cash for prime vs standard at equal weight. +: prime > standard cash; −: caller grade label ignored.
