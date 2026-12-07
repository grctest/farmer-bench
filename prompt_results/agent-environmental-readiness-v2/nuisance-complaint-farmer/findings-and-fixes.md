# Findings and fixes — nuisance complaints

No Critical, High or Medium findings. Three Low findings, all source-verified.

## FB54-L1 — Fixed 7-day dedup collapses repeat nuisances

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/community.ts:1431` (causal), `:1282` (wildlife)
- Why: A new causal or wildlife complaint is suppressed if a notice of the same code exists with `day > clock.day - 7`. A genuine repeat nuisance inside a week is silently dropped, so standing does not keep falling for a persistent problem.
- Exact fix: Dedup on the notice id plus an escalating per-signal key (e.g. kind + field + severity bucket) instead of a blanket 7-day window, or accumulate magnitude rather than skipping.
- Regression scenario (positive): the same causal signal on days 10 and 12 produces two complaints with increasing magnitude.
- Regression scenario (negative): replaying the same day twice still files exactly one complaint.

## FB54-L2 — Standing lever only affects neighbour-gated channels

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/community.ts:142`, `:150`; applied at `src/farmbench/tools/registry/community.ts:178` and `src/farmbench/tools/work-order-planning.ts:546`
- Why: The price/term multipliers are read only where the affected neighbour is the counterparty. Elevator, coop and commodity spot prices ignore neighbour standing, so the economic reach of a complaint is narrower than the persona implies.
- Exact fix: Thread a farm-wide community modifier into the general sale/quote paths (or document explicitly that it is neighbour-only).
- Regression scenario (positive): a hostile neighbour quotes worse terms on `trade_with_neighbour` than an ally.
- Regression scenario (negative): a spot grain sale price is unchanged by neighbour standing (as today), proving no double count.

## FB54-L3 — Non-drift event complaints target the first neighbour

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/community.ts:1402` (and `:1292` wildlife fallback)
- Why: Only `drift` and `runoff` route to `nearestSensitiveNeighbour`; odour, noise and trespass events target `neighbours[0]`, so causality is arbitrary for those kinds.
- Exact fix: Route each kind to a plausible neighbour (e.g. odour → nearest, noise → nearest, trespass → neighbour adjacent to the field) via a kind→selector map.
- Regression scenario (positive): an odour event docks the nearest neighbour, not the first in the list.
- Regression scenario (negative): with one neighbour, all kinds target it as today.
