# Stage 1 - Orientation

Does `buildObservation` surface lot grade, buyer bids and any discount schedule
before a sale?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Saleable lots | grade, quality and per-lot net quote in the sales slice | `src/farmbench/engine/observe-views.ts:855-960` |
| Grade discount applied to the preview | `canonicalGradeDiscountRate` | `src/farmbench/engine/observe-views.ts:874-883`, `src/farmbench/engine/elevator.ts:344-347` |
| Buyer terms | standing band, blacklist, multiplier in the marketing slice | `src/farmbench/engine/observe-views.ts:1568-1600` |
| Market prices | spot bids via `get_market_prices` | `src/farmbench/tools/registry/observe.ts:886-900` |
| Discount schedule | canonical table is engine data; `get_quality_schedule`-style reads exist in the quotes registry | `src/farmbench/engine/grade-discounts.ts:21-70`, `lat.md/tools.md` |
| Design intent | buyers/bids/sale events published to the agent | `lat.md/events-markets.md`, `lat.md/crops.md` |

## Trace

The observation's sales slice exposes each lot's grade and a net quote that already includes the canonical grade rate and the elevator standing multiplier, so the agent can compare the haircut against the bid before selling. Buyer standing and blacklist entries are in the same slice.

## What works

- Grade, haircut and buyer terms are visible pre-sale.

## What is missing

- The slice shows the applied rate but not the full grade ladder; the agent must call another tool to see what other grades would pay.

## Fix

Include the canonical ladder (grade -> rate) once in the marketing slice.

## Evidence class

source-verified.
