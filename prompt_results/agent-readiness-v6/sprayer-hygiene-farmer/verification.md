# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree for `prompts/scenario-prompts/36-sprayer-hygiene-farmer.md`. No fixed-seed dispatcher probe was executed, no live model provider was invoked, and `bun test` was not run.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1` (default); opening — canonical catalog starting state; horizon — 365 days.

## Source symbol anchors (prompt §4)

All 55 cited anchors resolve: file present, symbol present, exported, and referenced beyond its own declaration.

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | yes | yes | yes | 3 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE` | yes | yes | yes | 2 |
| `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` | yes | yes | yes | 5 |
| `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` | yes | yes | yes | 9 |
| `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` | yes | yes | yes | 4 |
| `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#recordContamination` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor` | yes | yes | yes | 6 |
| `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | yes | yes | yes | 5 |
| `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive` | yes | yes | yes | 8 |
| `src/farmbench/engine/sprayer-hygiene.ts#sprayEfficacyMultiplier` | yes | yes | yes | 6 |
| `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` | yes | yes | yes | 4 |
| `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` | yes | yes | yes | 39 |
| `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | yes | yes | yes | 11 |
| `src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE` | yes | yes | yes | 6 |
| `src/farmbench/engine/application-constraints.ts#CROP_STAGE_LADDER` | yes | yes | yes | 14 |
| `src/farmbench/engine/application-constraints.ts#stageAllowed` | yes | yes | yes | 8 |
| `src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH` | yes | yes | yes | 7 |
| `src/farmbench/engine/application-constraints.ts#bufferMet` | yes | yes | yes | 8 |
| `src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours` | yes | yes | yes | 7 |
| `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | yes | 11 |
| `src/farmbench/engine/application-constraints.ts#RESISTANCE_SAME_MODE_TRIP` | yes | yes | yes | 5 |
| `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` | yes | yes | yes | 6 |
| `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` | yes | yes | yes | 4 |
| `src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks` | yes | yes | yes | 7 |
| `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` | yes | yes | yes | 2 |
| `src/farmbench/tools/work-order-label-checks.ts#isBlockingLabelReason` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#driftDepositionFactor` | yes | yes | yes | 12 |
| `src/farmbench/engine/community.ts#driftComplaintRisk` | yes | yes | yes | 12 |
| `src/farmbench/engine/community.ts#recordNeighbourComplaint` | yes | yes | yes | 14 |
| `src/farmbench/engine/community.ts#adjustNeighbourStanding` | yes | yes | yes | 17 |
| `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` | yes | yes | yes | 7 |
| `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 8 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 40 |
| `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L` | yes | yes | yes | 2 |
| `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS` | yes | yes | yes | 2 |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 9 |

## Dead exports found in the same audit (not prompt anchors)

| Symbol | Declared | Production callers |
|---|---|---|
| `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal` + `RESIDUE_REFUSAL` | line 464 | **0** (SH-04) |
| `src/farmbench/engine/sprayer-hygiene.ts#sprayChangeoverRefusal` | line 320 | **0** (SH-10) |
| `src/farmbench/engine/sprayer-hygiene.ts#recordBoomSpill` / `#containBoomSpill` / `#boomSpillContained` | lines 508/540/572 | **0** (SH-08) |

## Source files cited

- `src/farmbench/engine/agronomy-spray-efficacy.ts` — present
- `src/farmbench/engine/application-constraints.ts` — present (also `src/farmbench/engine/sprayer-hygiene.ts`, `src/farmbench/engine/community.ts`)
- `src/farmbench/engine/crop-interventions.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/finance/compliance-night.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/sprayer-hygiene.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/field-work-resistance.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/sprayer-hygiene.ts` — present
- `src/farmbench/tools/work-order-label-checks.ts` — present

## lat.md references

`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/compliance-trade.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/precision-agronomy.md`, `lat.md/community-welfare.md`, `lat.md/weather.md`, `lat.md/finance.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`, `README.md`, `CHANGELOG.md` — all present and read.

## Summary

- Prompt source anchors checked: 55
- Missing anchors: 0
- Unexported anchors: 0
- Dead other exports found: 5 (`sprayResidueRefusal`, `sprayChangeoverRefusal`, `recordBoomSpill`, `containBoomSpill`, `boomSpillContained`)
- Runtime probes: 0 (not authorised, not run)
- Model providers: none

---

## Post-remediation verification (2026-12-31)

All findings `SH-01..SH-13` were cross-checked and remediated in source. The original 2026-12-29 static evidence above is preserved.

### Regression test file

`tests/unit/agent-readiness-v6-sprayer-hygiene-farmer.test.ts` — 15 tests covering SH-01..SH-13.

### Commands and results

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-sprayer-hygiene-farmer.test.ts` | 15 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/sprayer-hygiene.test.ts` | 12 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/sprayer-storage-shelf-life.test.ts tests/unit/engine/sprayer-hygiene-caps.test.ts` | 4 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/beekeeper-coordination-readiness.test.ts` | 9 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/pollinator-notice-window.test.ts` | 1 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/spray-treadmill-regression.test.ts` | 9 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/sprayer-registration-kind.test.ts tests/unit/engine/sprayer-unit-resolution.test.ts` | 6 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/v3-w3b-owned-fixes.test.ts -t "sprayer hygiene"` | 2 pass, 0 fail |
| `timeout 180 bunx biome check <touched files>` | 0 errors (62 pre-existing warnings) |
| `timeout 180 lat check` | 301 pre-existing repo errors; no new broken link from the updated `lat.md/compliance-trade.md` text |

### Notes

- `tests/unit/engine/v3-w3b-owned-fixes.test.ts` contains unrelated pre-existing planting/weather failures when run whole; only the sprayer-hygiene describe block was exercised for this work.
- `tests/unit/w2-spray.test.ts` contains unrelated pre-existing weed-ladder/drift-geometry failures; the drift-authority case ("booking and advisory drift tolerances agree") passes.
- No 365-day fixed-seed dispatcher run was executed; economic result remains not verifiable.

### New / changed source symbols

- `src/farmbench/engine/sprayer-hygiene.ts` — `noticeApiaryActive`, `lotSprayResidueRefusal`, `MAX_SHELF_LIFE_DAYS`; lot-linked `inventoryPesticide`/`storageEfficacyFactor`; `ALREADY_REGISTERED`; per-machine `contaminationFactor`; boom-spill alert enabling tool.
- `src/farmbench/tools/registry/sprayer-hygiene.ts` — `contain_spill` action; status notice/storage/spill detail; inventory `lotId`.
- `src/farmbench/tools/registry-work-order-activation.ts` — sprayer resolution, auto-register, changeover re-check, `SPRAYER_REQUIRED`.
- `src/farmbench/tools/registry-work-order-zones.ts` — spray binding propagates changeover/sprayer refusals.
- `src/farmbench/tools/registry-work-orders.ts` — `sprayChangeoverRefusal` gate; rejected booking rollback.
- `src/farmbench/engine/food-safety.ts` — `RESIDUE_REFUSAL` in `LotConsumptionBlockCode` and lot gate state option.
- `src/farmbench/engine/crop-operations.ts` — FEFO lot consumption, applying machine id, boom-spill producer.
- `src/farmbench/engine/agronomy-spray-efficacy.ts` — applying machine id passed to efficacy.
- `src/farmbench/engine/state/invariants-extra.ts` — notice/boom/per-machine bounds.
- `src/farmbench/tools/input-schema-fallbacks.ts` — `manage_sprayer` `verb`/`lotId`; `legal` boolean.
- `src/farmbench/tools/tool-codes.ts` — `ALREADY_REGISTERED`, `UNKNOWN_APIARY`, `RESIDUE_REFUSAL`, `SPRAYER_REQUIRED`.
- Outlet call sites — `markets-tool-sell-spot.ts`, `markets.ts`, `market-channels.ts`, `community.ts`, `lender.ts`, `insurance.ts`, `dairy-operations.ts`, `water-rights.ts`, `registry-livestock-sales.ts` forward `state` to the shared lot gate.
