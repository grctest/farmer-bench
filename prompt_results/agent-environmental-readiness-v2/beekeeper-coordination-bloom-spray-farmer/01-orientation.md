# Stage 1 - Orientation: spray windows, hive adjacency, standing

Verdict: **PARTIAL**.

## What works

- `get_apiary_quality` (`foundation.ts` 757-870) reports per-colony placement,
  siting hazard, drift exposure (`driftExposureForPlacement`, 860-866),
  buyer standing, health and withdrawal, and the observation apiary block
  publishes `driftGeometry` with placement, nearest target distance, exposure
  factor, basis and `manage_bees` as enabling tool (`observe-views.ts`
  3698-3748).
- Work-window status (smoke, lightning, trafficability) is readable and
  spray/harvest verdicts reason through `manage_work_windows`
  (`lat.md/weather.md#Work windows`).
- Community standing and neighbour distance are persisted:
  `nearestSensitiveNeighbour` (`community.ts` 945-963) filters by drift
  distance and sorts by distance then id, including beekeeper, water body,
  sensitive crop and town.
- Field spray warnings and label cuts are surfaced by the work-order label
  checker (`work-order-label-checks.ts` 150-200, 470-500).

## What is broken for an agent

- There is no readout of which colonies count as "foraging" for a spray, nor of
  the pollinator-notice coverage for a field. The agent has to infer it from
  `driftGeometry` and its own notice history.
- `get_bee_treatment_guard` (named in the prompt) is not a current symbol; the
  treatment guard is published through `manage_bees treat` refusals
  (`registry-livestock-bees-actions.ts` 586-609) and `get_apiary_quality`
  `miteDynamics.withdrawalUntilTick`. Symbol drift, not a missing capability.

## Fix

- Add `pollinatorNoticeActive` and `coloniesForaging` to the apiary/field
  readout so the coordination state is visible before a spray.
