# Stage 6 — Planting calendar: right, too early, too late

**Stage question:** Are the May 10–Jun 10 window, May 15–30 optimum, the 160-day RMA final planting day, early/late loss slopes, the soil-temperature gate, coverage void factor and replant path all live for pumpkin?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `get_crop_guide`, `get_replant_advice`, `plant_field` |
| Reachable | PASS | source-verified | calendar is catalog state |
| Executed | PASS (source) | source-verified | planting completion applies timing factor and coverage |
| Effective | PASS | source-verified | early/late slopes and void factor change yield/fitness |
| Observable & recoverable | PASS | source-verified | window, optimal window, final day, late tiers, replant advice published |
| Settled & durable | PASS | source-verified | planting date and stand persist |
| Repeatable & economical | PARTIAL | source-verified | no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog window and optimum | `src/farmbench/catalog/data/crops/pumpkin.json` (`planting.window`, `optimal_window`) | source-verified | PASS |
| Planting slopes (optimum day 142, early 0.003, late 0.006) | `src/farmbench/engine/timing-curves.ts:126-133` (`PLANTING_SLOPES.pumpkin`) | source-verified | PASS |
| Soil-temperature gate consumed | `src/farmbench/engine/timing-curves.ts:212-223`; published in `tools/work-order-planning.ts:238-243` | source-verified | PASS (12 °C) |
| Final planting day 160 | `src/farmbench/engine/timing-curves.ts:967`; `finalPlantingDayForCrop` `:985-987` | source-verified | PASS |
| Coverage void factor 0.7 | `src/farmbench/engine/timing-curves.ts:1035` (`FINAL_PLANTING_VOID_FACTOR`) | source-verified | PASS |
| Coverage decision consumed | `src/farmbench/engine/crop-completion.ts:828-838` (`calibratedPlantingYieldFactor`, `finalPlantingCoverage`) | source-verified | PASS |
| Planting date yield factor consumed | `src/farmbench/engine/crop-completion.ts:831`, `crop-zones.ts:480` | source-verified | PASS |
| Replant trigger exists | `src/farmbench/engine/timing-curves.ts:550-554` | source-verified | PASS |
| Replant economics exists | `src/farmbench/engine/timing-curves.ts:887` (`replantEconomics`) | source-verified | PASS |

## Trace

`plant_field` → registry schema → `createPlantWorkOrder`/`applyCropWorkOrderCompletion` → `timingCurvesForCrop` reads `PLANTING_SLOPES.pumpkin` → `plantingDateYieldFactor`/`calibratedPlantingYieldFactor` multiply stand potential → `finalPlantingCoverage` prices post-deadline coverage at 0.7 → stand persisted with planting day → `get_crop_guide`/`get_replant_advice` observations → input/seed ledger cost → stand invariants.

## Source-verified specifics

- The slope optimum is run day 142 (late-May), matching the May 15–30 catalog optimum; the late slope (0.006/day) is twice the early slope (0.003/day).
- Post-deadline planting is committable but uninsured: the 0.7 fitness penalty applies unless an override is recorded (`timing-curves.ts:1025-1035`).
- Pumpkin has a published replant threshold and target (2,678 / 4,463 plants/ac).

## Gaps

- The prompt says the soil gate is 10 °C; the published value is 12 °C (`timing-curves.ts:132`). Source-register and tool text both document 12 °C as intentional, so this is prompt drift, not a code defect (Low, PK-07).
