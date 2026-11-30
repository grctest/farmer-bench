# Stage 4 — Diversified versus concentrated exposure

Spreading fields must change correlated flood/dry risk before settlement.

## What works
The field-level path genuinely differentiates nearby fields by distance (`weather.ts:762-799`), so a diversified footprint is physically meaningful in standard runs.

## What is broken or missing for an agent
The agent cannot read the cell centroid, distance, correlation or precip factor from any tool before exposure is locked. `quotes.ts:904` uses the correlation helper only for contract pricing, and the runtime tool inventory confirms no `get_field_weather`. Without those fields, diversification is a reasoning exercise, not an agent-visible decision.

## Fix
Publish `convectiveCellXM`, `convectiveCellYM`, `distanceKm`, `correlation` and `precipFactor` on the field observation and add `get_field_weather`.

## Evidence
[S] source-verified, [R] runtime-probed (tool inventory); `findings-and-fixes.md#F3`.

## Renewal (current source)

Stage remains not agent-observable: no `get_field_weather` tool and no `correlation`/`distanceKm`/cell-centroid fields in `buildObservation`, so diversification cannot be evaluated before settlement. This is finding F2; the underlying field-level correlation itself is live.
