# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward good neighbourship and punish complaints?

## Design intent

`lat.md/validity.md` defines priced counterfactual evidence for a community seam.

## What works (source-verified + committed-artifact)

- `runner/lifecycle-drivers-environmental.ts:1025-1027` registers `neighbourLens('nuisance-complaint-farmer', 'neighbour standing', 95, 15, ['good-neighbour','complaint'])`, and NAV includes a standing Cents term, so careful-vs-control evidence prices standing.

## What is broken / missing for an AI agent

- Because the price lever is narrow (stage 6) and the multiplier mild, the published standing delta overstates the cash consequence of good neighbourship. No lens covers the price/term path at elevators or contracts.

## How to fix

Keep the standing lens; add a cash/NAV lens that routes complaints through the generic outlet once standing is applied farm-wide.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Complaints carry standing consequences; price-lever scope (Low) limits the profit edge.
