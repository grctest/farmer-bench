# Findings and fixes — hive siting

Ranked by severity. Evidence class in brackets. Seed 42 / standard diversified
farm / 365 days; runtime not re-probed.

Enhancement pass: 4 confirmed · 0 corrected · 0 invalidated · 1 new.

## H1 [High] `manage_bees place` leaves a stale `siteKind`, so siting hazards do not apply to placed hives

- Evidence: source-verified. `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:216-223` (seam upserted only for briefing seam / plan target) vs `src/farmbench/engine/bees.ts:1100-1109` (system reads `seam.siteKind`).
- Why: the ApiaryState gets `placement`, but the daily hazard reads the seam. A hive placed at `stock_route`/`water_point`/`spray_adjacent` without a briefing is treated as safe. Reposition does it correctly (`registry-livestock-bees-actions.ts:1254`), so the bug is place-specific.
- Exact fix: in `manageBeesPlace`, always upsert the seam with the chosen site, e.g. build `targetSeam = { ...(briefing.seam ?? {}), colonyId, siteKind: site }` (mirroring reposition) and call `upsertApiarySeam` even when no briefing/plan exists.
- Positive regression: place at `stock_route`, advance one apiary tick, assert `sitingHazardFactor > 0` and a `HIVE_STOCK_HAZARD` notice.
- Negative regression: place at `yard`, advance, assert `sitingHazardFactor === 0` and no hazard notice.
- Re-verified: `registry-livestock-bees-actions.ts:216-223` still upserts only when `briefing.seam`/`seamFromPlan` exists; `:1250-1255, 1331` still stamps `siteKind` on reposition; `bees.ts:1100-1109` still reads `seam.siteKind` (source-verified).

## H2 [High] No 365-day siting profit lens

- Evidence: source-verified. `src/farmbench/engine/apiary-quality.ts:667-684` returns per-day values only; no projection tool in `quotesToolEntries` (`src/farmbench/tools/registry/quotes.ts:1180-1200`).
- Why: the agent can see instantaneous hazard but cannot decide whether relocation pays back over a season, so the economic loop is blind.
- Exact fix: add a read-only tool (e.g. `project_hive_siting`) that composes `assessHiveSiting`, `repositionCost`, expected nectar-season days and honey price into an expected net cents for staying vs relocating; keep it pure and state-derived.
- Positive regression: a stock-route site with a nearby neighbour projects a negative net for staying and a positive net for relocating to yard.
- Negative regression: a yard site projects zero relocation benefit.
- Re-verified: `apiary-quality.ts:667-684` is still the per-day assessment interface, and `quotesToolEntries` (`quotes.ts:1180-1200`) still ends at `assessHiveSitingTool` with no projection tool; no `project_*siting*` tool exists anywhere in `src/farmbench` (source-verified).

## M1 [Medium] `assess_hive_siting` reports the nearest field as `nearestSensitiveNeighbour` and defaults distance to 5 km

- Evidence: source-verified. `src/farmbench/tools/registry/quotes.ts:1150-1171`.
- Why: the field name implies the community sensitive neighbour (`src/farmbench/engine/community.ts:899`), and the 5 km default understates `hazardFactor`/`driftExposureFactor` (proximity floors at 0.2 anyway). The daily system uses the correct neighbour (`bees.ts:1101-1108`), so advisory and reality disagree.
- Exact fix: import `nearestSensitiveNeighbour` in `quotes.ts`, default `neighbourDistanceKm` to its `distanceKm` when the caller omits it, and return that neighbour (or `null`) under `nearestSensitiveNeighbour`.
- Positive regression: with a sensitive neighbour at 0.5 km, the tool returns that neighbour and `hazardFactor` near the maximum.
- Negative regression: with no neighbours, `neighbourDistanceKm` defaults to a neutral value and `nearestSensitiveNeighbour` is `null`.
- Re-verified: `quotes.ts:1150-1171` still defaults to 5 km, builds `neighbours` from `state.fields`, and returns `neighbours[0]`; `nearestSensitiveNeighbour` is at `community.ts:899-917` (source-verified).

## L1 [Low] Siting/drift factors are stale for one tick after a move

- Evidence: source-verified. `sitingHazardFactor`/`driftExposureFactor` are only written by the daily system (`src/farmbench/engine/bees.ts:1433-1434`); place/reposition do not clear them.
- Why: after relocating to a safe site the persisted readout still shows the old hazard until the next apiary tick, which can mislead a read-then-decide agent.
- Exact fix: clear `sitingHazardFactor`/`driftExposureFactor` (or recompute) in the place/reposition result state.
- Positive regression: reposition to yard, immediately read, expect factor 0.
- Negative regression: reposition remains priced and stress notice still emitted.
- Re-verified: the only writes of these fields in `src/farmbench` are `bees.ts:1433-1434`; neither `manageBeesPlace` nor `manageBeesReposition` touches them (source-verified).

## New findings (enhancement pass)

### NEW-01 [Medium] `driftExposureFactor` has three different producers

- Severity: Medium.
- Evidence class: source-verified.
- Where: `src/farmbench/engine/apiary-quality.ts:787`,
  `src/farmbench/engine/bees.ts:1434`,
  `src/farmbench/tools/registry/foundation.ts:838-841`
  (also `observe-views.ts:2726-2736`).
- Evidence: `assess_hive_siting` returns the proximity-based
  `siting.driftExposureFactor` (spray_adjacent only); the daily system persists
  `driftExposure` from `beeDriftExposureFactor` (spray-order geometry and
  weather, zero with no spray); the status readout displays a third value from
  `driftExposureForPlacement(entry.placement, nearestTargetDistanceKm)`
  (placement plus distance to the nearest bloom target). All three are named
  `driftExposureFactor`.
- Impact: a read-then-decide agent comparing the siting advisory, the
  observation and the persisted factor sees three incompatible numbers and
  cannot tell which one the drift roll actually uses.
- Fix: keep one authority for the persisted metric and give the others distinct
  names/basis labels (`driftExposureBasis: 'spray-order' | 'neighbour-proximity'
  | 'placement-distance'`), or make all three call one accessor.
- Regression: positive: for one colony/day the three readouts either agree or
  carry distinct basis labels; negative: the drift probability roll still uses
  the spray-order exposure and is unchanged for a fixed seed.

## Enhancement pass summary

| ID | Original | Disposition |
|---|---|---|
| H1 | High | Confirmed |
| H2 | High | Confirmed |
| M1 | Medium | Confirmed |
| L1 | Low | Confirmed |
| NEW-01 | — | New (Medium) |

Counts: 4 confirmed, 0 corrected, 0 invalidated, 1 new.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H1 | High | OPEN | `manageBeesPlace` still upserts the seam only when `briefing.seam`/`seamFromPlan` exists and omits `siteKind` (`registry-livestock-bees-actions.ts:216-223`); reposition stamps it (`:1250-1255`) and the daily system reads `seam.siteKind` (`bees.ts:1100-1109`). No register fix. |
| H2 | High | OPEN | `apiary-quality.ts:667-684` still returns per-day values only; no siting projection tool exists (`quotes.ts:1180-1200`, no `project_*siting*` symbol in `src/farmbench`). No register fix. |
| M1 | Medium | OPEN | `quotes.ts:1147-1174` still defaults `neighbourDistanceKm` to 5 and populates `nearestSensitiveNeighbour` from `state.fields`, not `nearestSensitiveNeighbour(state)` (`community.ts:899`). |
| L1 | Low | OPEN | `sitingHazardFactor`/`driftExposureFactor` are still written only by the daily system (`bees.ts:1433-1434`); place/reposition neither clear nor recompute them. |
| NEW-01 | Medium | OPEN | Three `driftExposureFactor` producers remain: `apiary-quality.ts:787` (assessment), `bees.ts:1434` (persisted spray-order), `foundation.ts:867` / `observe-views.ts:2730` (placement-distance). No shared accessor or basis label. |

Counts: 5 dispositioned - 0 fixed, 0 duplicate, 0 by-design, 0 deferred, 5 open, 0 needs-runtime.
<!-- closure-pass:end -->
