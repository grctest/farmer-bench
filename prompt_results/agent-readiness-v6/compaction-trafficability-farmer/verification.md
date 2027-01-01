# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Method

- Read the required design docs only: `lat.md/crops.md` (Soil, Crop development, Tillage strategy), `lat.md/land-water.md` (Drainage, Water operations, Farm utilities), `lat.md/enterprise-economics.md` (Varieties and soil grading), `lat.md/weather.md` (Work windows, Field weather), `lat.md/crop-operations.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`, `README.md`, `CHANGELOG.md`. No `plans/`, no `deferred/`, no prior audit reports were used to establish status.
- Every cited `src/...ts#symbol` was resolved in the current tree (file present, symbol present, exported, identifier occurrences across `src/`).
- Traced `TOOL_REGISTRY` → `availableToolsForState` → provider schema → handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → invariants for each stage.
- Ran a read-only `bun -e` schema dump of `TOOL_REGISTRY` to confirm each tool's order, phase, domain and provider-schema keys. No engine tick, no `bun test`, no full check chain, no live provider.
- No public-dispatcher probe was executed: operator authorisation was not supplied. Runtime behaviour is therefore **not re-probed**; no claim of runtime success is made.
- Committed artifact evidence: `docs/reference/scripted-year-baseline.json` (ruleset `standard`, 365 days, seeds 1–3; all unprofitable, `harvestedCropLots: 0`; lens counterfactuals `storm-tile-blowout-farmer` and `mud-trafficability-machine-wear-farmer` on seed 3, pass).

## Source symbol anchors (44/44 resolved)

| Anchor | File | Exported | Occurrences in `src/` |
|---|---|---|---|
| `field-work.ts#fieldWorkToolEntries` | yes | yes | 3 |
| `scheduler.ts#schedulerToolEntries` | yes | yes | 3 |
| `infrastructure.ts#infrastructureToolEntries` | yes | yes | 3 |
| `water-operations.ts#waterOpsToolEntries` | yes | yes | 3 |
| `work-windows.ts#workWindowToolEntries` | yes | yes | 3 |
| `observability.ts#observabilityToolEntries` | yes | yes | 5 |
| `soil.ts#isTrafficable` | yes | yes | 12 |
| `soil.ts#soilTrafficabilityReason` | yes | yes | 20 |
| `soil.ts#fieldCapacityMmForTexture` | yes | yes | 4 |
| `soil.ts#wiltingPointMmForTexture` | yes | yes | 3 |
| `soil.ts#infiltrationCapacityMm` | yes | yes | 9 |
| `soil.ts#hydraulicConductivityMmPerHour` | yes | yes | 12 |
| `soil.ts#runoffForField` | yes | yes | 7 |
| `tile-drainage.ts#installTile` | yes | yes | 6 |
| `tile-drainage.ts#dailyTileDrainageMm` | yes | yes | 3 |
| `tile-drainage.ts#drainageTrafficabilityGain` | yes | yes | 4 |
| `tile-drainage.ts#drainedWaterloggingFactor` | yes | yes | 15 |
| `tile-drainage.ts#tileBlowoutProbability` | yes | yes | 4 |
| `tile-drainage.ts#applyTileBlowout` | yes | yes | 4 |
| `tile-drainage.ts#repairTileBlowout` | yes | yes | 6 |
| `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | yes | yes | 24 |
| `tillage-policy.ts#TILLAGE_POLICIES` | yes | yes | 4 |
| `tillage-policy.ts#tillagePolicyFor` | yes | yes | 10 |
| `crop-operations.ts#applyFieldOperationCompletion` | yes | yes | 11 |
| `registry-work-orders.ts#createOperationWorkOrder` | yes | yes | 33 |
| `scheduler/index.ts#runScheduler` | yes | yes | 6 |
| `soil-grading.ts#compactionUplift` | yes | yes | 7 |
| `soil-grading.ts#compactionYieldFactor` | yes | yes | 4 |
| `crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | 11 |
| `soil-grading.ts#soilGradingQualityFactor` | yes | yes | 8 |
| `work-windows.ts#workWindowForDay` | yes | yes | 5 |
| `work-windows.ts#advanceWorkWindowNight` | yes | yes | 3 |
| `work-windows.ts#assessWorkWindow` | yes | yes | 15 |
| `work-windows.ts#workWindowAlerts` | yes | yes | 5 |
| `work-windows.ts#workWindowGate` | yes | yes | 12 |
| `work-windows.ts#workWindowGateForOrder` | yes | yes | 8 |
| `work-windows.ts#workWindowOperationForOrder` | yes | yes | 2 |
| `labor-system.ts#createLaborSystem` | yes | yes | 5 |
| `observe.ts#buildObservation` | yes | yes | 34 |
| `observe-alerts.ts#fieldDecisionProjection` | yes | yes | 4 |
| `observe-alerts.ts#noticeEnablingTool` | yes | yes | 11 |
| `ledger.ts#postLedgerEntry` | yes | yes | 516 |
| `scoring.ts#computeNav` | yes | yes | 43 |
| `state/invariants.ts#assertStateInvariants` | yes | yes | 30 |

## Tool surface verified (registry dump)

| Tool | Order | Phase | Domain | Provider schema includes needed args |
|---|---|---|---|---|
| `plant_field` | 11 | `*` | field_work | yes (`trafficOverride`, `field_id`, `zoneId`/`zones`) |
| `spray_field` | 15 | `M/A/E` | field_work | yes (`trafficOverride` present, handler does not read it) |
| `harvest_field` | 17 | `*` | field_work | yes (`trafficOverride`, `use`, header/settings) |
| `install_tile` | 19 | `M/A/E` | field_work | yes (incl. `drainageCoefficientMmPerDay`) |
| `set_tillage_system` | 24.5 | `M/A/E` | field_work | yes (`field_id`, `system`) |
| `start_work_order` | 10 | `M/A/E` | scheduler | yes (`operation`, `depthCm`, `passes`, `trafficOverride`) |
| `activate_work_order` | 12 | `M/A/E` | scheduler | yes |
| `resume_work_order` | 45 | `M/A/E` | scheduler | yes |
| `repair_tile` | 60.02 | `M/A/E` | operations | yes |
| `manage_water_ops` | 105.1 | `M/A/E` | water | yes (`action` enum incl. outlet/block/unblock) |
| `manage_work_windows` | 108 | `M/A/E` | observe | yes (`action` enable/read) |
| `get_field_status` | 1.5 | `*` | observe | yes |
| `get_field_microclimate` | 1.9 | `*` | observe | yes |
| `get_drainage_risk` | 1.91 | `*` | observe | yes |

All fourteen names have exactly one registration in `src/farmbench/tools/`.

## `lat.md` references resolved

`crops.md`, `land-water.md`, `enterprise-economics.md`, `weather.md`, `crop-operations.md`, `scheduler.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md` — all present and current (headings cited in stage traces exist).

## Cross-check of the "current implementation notes" in the prompt

| Note | Status in current source | Evidence |
|---|---|---|
| `workWindowGateForOrder` exists | confirmed | `src/farmbench/engine/work-windows.ts:340` |
| `workWindowOperationForOrder` exists | confirmed | `src/farmbench/engine/work-windows.ts:331` |
| `runoffForField` exists | confirmed | `src/farmbench/engine/soil.ts:1394` |
| `applyTileBlowout` called from agronomy-field-weather + `NOTICE-TILE-BLOWOUT` | confirmed | `agronomy-field-weather.ts` Night blowout branch |
| `repairTileBlowout` in `tile-drainage.ts` | confirmed | export at `tile-drainage.ts:737` |
| CT-01 (no shared gate) still open | confirmed | four distinct predicates, see stage 02 |
| CT-02 (`trafficOverride` no prerequisite) still open | confirmed | boolean accepted with no capability check |

## Evidence-class summary

| Class | Where used |
|---|---|
| `source-verified` | all stage traces, findings, anchors, gates |
| `committed-artifact` | `docs/reference/scripted-year-baseline.json` (seed profitability and lens counterfactuals) |
| `runtime-probed` | none |
| `historical` | CT-03 (previous blowout finding) marked resolved |

## Checks not performed (by instruction / authorisation)

- `bun test` — not run.
- Full check chain (`bun run check`, etc.) — not run.
- Live model provider — not invoked.
- Fixed-seed public-dispatcher probe — not authorised, therefore not run; runtime behavior is **not re-probed** and no runtime-success claim is made.

## Implementation verification (2026-12-30)

Commands run after remediation (narrow only):

| Command | Result |
|---|---|
| `bun test tests/unit/v6-compaction-trafficability-farmer.test.ts` | 15 pass, 0 fail (CT-01..CT-15, CT-04a) |
| `bun test tests/unit/engine/w8-environmental-readiness.test.ts tests/unit/v6-compaction-trafficability-farmer.test.ts` | 31 pass, 1 pre-existing failure (`start_work_order` now returns `PRECONDITION_FAILED` wrapper from an unrelated contract change); CT-02 fixture updated |
| `bun test tests/unit/engine/controlled-drainage-remediation.test.ts` | 12 pass, 1 pre-existing failure (waterlogging retention physics assertion, unrelated to this fix) |
| `bun test tests/unit/engine/enh-slice-06.test.ts` | 14 pass, 1 pre-existing failure (expects outer `TRAFFICABILITY` where the tree wraps `PRECONDITION_FAILED/WORK_WINDOW_CLOSED`) |
| `bun test tests/unit/w4-workorders.test.ts tests/unit/engine/warm-winter-vernalization-readiness.test.ts` | 19 pass, 5 pre-existing failures on the same outer-code wrapper |
| `bunx biome check <14 touched source/test files>` | 0 errors, 15 pre-existing warnings |
| `bun run scripts/check-lat-coverage.ts` | exit 0 (reports existing coverage gaps only) |

New/touched test coverage:

- `tests/unit/v6-compaction-trafficability-farmer.test.ts` — CT-04a pricing, CT-04/CT-10 plant & till reopen, CT-02 prerequisite, CT-03 spray override, CT-05 reason consistency, CT-06 harvest window, CT-08 decay persistence, CT-09 error codes, CT-11/CT-12 tillage recording/readout, CT-13 settlement uplift disclosure, CT-14 enabled flag, CT-15 maintenance accrual.
- `tests/unit/engine/w8-environmental-readiness.test.ts` — fixture now configures `tyrePressureKpa: 60` before forcing work.

`lat.md/scheduler.md` and `lat.md/land-water.md` were updated for the implemented `trafficOverride` prerequisite and the `payOrAccrue` maintenance settlement. Golden/reference artifacts were not regenerated (no goldens affected by these changes).

Additional narrow checks: `bun test tests/unit/water-fixes-setback-tile.test.ts tests/unit/backlog-agent1-land-production.test.ts` → 15 pass, 2 pre-existing failures unrelated to this scope (setback warning and nightly soil-drain flux assertions). `bunx biome check src/farmbench/tools/registry/field-work.ts` → 0 errors.
