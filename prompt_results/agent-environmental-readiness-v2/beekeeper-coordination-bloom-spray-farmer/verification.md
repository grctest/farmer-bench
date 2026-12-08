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

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified, no runtime):

- F36-01: `beeHazardYieldFactor` still boolean-only, constant 0.88 (`crop-quality.ts:2036-2042`);
  caller passes booleans (`crop-completion-harvest.ts:1090-1099`).
- F36-02: contract path still `hivesAdjacent: true` (`bees.ts:1622-1626`).
- F36-03: `notifyPollinators` validates the field only and stores `apiaryId` verbatim
  (`sprayer-hygiene.ts:783-796`).
- F36-04: `pollinatorNoticeActive` matches field and date, never `apiaryId`
  (`sprayer-hygiene.ts:867-883`).
- F36-05: `bloomSpray` still ORs field flowering with `inNectarSeason` (`bees.ts:1153-1156`).
- NEW-01: `coloniesForaging` is global apiary presence (`work-order-label-checks.ts:175`, `:486`),
  consumed by `pollinatorAllowed` (`application-constraints.ts:448-456`).

Not re-verified: realized 365-day profitability and drift draw frequency (runtime not re-probed;
fixed setup would be seed 42, current ruleset, "standard diversified farm", 365 days).

Queries used: `requiredHivesPerAcre`; `coloniesForaging`; `pollinationForageWeather` (earlier
report's cross-check not needed here); `beeHazardYieldFactor|pollinatorAllowed|driftOffTarget|notifyPollinators|beekeeperFallout`;
`pollinatorNoticeActive`.

Evidence classes: 6 source-verified (5 confirmed, 1 new); committed-artifact apiary catalog;
0 runtime-probed; 0 historical.
