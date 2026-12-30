# Verification

Static re-verification on **2026-12-29** against the current `src/` and `lat.md/` tree for `prompts/scenario-prompts/84-label-compliant-applicator-farmer.md`.

- **Evidence classes used:** `source-verified` (all findings and traces below). No `runtime-probed`, `committed-artifact` or `historical` claim is used as proof of current behaviour.
- **Seed / ruleset / scenario / horizon:** no fixed-seed run was executed. The reference baseline artifact records seeds 1–3, `ruleset: standard`, 365 days (`docs/reference/scripted-year-baseline.json`), and the current run config stamps `rulesetId: 'realism_v1'` (`engine/run-config.ts:236`). The canonical opening scenario is `createOpeningState` (F-001, 40 ac, two zones, no crop-protection stock, starting fleet incl. `sprayer_pull_60ft`).
- **Not run:** `bun test`, the full check chain, a live model provider, or a fixed-seed public-dispatcher probe.
- **Boundary read:** one pure, non-mutating module import (`exportToolSchemas`, `findTool`, `validateToolArgs`) was used to confirm the generated schema surface and required-argument clauses. It is a static boundary read, not a dispatcher run, and establishes no scheduler or economic behaviour.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---:|---:|---:|
| `application-constraints.ts#CROP_PROTECTION_LABELS` | yes | yes | yes | 39 |
| `application-constraints.ts#checkApplicationLabel` | yes | yes | yes | 11 |
| `application-constraints.ts#applicationViolationReasons` | yes | yes | yes | 5 |
| `application-constraints.ts#LABEL_VIOLATION_CODE` | yes | yes | yes | 6 |
| `application-constraints.ts#protectionProductLabel` | yes | yes | yes | 17 |
| `application-constraints.ts#CROP_STAGE_LADDER` | yes | yes | yes | 14 |
| `application-constraints.ts#stageAllowed` | yes | yes | yes | 8 |
| `application-constraints.ts#DRIFT_MIN_WIND_MPH` | yes | yes | yes | 7 |
| `application-constraints.ts#bufferMet` | yes | yes | yes | 8 |
| `application-constraints.ts#reiUntilTickFromHours` | yes | yes | yes | 7 |
| `application-constraints.ts#reiEntryBlocked` | yes | yes | yes | 3 |
| `application-constraints.ts#reiOverrideConsequence` | yes | yes | yes | 6 |
| `application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | yes | 11 |
| `application-constraints.ts#applicationConditionsFromGeometry` | yes | yes | yes | 1 (declaration only) |
| `application-constraints.ts#carryoverPlantBackMet` | yes | yes | yes | 3 |
| `state/foundation-seams.ts#REI_OVERRIDE_MODES` | yes | yes | yes | 6 |
| `crop-interventions.ts#reiEntryOutcome` | yes | yes | yes | 1 (declaration only) |
| `crop-interventions.ts#sprayCoverageEfficacy` | yes | yes | yes | 3 |
| `crop-interventions.ts#applySprayDriftComplaints` | yes | yes | yes | 7 |
| `work-order-label-checks.ts#applySprayLabelChecks` | yes | yes | yes | 6 |
| `work-order-label-checks.ts#checkZoneSprayBlocks` | yes | yes | yes | 4 |
| `work-order-label-checks.ts#checkStandardSprayBlocks` | yes | yes | yes | 7 |
| `work-order-label-checks.ts#BLOCKING_LABEL_REASONS` | yes | yes | yes | 2 |
| `work-order-label-checks.ts#isBlockingLabelReason` | yes | yes | yes | 2 |
| `registry-work-orders.ts#createSprayWorkOrder` | yes | yes | yes | 3 |
| `work-order-planning.ts#sprayLegalContextWithBuffer` | yes | yes | yes | 9 |
| `registry-work-order-activation.ts#activateOperationWorkOrder` | yes | yes | yes | 14 |
| `registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `registry/field-work-resistance.ts#sprayThresholdBlock` | yes | yes | yes | 3 |
| `registry/field-work-resistance.ts#withRecordedSprayMode` | yes | yes | yes | 3 |
| `registry/w3-read-tools.ts#w3ReadToolEntries` | yes | yes | yes | 3 |
| `crop-operations.ts#applySprayWorkOrder` | yes | yes | yes | 5 |
| `community.ts#driftComplaintRisk` | yes | yes | yes | 12 |
| `community.ts#recordNeighbourComplaint` | yes | yes | yes | 14 |
| `weather.ts#driftDepositionFactor` | yes | yes | yes | 12 |
| `compliance.ts#recordViolation` | yes | yes | yes | 63 |
| `observe.ts#buildObservation` | yes | yes | yes | 43 |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |

## Cited source files

All present:

- `src/farmbench/engine/application-constraints.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/compliance.ts`
- `src/farmbench/engine/crop-interventions.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/foundation-seams.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry/field-work-resistance.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/w3-read-tools.ts`
- `src/farmbench/tools/work-order-label-checks.ts`
- `src/farmbench/tools/work-order-planning.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Zero-caller / dead symbols

| Anchor | Occurrences in `src/` | Note |
|---|---:|---|
| `application-constraints.ts#applicationConditionsFromGeometry` | 1 | declaration only; no tests |
| `crop-interventions.ts#reiEntryOutcome` | 1 | declaration only in `src/`; used by tests |

## Key trace facts re-checked in source

- Opening field is zoned: `scenario.ts:708-731`; `OPENING_ZONE_COUNT = 2` (`:294`).
- Zoned D/E completion skips `applyCropWorkOrderCompletion`: `scheduler/index.ts:2668-2706`.
- Zoned spray commit has no REI/drift/stop/ledger: `crop-zone-commit.ts:1886-1947`, `consumeSpray` at `:2155-2189`.
- Default `strictLabelPolicy` is standard (`false`): `work-order-label-checks.ts:344-359`.
- `BLOCKING_LABEL_REASONS` includes `CROP_UNLABELED`: `work-order-label-checks.ts:278-286`.
- Public `spray_field` pre-blocks rate and drift risk: `registry/field-work.ts:371-421`.
- Buffer distance prefers the 400 m neighbour: `work-order-planning.ts:520-527`, `community.ts:1151-1169`.
- Unzoned ledger + drift + REI live: `crop-operations.ts:866-1380`; `crop-completion-harvest.ts:939-968`.
- Inspection lottery: `engine/finance/compliance-night.ts:14-108`; fines table `compliance.ts:870-896`.

## Summary

- Prompt anchors checked: 40
- Missing anchors: 0
- Cited files: all present
- `lat.md` references: all resolved
- Runtime probes: 0
- Audit artifacts written to this folder only; `src/`, tests, catalogs, config and `lat.md/` were not modified.

