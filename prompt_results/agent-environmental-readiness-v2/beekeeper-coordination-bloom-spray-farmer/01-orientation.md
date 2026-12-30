# 01 — Orientation

`get_apiary_quality`, `get_bee_treatment_guard`, observation alerts; can the agent see spray windows, pollinator restrictions, hive adjacency and standing?

## What the design says (doc-derived)

- `lat.md/compliance-trade.md` states the spray-label readout is strict and that `buildObservation` publishes `strict: true` on it, derived from `checkApplicationLabel`; product labels carry a pollinator restriction.
- `lat.md/community-welfare.md` says neighbour standing is 0–100 (start 50), `nearestSensitiveNeighbour` targets the affected neighbour, and a drift complaint docks standing.
- `lat.md/precision-agronomy.md` says pest pressure and treatment decisions surface as observation alerts with enabling tools.

## What is exposed today (source-verified + runtime-probed)

- `get_observation` (`src/farmbench/engine/observe.ts#buildObservation`, `observe-views.ts#projectApiaryBlocks`) publishes a per-colony `apiary[]` block with `driftGeometry` (`placement`, `nearestTargetDistanceKm`, `exposureFactor`, `windMs`, `windDirectionDeg`), `nectarWindow`, `forageIndex`, `forageGates`, `bloomCalendar`, `holdCountdown`, `taintReadout`.
- `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts#apiaryQuality`, line 832) returns per-colony `placement`, `driftExposureFactor` (static placement geometry), `inBloom`, `forageIndex`, `sitingHazardFactor`, `healthPct`, `population`, honey grade, buyer standing and split blockers.
- `get_bee_treatment_guard` (`src/farmbench/tools/livestock/bees.ts`) returns mite load, honey on the hive, treatment withdrawal state, `honeySaleBlocked`, and `enablingTool`. With no honey-bearing colony and no `colonyId` it returns `NOT_FOUND` with `enablingTool: 'manage_bees action:establish'`.
- `get_community` (`src/farmbench/tools/registry/community.ts`) publishes neighbour standing bands and complaint counts (including the `neighbour-apiary` beekeeper).
- `get_spray_stop_status` (`src/farmbench/tools/registry/observability.ts:2976`) publishes the work-window verdict, resistance trajectory, stop-rule breach and `enablingTool`. It does **not** publish pollinator status, hive adjacency, or the nearest sensitive neighbour.

## What is broken or missing for an AI agent

1. **[High] The strict label preview is dead.** `buildObservation` builds `labelGateInputs` at `src/farmbench/engine/observe.ts:617` and includes it in `buildObservationTail` (line 946), but the destructure at lines 5595–5622 and the final observation never include it. Probe: `get_observation` has no `labelGateInputs` key. Even if published, the preview hard-codes `bloomActive: false` / `coloniesForaging: false` (lines 584–585) and reads only `state.fields[0]` with a default product, so it could never surface a `POLLINATOR` block.
2. **[High] No pre-spray pollinator warning or alert.** The only bloom-spray alert, `crop:bloom_drift` (`src/farmbench/engine/observe-alerts.ts:1880`), fires only when a completed `spray_field` order already has `status === 'complete'` and an insecticide was used. The field-card `pollination.bloomSprayHiveRisk` also requires `sprayedAtBloom`, which is computed from the same completed orders (`observe-alerts.ts:3901`). Observation is therefore post-hoc on exactly the hazard the agent needs to avoid.
3. **[Medium] `get_apiary_quality` does not publish live exposure or notice state.** `driftExposureFactor` is `driftExposureForPlacement(placement, nearestTargetDistanceKm)` (static geometry), not the tick's `driftExposure`; the readout has no `wind`, active spray orders, or `pollinatorNoticeActive`. After a successful `manage_sprayer action=notify`, observation and `get_apiary_quality` do not report that a notice is active.
4. **[Medium] `assess_hive_siting` rejects every argument at the dispatcher.** The tool (`src/farmbench/tools/registry/quotes.ts:1222`) has a handler accepting `siteKind`/`neighbourDistanceKm`, but `input-schema-fallbacks.json` has no entry for it and the tool has no explicit `inputSchema`. Probe: `{}` returns `OK`; `{siteKind: 'spray_adjacent'}` returns `VALIDATION_ERROR: must NOT have additional properties`.
5. **[Low] `get_bee_spray_status` is a ghost.** It appears in `src/farmbench/tools/input-schema-fallbacks.json` but no registered tool exists; `invokeTool` returns `UNKNOWN_TOOL`.

## Enabling tools present at orientation

| Need | Tool surfaced | Notes |
|---|---|---|
| Colony/hive state | `get_observation`, `get_apiary_quality`, `manage_bees action=inspect` | Yes |
| Hive placement / adjacency | `manage_bees action=place/reposition`, `assess_hive_siting` | `assess_hive_siting` args unreachable |
| Spray legality | `get_spray_stop_status` | No pollinator field |
| Drift risk | `get_drift_risk`, observation `driftGeometry` | Yes |
| Standing | `get_community` | Yes |
| Notice action | `manage_sprayer action=notify` | Returns `NOT_FOUND` until a sprayer is registered |

## Evidence

- `source-verified`: `observe.ts` (`buildObservation`, `labelGateInputs`), `observe-views.ts` (`projectApiaryBlocks`), `observe-alerts.ts` (bloom alert, field pollination card), `foundation.ts#apiaryQuality`, `observability.ts#get_spray_stop_status`, `quotes.ts#assessHiveSitingTool`, `bees.ts#get_bee_treatment_guard`.
- `runtime-probed` (seed 1): observation has `apiary` + `driftGeometry`; `labelGateInputs` absent; `assess_hive_siting` arg rejection; `get_bee_spray_status` `UNKNOWN_TOOL`; `get_bee_treatment_guard` `NOT_FOUND` + enabling tool.

## Fix

- Add `labelGateInputs` (or a per-field equivalent) into the observation return, derive `bloomActive`/`coloniesForaging` from the field's live stand and live colonies, and iterate over each field's labelled product rather than `fields[0]`.
- Add a pre-spray alert when a field is flowering, live colonies exist, and no notice is active, with `enablingTool: 'manage_sprayer'` (or `spray_field` in strict runs).
- Publish `pollinatorNoticeActive`, its remaining days and live `driftExposure` on `get_apiary_quality` and the `apiary[]` observation block.
- Give `assess_hive_siting` a schema for `siteKind`, `neighbourDistanceKm`, `distanceKm`; remove or implement the `get_bee_spray_status` fallback key.
