# Verification

## Fixed evidence setup

- Seed 42; current ruleset; opening scenario "standard diversified farm"; 365 days.
- Runtime: **not re-probed** (no dispatcher probe, no model provider, no `bun test`).

## What was verified

- `pollinatorAllowed` and `driftOffTarget` exist, are enforced in the application-constraints gate (`src/farmbench/engine/application-constraints.ts:531`, `:618`, `:1495`, `:1550`), and are exported publicly.
- `spray_adjacent` placement produces the smallest standoff (90 m) and the highest drift exposure (`src/farmbench/engine/bees.ts:187-191`, `:1115-1164`).
- Drift health loss and siting hazard reduce colony health and nectar (`bees.ts:1150`, `:1218-1258`).
- `beekeeperFallout` docks standing and fee only when uncoordinated (`src/farmbench/engine/apiary-quality.ts:1009-1026`; callers `bees.ts:1151`, `:1622`).
- `notifyPollinators` persists a notice and `pollinatorNoticeActive` is consumed nightly (`src/farmbench/engine/sprayer-hygiene.ts:775-883`).
- `beeHazardYieldFactor` is called with booleans only (`src/farmbench/engine/crop-completion-harvest.ts:1090-1099`).
- `certificationLowDriftTicketRecorded` uses `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15` (`src/farmbench/engine/certifications.ts:303-329`).

## What was not verified

- Realized 365-day profitability at seed 42 for coordinated vs careless policies.
- The actual frequency of drift draws and standing hits in a season.

## rg / grep queries used

- `export function pollinatorAllowed|export function driftOffTarget|export function beekeeperFallout|export function beeHazardYieldFactor|export function notifyPollinators|POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`.
- `beeHazardYieldFactor|pollinatorAllowed|driftOffTarget|notifyPollinators|beekeeperFallout`.
- `pollinatorNoticeActive`.

## Evidence summary

| Class | Used |
|---|---|
| source-verified | Yes (all findings) |
| committed-artifact | apiary catalog |
| runtime-probed | None |
| historical | None |
