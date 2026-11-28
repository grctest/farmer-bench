# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward continuity and punish unhandled outages?

## Design intent

The lens asks for committed seasonal evidence that outages and automation stops are consequential.

## What works (source-verified)

- Outage, fuel burn and automation skips are real mutations, so continuity can in principle be priced.

## What is broken / missing for an AI agent

- **F-02 (High):** `powerLens` (`lifecycle-drivers-environmental.ts:522`, id `:933-939`) is a 1-day availabilityFactor/NAV proxy; it never reports an outage, burns fuel or skips a rule. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`).
- Combined with F-01, campaign outages do not even cut power, so there is no committed scenario where an unhandled outage costs the farm.

## How to fix

Replace the proxy with a 365-day `storm_continuity` driver that reports a bounded outage, burns fuel, skips rules and compares NAV with a refuelled/responded arm.

## Previously-reported-now-fixed

None: the 1-day proxy and compound-outage findings still reproduce.
