# Stage 6 — Fidelity split

## Question

Confirm these slices are empty in standard and standard observations are unchanged.

## Intended contract (docs)

`README.md#Rulesets`: "standard runs are bit-identical with or without the realism code present: absent zone/grid/cohort keys are legacy-identical by contract." `lat.md/architecture.md#Rulesets and comparability`: standard uses whole-field/herd behavior with legacy-identical hashes; realism adds zones/grid/cohort detail. `lat.md/design-decisions.md#Realism behind data presence`: "Standard runs never allocate realism structures, so standard hashes stay legacy-identical." `lat.md/state-model.md#Core and extensions`: absent extended keys are canonically omitted. `realism/zone-observation.ts:1-8` declares everything there "empty in standard."

## What works

- A `standard` seed-1 run has no `field.zones` and no `field.gridRef`; a `realism_v1` seed-1 run has `F-001` with `Z-01` and a `gridRef` (`cellM: 1`, `200 × 809` cells). Probe confirmed exactly this.
- `zoneBriefingAlerts(standardState)` → `[]`, `criticalWakeAlerts(standardState)` → `[]`, `buildZoneAlerts(standardState)` → `0`. The standard observation contains **0** ids matching `ZONE_|PEN_|WITHDRAWAL`.
- The additive-read test passed: `canonicalHash(buildObservation(standardState))` equals `canonicalHash(buildObservation(strippedStandardState))` where `zones`, `gridRef`, `zoneSoils`, `managementZones`, `cohorts`, `individuals`, and `runConfig` were deleted from a deep clone (`6f4f0771…` for both). Presence of realism code does not change a standard observation built from the same state.
- Two standard runs built back-to-back from seed 1 produce identical state hashes (`7952f8bec1…`) and identical observations (`1ac449a0…`) when no session is created between them.

## What is broken or missing for an AI agent

- **`createSession` mutates standard state and breaks the byte-identical guarantee in practice.** `src/farmbench/runner/dispatcher.ts#createSession:366-377` writes `extendedSystems.marketRhythm = { appliedReports: [] }` directly into `run.state` when absent. Probe: `canonicalHash(state)` changed `7952f8… → fb1aed…` and `canonicalHash(buildObservation(state))` changed `1ac449… → 6f4f07…` solely from calling `createSession(run)`. Every real agent path goes through `createSession`, so **standard observations are not byte-identical between a raw `createRun` state and the session-backed state the agent actually drives**. This contradicts both `README.md#Rulesets` and `lat.md/design-decisions.md#Immutable state` (`facade.ts#snapshot caches by state identity`). F2 in findings.
- **Zone alerts are also absent from a live realism season.** A 365-day realism_v1 run with no agent actions produced `zoneAlertObs = 0` across 37 sampled observations, `ZONE_COMPLETE = ZONE_STRESS = PEN_HEALTH = WITHDRAWAL = 0`, and `workOrders = 0` at year end (stage 8). The realism-only slice is structurally present (`F-001:Z-01` survives all 1460 ticks) but never *observable* unless the agent injects action or stress.
- **No tool or observation exposes the ruleset/fidelity split to the agent.** Neither `get_observation` nor the zone tools report `rulesetId` or "realism active"; an agent cannot tell from its tool surface why `get_zone_detail` returns a zone in one run and `ZONE_NOT_FOUND` in another.

## Fix

1. Make `createSession` derive session defaults without mutating `run.state` (clone the state before adding `marketRhythm`, or move the default into a read-time fallback), then add a regression test that `canonicalHash(run.state)` is unchanged across `createSession`. (F2)
2. Add a `rulesetId`/`fidelity` line to `buildObservation` so the agent can interpret empty zone reads.
3. Emit at least one realism-derived zone signal in a normal year (stage 2 fix) so the split is observable, not just structural.

## Evidence citations

`README.md:13-14`; `lat.md/architecture.md#Rulesets and comparability:21-25`; `lat.md/design-decisions.md#Realism behind data presence:31-35`; `src/farmbench/runner/dispatcher.ts#createSession:366-377`; `src/farmbench/engine/observe.ts#buildObservation:935`; `--seed 1` probe fields: `std field zones`, `std zoneBriefingAlerts`, `std obs hash A/B`, `std obs hash stripped`, `YEAR realism_v1 … zoneAlertObs=0`.
