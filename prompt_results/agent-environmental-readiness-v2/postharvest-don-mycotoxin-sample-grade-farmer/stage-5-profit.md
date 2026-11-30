# Stage 5 — Profit

Purpose: check dockage reaches cash once and a cool bin wins. **Verdict: partial — finding H1**

## Design intent

`lat.md/marketing-channels.md#Elevator and freight` and `lat.md/scoring.md`. [committed-artifact]

## Source verification

- `market-sale-paths.ts:205-265` `settledLotPriceCents` applies the grade via `qualityAdjustedPriceCents`.
- `markets-tool-sell-spot.ts:537` passes `mycotoxinSuspect ? 'sample' : lot.grade` (H1).
- `elevator.ts:871` ticket uses the canonical grade discount table; `scoring.ts:757` NAV.

## Runtime probe

- For the oats probe, tool reports grade `sample` but cash uses `US No. 1`. [runtime-probed]

## What works

When the suspect flag fires the dockage is real and single-posted; cool/dry holding lowers the index deterministically.

## What is broken or missing for an AI agent

Profile-sensitive lots can be under-docked at spot (H1) and no paired lens (L3).

## How to fix

Use `effectiveGradeForLot` for pricing (H1) and add the lens (L3).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Settlement via buildSettlementTicket (:874) is live; profile-free spot pricing (High) and no lens (Low) remain open.
