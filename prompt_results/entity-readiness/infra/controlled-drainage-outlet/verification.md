# Verification — controlled drainage outlet (infrastructure asset entity)

## What was verified

Every material claim in this pack is labelled with one evidence class: **source-verified** (read from current `src/` and the prescribed docs), **committed-artifact** (a checked-in schema/constant/catalog row), **runtime-probed** (an executed run), or **historical** (an earlier audit or changelog statement). Labels appear beside each trace row in the five stage documents.

This is a **source-only** audit: no `bun test`, no full check chain and no live model provider were run. The fixed-seed public-dispatcher probe was **skipped** by operator instruction, so runtime behavior was **not re-probed** and no runtime success is claimed anywhere. Source-derived arithmetic proves two defects and one divergence, but cannot prove a dispatcher path succeeds or that a controlled outlet is economically worthwhile.

## Recorded persona parameters (not executed)

| Parameter | Value | Notes |
|---|---|---|
| Fixed seed | `cdo-audit-20261218` | Chosen for this audit; recorded only, never dispatched. |
| Ruleset | `standard` difficulty, `SPATIAL_DEFAULTS` = 1 m cells, zones and grid enabled | `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS:82-86`, `#difficulty` default at `:207`. |
| Opening scenario | Tile installed via `install_tile` on a non-frozen field; managed crop stand; controlled outlet set before a wet night; free-outlet and tile-free arms as static counterfactuals | No opening state was materialized or run. |
| Horizon | One 365-day / 1,460-tick crop year plus one year boundary | Used only for durability reasoning (`CD-YEAR-SETDAY`). |

## Source and corpus inspected

Prescribed design corpus (non-test Markdown directly under `lat.md/`, plus root docs), read source-first before any prior report: `land-water.md` (Drainage, Water operations, Water rights, Farm utilities), `crops.md` (#Soil, #Yield and harvest), `spatial-internals.md` (cell kernels, grid IO), the implementation-map docs `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, plus `README.md` and `CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not used to establish current status.

Pack-specific source inspected (all **source-verified**):

- `src/farmbench/engine/water-operations.ts` — `setDrainageOutlet` (727-764), `setDrainageBlocked` (767-790), `controlledDrainageRetention` (794-807), `advanceWaterOpsNight`, `waterOpsAlerts`.
- `src/farmbench/engine/tile-drainage.ts` — `outletControlFactor` (8-18), `setOutletBlocked` (171-177), `effectiveDrainageCoefficientMmPerDay` (185-203), `tileDrainageForSoilWater` (230-246), `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `tileReopensField`, `tileBlowoutProbability`, `drainageNightEffects`.
- `src/farmbench/engine/soil.ts` — `updateSoilWithFlux` (521-599), `nitrateLeachingKgHa`, `isTrafficable`, `soilTrafficabilityReason`.
- `src/farmbench/engine/agronomy-field-weather.ts` — `settleFieldWeatherAndSoil` (159-339) including tile blowout, retention flux and nightly drainage notice.
- `src/farmbench/engine/agronomy.ts` — trafficability write (1458-1467), `physicalQualityRaw` (1814-1849).
- `src/farmbench/engine/work-windows.ts` — `assessWorkWindow`, `workWindowGate`, `TRAFFICABILITY` code and `install_tile` enabling tool.
- `src/farmbench/engine/automation.ts` — `advanceDrainageNight` (328-399), `runNightAutomations` (547-557); `src/farmbench/engine/scheduler/index.ts:2309`.
- `src/farmbench/engine/infrastructure-service.ts` — `fieldInfrastructureServiceFactor`, `drainageAssetServiceFactor`, `applyInfrastructureServiceDerates`, `infrastructureFieldGate`.
- `src/farmbench/engine/calibrated-weather.ts` — `majorFloodTrafficabilityDays` (477-479), `majorFloodDurationTicks`; `src/farmbench/engine/events.ts:369`.
- `src/farmbench/engine/scoring.ts` — `computeNav` (1032-1038) and `navCore`.
- `src/farmbench/engine/observe-views.ts` — `drainageRetentionReadout` (761-775), drainage projection (3606-3678), work-window rows; `src/farmbench/engine/state/invariants-extra.ts#assertDrainageState` (2249-2309).
- `src/farmbench/tools/registry/water-operations.ts` — `waterOpsToolEntries`, `outlet`/`block`/`unblock`/`status` cases.
- `src/farmbench/tools/registry/infrastructure.ts` — `get_drainage_status`, `repair_tile`; `src/farmbench/tools/registry/field-work.ts#install_tile` (1379-1470); `src/farmbench/tools/registry/observability.ts#get_drainage_risk` (2449-2517).
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY` (844-905), `isAgentAdmitted`, `availableToolsForState` (1053-1088), ordered tool imports; `src/farmbench/engine/active-domains.ts#hasDomain/#activeDomains`; `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs`; `src/farmbench/tools/input-schema-fallbacks.json` (`manage_water_ops` keys).

Committed artifacts consulted where a checked-in value was quoted: `src/farmbench/tools/input-schema-fallbacks.json` (`manage_water_ops`, `install_tile` key sets). No golden hash or reference-year artifact was regenerated or relied upon for a runtime claim.

## Probes

None. No dispatcher probe was authorized, and the operator forbade tests, so every dynamic path is marked **not re-probed**. Source inspection proves registration, wiring and arithmetic; it does not prove that a seeded dispatcher path succeeds.

## Limits

- The defect `CD-ENGINE-BLOCK-NOWRITE` and the divergence `CD-RETENTION-DIVERGENCE` are proved by direct source reads; their absence from the public tool path (for the former) is also source-derived, not runtime-probed.
- Economic conclusions are bounded: the physics channels are live, but no paired controlled-vs-free seed was run, so no yield, NAV or work-window delta is claimed. F-D2 / `CD-NO-COMPARISON` remains open.
- `computeNav` has no dedicated outlet bucket; value reaches NAV indirectly through inventory/growing crops and soil-quality overlays. Source-verified, not measured.
- Prior reports in this folder were treated as historical leads only; today's `src/` governs every stage verdict and finding.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, schemas, handlers, engine mutations, tick/Night callers, observation projections, ledger postings, invariants, arithmetic divergences |
| committed-artifact | checked-in `input-schema-fallbacks.json` key sets for `manage_water_ops` and `install_tile` |
| runtime-probed | nothing in this pack |
| historical | earlier audit IDs F-D1/F-D2 and the prior stage verdicts, in *Resolved since prior audit* |

Back to the [pack index](README.md).
