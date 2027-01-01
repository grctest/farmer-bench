# Verification

Source-first re-verification on 2026-12-29 against the current `src/` and
`lat.md/` tree. No runtime probe was run; no `bun test` or check chain was run.

## Method

- Read the required `lat.md/` design docs (`land-water`, `crops`,
  `crop-operations`, `spatial-realism`, `spatial-internals`, `scheduler`,
  `finance`, `finance-night`, `scoring`, `invariants`, `tool-domains`,
  `tool-catalog`, `tool-plumbing`, `lat`, `provenance-integrity`), root
  `README.md` and `CHANGELOG.md` before reading source. `plans/` and
  `deferred/` were not read.
- Read current source at the named owners, then followed each handler through
  the dispatcher, engine mutation, scheduler/Night, observation, ledger/scoring
  and invariants.
- Three read-only, pure evaluations were made to confirm schema/validation and
  id behaviour without running a simulation or dispatcher probe:
  `exportToolSchemas`, `validateToolArgs` for `record_farm_plan`/`plant_field`/
  `record_crop_plan`, and `recordCropPlan` invoked directly on a minimal
  in-memory state to check plan-id minting. These are grouped under
  **source-verified** (source-derived), not runtime-probed.
- Evidence classes used: **source-verified** (all claims here),
  **committed-artifact** (not relied on), **runtime-probed** (none),
  **historical** (prior reports used as leads only).

Baseline recorded for every evidence item: seed `1` (declared, not run), ruleset
`realism_v1`, opening scenario `standard`, horizon 365 days.

## Registry and dispatcher parity (source-verified)

| Tool | Registry entries | providerVisibleTools | exportToolSchemas | Domain | Phase | Notes |
|---|---|---|---|---|---|---|
| `get_field_status` | 1 | 1 | 1 | `observe` | `*` | paging ≤25 + `nextCursor` |
| `get_zone_detail` | 1 | 1 | 1 | `observe` | `*` | requires `zoneId` |
| `get_crop_guide` | 1 | 1 | 1 | `observe` | `*` | no rotation interval table |
| `get_observation` | 1 | 1 | 1 | `observe` | `*` | `v6.rotation.enablingTool='check_rotation'` |
| `record_crop_plan` | 1 | 1 | 1 | `field_work` | `M/A/E` | no `amend` in exported schema; handler ignores it |
| `get_field_budget` | 1 | 1 | 1 | `field_work` | `*` | not marked `readOnly` |
| `set_tillage_system` | 1 | 1 | 1 | `field_work` | `M/A/E` | no pending-order guard |
| `record_farm_plan` | 1 | 1 | 1 | `finance` | `M/A/E` | `amend` in exported schema and forwarded |
| `plant_field` | 1 | 1 | 1 | `field_work` | `*` | closed hand-written schema has no `rotationPolicy`/`strict` |
| `harvest_field` | 1 | 1 | 1 | `field_work` | `*` | hand-written harvest settings schema |

No duplicate or shadow registry entry exists for any named planning or field
tool (`TOOL_REGISTRY.filter(name === …).length === 1` for all ten).

## Schema / validation findings (source-derived, pure evaluation)

- `plant_field` with `{rotationPolicy:'strict'}` or `{strict:true}` or
  `{strictPolicy:true}` → `validateToolArgs` returns `ok:false` with
  `must NOT have additional properties` (closed `schemaWithExtraArgs` surface).
  The strict acceptance gate is therefore unreachable from the provider (R-01).
- `record_crop_plan` with `{amend:true}` → `validateToolArgs` returns `ok:true`
  (accepted by the wide domain validation schema) but the handler never reads
  it; the exported provider schema omits `amend` (R-09).
- `record_crop_plan` exported schema uses snake-only identities
  (`field_id`, `crop_id`, `crop`) with no `fieldId`/`cropId` (R-13).
- `record_farm_plan` exported schema contains `amend`; validation accepts it.

## Plan-id collision (direct pure evaluation of `recordCropPlan`)

```
A plan      → CROPPLAN-0-1
B plan      → CROPPLAN-0-2
A amend     → CROPPLAN-0-3  (supersedes CROPPLAN-0-1; stored: [0-2, 0-3])
B amend     → CROPPLAN-0-3  (supersedes CROPPLAN-0-2; stored ids: [0-3, 0-3])
single field, filings 1..3 → CROPPLAN-0-1, CROPPLAN-0-2, CROPPLAN-0-2
                              (third filing supersedes itself)
```

`assertCropAnimalCareState` (invariants-extra.ts:518) rejects duplicate plan
ids, so the second sequence returns `VALIDATION_ERROR`/`INVARIANT_VIOLATION`
from the dispatcher (R-02).

## Source symbol anchors

All anchors named in the audit prompt resolve to a current file and exported
symbol. Call-site counts below are `rg` occurrences in `src/` (excluding tests).

| Anchor | File | Symbol exported | Callers in `src/` |
|---|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY` | yes | yes | 12 |
| `tools/registry.ts#providerVisibleTools` | yes | yes | 10 |
| `tools/registry.ts#exportToolSchemas` | yes | yes | 13 |
| `tools/registry.ts#availableToolsForState` | yes | yes | 5 |
| `runner/tool-validation.ts#validateToolArgs` | yes | yes | 3 |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | 7 |
| `runner/dispatcher.ts#invokeTool` | yes | yes | 41 |
| `tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | 3 |
| `tools/registry/farm-plan.ts#farmPlanToolEntries` | yes | yes | 3 |
| `engine/crop-plan.ts#recordCropPlan` | yes | yes | 3 |
| `engine/crop-plan.ts#cropPlanBudget` | yes | yes | 6 |
| `engine/crop-plan.ts#latestCropPlan` | yes | yes | 3 |
| `engine/farm-plan.ts#recordFarmPlan` | yes | yes | 3 |
| `engine/farm-plan.ts#farmPlanVariance` | yes | yes | 5 |
| `engine/field-history.ts#withFieldHistory` | yes | yes | 9 |
| `engine/field-history.ts#yearsSinceHistoryCrop` | yes | yes | 3 |
| `engine/field-history.ts#rotationAcceptance` | yes | yes | 12 |
| `engine/field-history.ts#rotationDiversityIndex` | yes | yes | 3 (all via advisory) |
| `engine/field-history.ts#plantingRotationQuality` | yes | yes | 5 |
| `engine/field-history.ts#withPlantingHistoryQuality` | yes | yes | **1 (declaration only)** |
| `engine/field-history.ts#historyForFieldZone` | yes | yes | 3 |
| `engine/field-history.ts#mergeFieldZoneHistoriesToField` | yes | yes | 3 |
| `engine/field-history.ts#rotationPenaltyForFieldZone` | yes | yes | 4 |
| `engine/field-history.ts#zonedRotationPenaltyFactor` | yes | yes | 5 (live at `agronomy.ts:2075`) |
| `engine/crop-zones.ts#plantZone` | yes | yes | 5 |
| `engine/crop-zones.ts#harvestZone` | yes | yes | 3 |
| `engine/crop-zones.ts#rotationPenaltyForZone` | yes | yes | **1 (declaration only)** |
| `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` | yes | yes | 10 |
| `engine/crop-quality.ts#refinedRotationQualityFactor` | yes | yes | 6 |
| `engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | 9 |
| `engine/crop-quality.ts#rotationWeedPressure` | yes | yes | 2 |
| `engine/yield.ts#continuousCornFactorForHistory` | yes | yes | 2 |
| `engine/yield.ts#continuousCornYieldFactor` | yes | yes | 2 |
| `engine/yield.ts#soilMemoryYieldFactor` | yes | yes | 5 |
| `engine/agronomy.ts#createAgronomySystem` | yes | yes | 5 |
| `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | 5 |
| `engine/scheduler/index.ts#runScheduler` | yes | yes | 6 |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | 11 |
| `engine/harvest.ts#harvestToInventory` | yes | yes | 10 |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | 32 |
| `tools/registry/observability.ts#observabilityToolEntries` | yes | yes | 5 |
| `engine/observe.ts#buildObservation` | yes | yes | 34 |
| `engine/zone-observability.ts#buildZoneAlerts` | yes | yes | 7 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | 516 |
| `engine/ledger.ts#accountBalanceCents` | yes | yes | 518 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | 26 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 30 |
| `engine/state/invariants-extra.ts#assertFarmPlanState` | yes | yes | 3 |
| `engine/state/invariants-extra.ts#assertTillageState` | yes | yes | 3 |
| `engine/crop-zones.ts#zoneStandPlanterParity` | yes | yes | **1 (declaration only)** |
| `engine/soil.ts#coverFractionForField` | yes | yes | 7 |
| `engine/crop-zones.ts#zoneHarvestYieldPerAcre` | yes | yes | called by `crop-zone-commit.ts` |
| `engine/field-history.ts#appendZoneHistory` | yes | yes | called by `harvestZone` (no per-year guard) |

## `lat.md` references

All required non-test `lat.md` documents and their named sections resolve
present: `land-water.md` (Crop history and rotation), `crops.md` (Crop quality
and rotation memory; Tillage strategy and field plans), `crop-operations.md`
(Harvest losses and field history), `spatial-realism.md`,
`spatial-internals.md`, `scheduler.md`, `finance.md`, `finance-night.md`,
`scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`,
`tool-plumbing.md`, `tools.md`, `lat.md`, `provenance-integrity.md`, plus root
`README.md` and `CHANGELOG.md`.

## Runtime status

- Fixed-seed dispatcher probe: **not executed** (no operator authorization).
- `bun test` / full check chain: **not executed** (scope rule).
- Live model provider: **not used** (scope rule).

## Summary

- Anchors checked: 52, missing: 0
- Zero-`src/`-caller anchors: 3 (`rotationPenaltyForZone`,
  `withPlantingHistoryQuality`, `zoneStandPlanterParity`)
- Registry duplicate/shadow entries among the named tools: 0
- Documented defects: R-01 … R-14 (`findings-and-fixes.md`)
- Runtime-probed claims: 0

## Remediation verification (2026-12-31)

Exact commands run and results:

- `timeout 180 bun test tests/unit/agent-readiness-v6-rotation-planner-farmer.test.ts tests/field-history.test.ts`
  → **24 pass, 0 fail** (78 expect calls). Covers R-01..R-14 regression scenarios plus the updated legume-credit contract.
- `timeout 180 bun test tests/unit/wave2-scheduler-rotation.test.ts tests/unit/engine/zone-persistence.test.ts tests/unit/engine/crop-zones.test.ts`
  → **32 pass, 0 fail** (155 expect calls). Confirms the corrected single-channel rotation pricing and existing zone/history behaviour.
- `timeout 180 bun test tests/unit/v6-observation-schema.test.ts`
  → rotation expectation updated to `get_field_status` passes; an unrelated pre-existing opportunity-enablingTool assertion (`manage_livestock action:sell`) also fails and was not touched (outside this report's scope).
- `timeout 180 bunx biome check` on the 13 touched source files and 4 touched test files
  → formatting applied; only pre-existing unrelated lint diagnostics remain in untouched parts of `crop-completion-harvest.ts` (empty unused imports) and `field-work.ts` (unused import / shadowed lambda parameter). No new diagnostics introduced by the remediation diff.
- No `lat.md` file was changed, so `lat check` was not required.
- No fixed-seed 365-day probe was run; economic result remains **not established**.
- Reference/golden artifacts: `docs/reference/tools/*.json` may be stale for the updated `plant_field` / `record_crop_plan` / `get_crop_guide` schemas and outputs; **not regenerated** per the scope rule.

