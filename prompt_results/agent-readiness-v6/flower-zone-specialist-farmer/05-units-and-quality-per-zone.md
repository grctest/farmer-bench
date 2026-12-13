# Stage 5 - Units and quality per zone

Persona: flower-zone specialist farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Flower zone lots use bunch units | source-verified | `src/farmbench/engine/crop-zones.ts#harvestZone` (`unit: isFlower ? FLOWER_SALE_UNIT : stand.yieldUnit`, line 1413) | Bunch for flowers |
| No bushel/root fallback converts a flower lot | source-verified | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`; `src/farmbench/engine/storage-logistics.ts#isRootWeightUnit` | Non-bushel lots redirected; root-weight is a distinct class |
| No grain moisture/test weight on flower lots | source-verified | `harvestZone` (`moisturePct: null, testWeight: null` for flowers) | Grain grading skipped |
| Per-zone quality telemetry | source-verified | `src/farmbench/engine/crop-zones.ts#withStandTelemetry`; `src/farmbench/engine/phenology.ts#dailyQualityProduct` | Stand telemetry written by agronomy; daily quality product is the stress authority |
| Zone yield factor | source-verified | `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor` | Per-zone yield potential |
| Flower grade is engine-derived | source-verified | `src/farmbench/engine/crop-zone-commit.ts` line 1099 (`flowerGrade: flowerHarvest?.grade ?? null`); `src/farmbench/engine/crop-zones.ts#harvestGradeForCrop` owner `crop-quality.ts` | Not caller-supplied |
| Bunch lot mass for processing | source-verified | `src/farmbench/engine/postharvest.ts#lotQuantityKg`; `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` | Net-weight conversion only for mass paths |
| Separate stem unit | source-verified (absence) | `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT` | Bunches are the unit; no stem lot unit (Low) |

## Trace

- Public tool/action + schema: `harvest_field` zone scope; `get_zone_detail`.
- Registration/availability: field_work/observe.
- Handler: `harvestZone` with grade from the stand harvest.
- Engine mutation: lot with unit, grade, flower quality snapshot.
- Scheduler/Night: quality decay (`src/farmbench/engine/crop-quality.ts`).
- Persisted state/invariants: lot storage quality; graded-lot stamps.
- Observation/alert: zone detail flowerGrade/vaseLife.
- Ledger/NAV: lot value in inventory.
- Repeatability: per cut.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified). The prompt's missing-stem-unit premise is stale for bunch (Low).
