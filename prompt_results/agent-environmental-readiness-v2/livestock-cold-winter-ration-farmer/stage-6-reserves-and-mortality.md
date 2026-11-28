# Stage 6 — Reserves and mortality: cover days and cold-driven losses

Purpose: verify raised cold demand consumes reserves and settles losses. **Verdict: settlement real; sentinel presentation incomplete.**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality`:57.

## Source verification

- `reserveCoverageDays` and `dailyMortality` in `livestock-reserves.ts` compute cover and losses; `reserveQualityReport` reports `feedDaysRemaining`/`waterDaysRemaining` via `roundDays` (`:344-345`) `[source-verified]`.
- `UNBOUNDED_DAYS_SENTINEL = 999` exists (`:350`) but is not flagged by `reserveQualityReport` (L6) `[source-verified]`.
- The tick consumes reserves under cold demand (`livestock-tick.ts:991-1046`) `[source-verified]`.

## What works

Cold-driven demand genuinely depletes feed/water reserves and mortality settles when cover runs out; the report flags frozen water and short coverage.

## What is broken or missing for an AI agent

- **L6:** unbounded cover is rendered as 999 without an `unbounded` flag, which an agent could misread `[source-verified]`.

## How to fix

Emit the sentinel with `unbounded: true`. See `findings-and-fixes.md` L6.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
