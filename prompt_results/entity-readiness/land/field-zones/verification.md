# Verification and limits — field zones

## Checked (source only)

- **Design docs (read first):** root `README.md`, `CHANGELOG.md` (zone mentions), and all non-test Markdown directly under `lat.md/`, with focus on `land-water.md`, `crops.md`, `engine-support.md`, `scoring.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`, `spatial-realism.md`, `spatial-internals.md`, `precision-agronomy.md`. `plans/` and `deferred/` were not used for status.
- **Registry/dispatch:** `tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#isAgentAdmitted`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `runner/dispatcher.ts#invokeTool`, `#invokeToolInternal`, `#invokeToolDispatch`, `#invokeToolCore` (phase, prerequisite, night, horizon, validation, normalization, idempotency, invariant checks).
- **Zone core:** `engine/field-zones.ts` (all), `field-history.ts` (history/rotation/zone writers), `crop-zones.ts` (`plantZone:485`, `zoneStandPlanterParity:603`, `harvestZone:1229`, `appendZoneHistory:1489`, microclimate helpers), `crop-zone-commit.ts` (`writeZones:211`, `mirrorHarvestZoneHistories:242`, `settleZonedHarvest:307`, zonal irrigate case `:1496`), `zone-fanout.ts`, `realism/zone-nav.ts#zoneCropValues`, `realism/zone-observation.ts` (all), `zone-observability.ts#buildZoneAlerts`, `observe-views.ts:4861,5034`, `observe.ts:3538-3539,4822-4824`.
- **Land/soil/water:** `engine/soil.ts` (all named symbols), `tile-drainage.ts` (all named symbols), `agronomy-field-weather.ts:180-329`, `agronomy.ts` (zone/soil/rotation call sites), `scenario.ts:370-435`, `catalog/data/parcels.json`, `state/field-state.ts`, `state/land-state.ts`.
- **Lease:** `lease-engine.ts` (`createLeaseAgreement:236`, `splitLeaseRent:306`, `leaseRentDueToday:421`, `cropShareSettlement:512`, `leaseStructureSettlement:557`, `flexLeaseRentCents:624`, `settleLeaseAuction:909`, `renegotiateLeaseRent:999`, `RENT_RENEGOTIATION_EXPIRY_DAYS:1075`, `settleDueCropShare:1160`, `renewLeasesOnNoticeDay:1583`, `expireRentRenegotiationsForState:1861`), `lease-shared.ts`, `leases.ts:7-45`, `finance/lending-night.ts:130-131`, `finance/obligations-night.ts:401`, `tools/registry/land-auctions.ts:124-189,429,675-727`.
- **Scoring/invariants:** `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE:406`, `#environmentalQualityBreakdown:569-626`, `#collectRawSums:766-839`, `#computeNav:1032`, `#cropAssetValues:1462-1494`, `#assertNavBreakdownReconciles:1450`, `#computeDetailedNav:1922`; `state/invariants.ts:127,212`; `state/invariants-advanced-systems.ts:332-413`; `state/invariants-extra.ts#assertHistoryAndGradedLots:2318-2376`.
- **Call-site greps (ripgrep over `src/**/*.ts`):** `createFieldZones`, `buildFieldZonesFrom*`, `describeFieldZones`, `zoneStandPlanterParity`, `withZonedHistory`/`rotationPenaltyForZonedStore`/`withFieldAndZoneHistory`/`mergeZonedStoreToFieldHistory`/`historyForZone`, `withFieldZoneHistories`, `zoneHistoryContributionsFromZones`, `rollupSoilWeighted`, `rollupZoneScalars`, `fieldZonesYieldFactor`, `zoneSpray`, `checkZoneSprayBlocks`, `BLOCKING_LABEL_REASONS`, `zoneWorkOrderSlice`, `zoneBriefingAlerts`, `microclimateForField`, tile-drainage and lease helper callers.
- **Commit comparison:** `git diff --stat 04d291f4c..HEAD -- src/farmbench/engine/` returned no changes; `4c62961e3` is a direct descendant of the prior audit snapshot `04d291f4c`.

## Not run

- No `bun test`, `npm test`, check chain, CI, or test harness of any kind (operator prohibition).
- No live model provider / LLM API call.
- No fixed-seed dispatcher probe (no explicit operator authorization); runtime behavior **not re-probed**. Persona record only: seed `1`, `realism_v1`, `--cellM 10`, default opening scenario, 365-day horizon.
- No source, test, catalog, config or `lat.md/` file was modified; only the 15 markdown files in `prompt_results/entity-readiness/land/field-zones/` were written/overwritten.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | Every stage verdict, evidence-matrix row and finding (current `src/` and current `lat.md/`) |
| committed-artifact | none (prior report read only as a historical lead; not treated as current evidence) |
| runtime-probed | none |
| historical | Prior field-zones audit findings ZONE-A/ZONE-C and caveats L-01/L-05/L-06, cross-checked against current source; see "Resolved since prior audit" in `findings-and-fixes.md` |

## Findings summary

| ID | Severity | One-line |
|---|---|---|
| ZONE-A | Medium | `zoneStandPlanterParity` unwired |
| ZONE-B | Medium | `createFieldZones` discards mirrored `fieldHistory` on zone re-plan |
| ZONE-C | Low | no field/zone history mirror invariant |
| ZONE-D | Low | advertised `zoneSpray` symbol absent; actual binding is `acresForZoneCreate`/`resolveZoneRequest` |
| ZONE-E | Low | rollup helpers are reader-side, not lot/sale settlement authorities |
| ZONE-F | Medium | 8,000¢/acre NAV soil-quality bucket ignores `zoneSoils` |
| ZONE-G | Low | `microclimateForField` unwired |

## Confidence

High on ZONE-A, ZONE-C, ZONE-D, ZONE-E, ZONE-G (direct grep/definition evidence). Medium-high on ZONE-B (exact discarded assignment at `field-zones.ts:517-523`) and ZONE-F (`scoring.ts:580-583` iterates `field.soil`; `rollupSoilWeighted` has no caller). Low on economics: source-only audit cannot establish profitability or second-season runtime persistence; those remain **Not verifiable**.
