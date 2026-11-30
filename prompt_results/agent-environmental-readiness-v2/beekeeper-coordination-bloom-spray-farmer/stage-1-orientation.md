# Stage 1 — Orientation (beekeeper-coordination-bloom-spray farmer)

**Purpose.** Can the agent see spray windows, pollinator restrictions, hive adjacency and standing?

## What works

`get_bee_treatment_guard`/`get_apiary_quality` expose colony health, mite/withdrawal and buyer standing (`tools/livestock/bees.ts:64-88`; `foundation.ts:609-663`). `ApiaryObservation` publishes `sitingHazardFactor`, `driftExposureFactor`, `inBloom`, `forageIndex` (`observe.ts:1005-1046`; `observe-views.ts:2035-2040`). `workWindow` assessments and smoke/lightning alerts are published (`observe-views.ts:1196-1260`, `work-windows.ts:247-282`). Pollinator restrictions are in the product label catalog (`application-constraints.ts:497-580`, `bloomRestricted: true` entries) and enforced by `assessApplication`. Community standing is visible via neighbour/reputation tools (`community.ts`, `reputation.ts`). `source-verified`; `lat.md/compliance-trade.md#Application label checks` and `lat.md/community-welfare.md#Community standing`.

## What is broken / missing

**OPEN F36-04 (LOW) — notice prerequisite undiscoverable without a registered sprayer.** `notifyPollinators` (`sprayer-hygiene.ts:520-528`) returns `NOT_FOUND` when `hygieneFor(state)` is undefined; the agent must first register a sprayer via `manage_sprayer`, and no enabling hint is emitted on the `NOT_FOUND` path. `source-verified`.

## How to fix

Return `enablingTool: 'manage_sprayer action=register'` on the `NOT_FOUND` branch (and/or auto-register on first `notify` call), and surface the prerequisite in `get_bee_spray_status`/observation.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Spray windows/restrictions visible; notice prerequisite hard to discover. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `certificationLowDriftTicketRecorded`, `PESTICIDE_STORAGE_CENTS_PER_L`. Leading caveat: [Medium] the bee-hazard yield factor is still a flat boolean and notice protection is field-wide.
