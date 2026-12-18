# Verification — what was checked, how, and what was not

## Scope and constraints honoured

- Read the non-test design docs under `lat.md/` (implementation map, spatial, crops, crop-operations, scheduler, invariants, state-seams, scoring, tool-catalog, tool-plumbing, tool-domains, flowers, validity, lat.md) plus root `README.md` and `CHANGELOG.md`. Did **not** read `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/`.
- Worked source-first: current findings were derived from `src/farmbench` before consulting any prior report or the prompt's "current implementation notes"; those notes were then checked against source and are summarized in `README.md#Resolved since prior audit`.
- **No tests or test commands** (`bun test`, harnesses, CI) were run.
- **No fixed-seed public-dispatcher probe** was performed (operator authorization absent). Runtime behaviour is **not re-probed**. No live model/provider/LLM API was invoked.
- **No subagents** were spawned.
- No source, test, catalog, config or `lat.md/` file was modified. Only the eleven report markdown files in this folder were written.

## Evidence class per claim

| Claim class | Label used | Example in this report |
| --- | --- | --- |
| Derived by reading current source symbols and their live callers | **source-verified** | `harvestZone` mints `L-{field}-{zone}-{crop}-Y{n}[-cutN]` with `cutNumber` and `bunch` unit (`crop-zones.ts:1391-1431`); `bindRunnableCropWorkOrder` has a live caller (`registry-work-orders.ts:2686`). |
| Dated artifact whose provenance is recorded, not proof of today's behaviour | **committed-artifact** | `docs/reference/scripted-year-baseline.json` / CHANGELOG statements about profitability; cited only as context for economic viability, never as proof of this persona. |
| Requires a seeded dispatcher run | **runtime-probed** | None. Every stage that needs a live run is marked as such; no success is claimed from arithmetic alone. |
| Lead from an earlier report or prompt note | **historical** | ZO-04/ZO-05/ZO-06/AUD-03 leads; each re-derived from current source before being classified. |

## What was verified (source-verified)

| Area | Current source evidence | Result |
| --- | --- | --- |
| Registry assembly & provider surface | `tools/registry.ts#TOOL_REGISTRY`, `providerVisibleTools():968`, `availableToolsForState():1054`; one registration each for `get_zone_detail` (`observability.ts:1221`, phase `*`), `get_zone_alerts` (`:1523`, phase `*`), `get_field_status` (`:498`), `get_management_zones` (`advanced-systems.ts:2766`), `define_management_zones` (`:2658`). | Pass (schema/domain/phase parity for these entries). |
| Dispatcher guards | `runner/tool-validation.ts#validateToolArgs:252`, `tools/registry-types.ts#normalizeToolArgKeys:354`, `runner/dispatcher.ts#invokeTool:944` / `invokeToolCore:1084`. | Pass (live guard chain present). |
| Zone bounds and atomic writer | `field-zones.ts#FIELD_ZONES_MIN:31`, `MAX:34`, `ZONE_ACRES_TOLERANCE:41`, `zoneAcresTotal:46`, `assertFieldZones:73`, `fieldZonesYieldFactor:175` (called at `:554`), `createFieldZones:463`, builders at `:315`/`:382`. | Pass. |
| Planting fan-out and binding | `zone-fanout.ts#parseZoneScope:82`, `planPlantFanout:192`, `mixedFieldNotice:148`; `crop-zones.ts#validateZonePlant:330`, `plantZone:485`; `registry-work-order-planting.ts:1851-2163` (scope, fanout, effectData); `registry-work-order-zones.ts#bindRunnableCropWorkOrder:274` with live caller `registry-work-orders.ts:2686`; D/E commit `crop-zone-commit.ts#applyZoneDECommit` plant case (~867-960) passes flower `cuttingPlan` and `bunch` `yieldUnit`. | Pass. |
| Cut counts and distinct lot ids | `zone-fanout.ts#planHarvestFanout:269`; `crop-zones.ts#isZoneHarvestReady:896` (delegates flowers to `flowerStandHarvestReady`), `harvestZone:1229`, `zoneHarvestYieldPerAcre:1189`, `fieldRollupCropId:1540`; `crop-zone-commit.ts` harvest case (1006-1125) passes state-derived `flowerGrade`/`flowerQuality`; scheduler callers `scheduler/index.ts:1167,2661`. | Pass for structure; see FZ-01 for the dropped cooler gate. |
| Units and no bushel fallback | `flower-contract.ts#FLOWER_SALE_UNIT:25`, `flowerBunchesToPounds:87`; `postharvest.ts#lotQuantityKg:229` (bunch → net-weight lb, no `bu` fallback for flowers); `value-added-processing.ts#rawLotQuantityKg:263`; `storage-logistics.ts#isRootWeightUnit:136`, `consumeInventoryQuantity:873`; `market-channels.ts:594-663` unit gate; `market-sale-paths.ts#settledLotPriceCents:476`. | Pass. No `bu` fallback or root-weight conversion of a flower lot was found in these paths. |
| Repeat-cut lifecycle | `flower-contract.ts#flowerHarvestReady:130`, `createFlowerCuttingState:162`; `phenology.ts#flowerCutCycleForYear`; `crop-zones.ts#assertFlowerCutRolloverReplay:1137`, cut reset at 1451-1474; catalog windows in `cut_flowers.json` (4 cuts Jun–Sep) and `sunflower_flowers.json` (3 cuts Jul–Sep). | Pass structurally (same gates/units/ladder per zone, distinct `-cutN` ids). **Not runtime-probed.** |
| Quality derivation | `phenology.ts#dailyQualityProduct:831`; `crop-quality.ts#harvestQualityOverlay` flower branch (920-959) → `flower-quality.ts#evaluateFlowerQuality:85` → `flowerHarvestGrade:56` / `advanceFlowerQuality:153`. | Pass with FZ-05 (heat term unwired at the caller). |
| Lot and sale integrity | `postharvest.ts#processHarvestLot:500` (rejects re-graded lots, `ALREADY_GRADED`, `INVALID_UNIT`); `value-added-processing.ts#gradedLotSaleGate:481`; `flower-quality.ts#persistedFlowerSaleGrade:235`; `market-channels.ts` unit/grade/cooling gates (594-813). | Pass. |
| Observation and durability | `zone-observability.ts#buildZoneAlerts:559` + flower line 637-657; `observe.ts#buildObservation:4013`; `observe-alerts.ts#domainObservationAlerts:3003`; `ledger.ts#postLedgerEntry:150`; `scoring.ts#scoreFarmRun:1291`; `state/nav.ts#detailedNavSync:84`; `state/invariants.ts#assertStateInvariants` (flower stand check 1141-1174). | Pass with FZ-03/FZ-04/FZ-06. |
| Flower heat presence | `timing-curves.ts#FLOWERING_HEAT_RULES:585` includes `cut_flowers`/`sunflower_flowers` (657-674); `crop-zones.ts#floweringHeatGroup:1744` + `advanceZoneTick:725-755`; kills applied via `crop-kill-gates.ts`. | Branch present (prior "missing" item resolved); only the grade-term wiring gap FZ-05 remains. |

## What was NOT verified / not claimed

1. **Runtime success of any dispatcher path.** With the fixed-seed probe skipped, this report does not claim that a zoned flower work order actually books, binds, settles and sells on seed 1. Every "Executed"/"Effective" conclusion is structural (live caller + mutation code present), not observed.
2. **Profitability.** No persona-specific NAV or cash result was computed. Committed artifacts (CHANGELOG; `scoring.md` counterfactual section) state only seed 3 is profitable in the published reference and that seed 1 is unprofitable overall; they are **committed-artifact** evidence and do not establish this persona's economics. Economic viability is reported as **Not verifiable**, separately from technical support.
3. **Repeat-cut timing feasibility.** `cut_flowers` needs 650 GDD per cut × 4 cuts and `sunflower_flowers` 720 × 3 within one 365-day year (`catalog/data/crops/*.json`). Four 650-GDD cycles plus re-establishment days is close to or above a typical Iowa seasonal GDD budget; whether a fixed seed actually reaches cut 4 inside the horizon is a seeded-weather question that cannot be answered without a runtime probe. It is recorded as an open verification question, **not** as a formal finding or a proven impossibility.
4. **Callers outside `src/farmbench`** (e.g. the `_astro` UI) were not audited except where a symbol count needed disambiguation; the persona surface is the public tool registry and engine.
5. **The five "advertised capability" gates for flowers that are genuinely out of scope** under the prompt's scope guardrails (whole-farm rotation, fertility, pest control, value-added lines beyond a zone cut) were not audited.

## Reproducibility note

Line numbers are from the current checkout at audit time and are leads, not stable anchors; symbol names are authoritative. A re-run should re-grep each symbol's live callers before re-reporting FZ-02/FZ-05, and must not re-open the resolved ZO-05/ZO-06/AUD-03 items listed in `README.md`.
