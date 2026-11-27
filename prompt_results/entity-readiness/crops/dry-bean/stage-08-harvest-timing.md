# Stage 8 — Harvest timing: right, too early, too late

Moisture estimation, drydown, moisture-coupled loss, shatter and dock pricing are live and observable; the Sep 20–Oct 20 catalog window is advisory — `harvest_field` gates only on maturity, and C++-style GDD maturity typically precedes the window, so delay loss accrues even at the earliest window date.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents` | source-verified | PASS | `harvest-moisture.ts:30,342-365`; `harvest.ts:91-161`; `crop-completion.ts:831-852,1182-1185` |
| 16–22% harvest, 15–16% ideal, 15% safe, severe gate 22% from profile | committed-artifact + source-verified | PASS | `grain-handling.json:160-179`; `market-system.ts:1061-1067` |
| `get_field_status` publishes 7-day predicted harvest moisture and drydown forecast | source-verified | PASS | `observability.ts:348-357`; `predictedHarvestMoistureFor` |
| Too-early: high moisture, drying bill, shrink, immature dock, lower test weight | source-verified | PASS (via grade/loss paths) | `harvest.ts#harvestGrade#moistureDiscountCents`; `crop-completion.ts:1146-1185` |
| Too-late: shatter, frost, mud, field disease | source-verified | PARTIAL | `timing-curves.ts#shatterLossFactor:497-511`; `weather.ts#frostHarvestGate`; disease branch corn/soybean only (`crop-completion.ts:1070-1089`) |
| Exact Sep 20–Oct 20 window gates the tool | source-verified | **FAIL (DB-08)** | `dry_bean.json:45-58`; `registry-work-order-harvest.ts:56-110` |

## Full trace

- **Public tool/action + exact schema.** `harvest_field` (field_work, phase `*`) requires `field_id`; accepts `machine_id`, `operator`, `headerId`, `cylinderConcaveMm`/`concaveClearanceMm`, `fanRpm`/`fanSpeedRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, `trafficOverride`, `frostOverride`, `forecastMinC` (`field-work.ts:375-383`; `registry.ts:277`). `get_field_status` publishes `predictedHarvestMoisture`.
- **Registration/availability predicate.** Single registration; refuses `CROP_NOT_MATURE`, `FIELD_NOT_TRAFFICABLE`, `UNPRICED_CROP`, `FIELD_CROP_WORK_PENDING` and frost-override requirements before activation (`registry-work-order-harvest.ts:56-110,232-270`). No catalog harvest-window predicate exists.
- **Handler.** `createHarvestWorkOrder` builds a `harvest_crop` effect; completion calls `applyHarvestCompletion`, which computes `estimateHarvestMoisture` from handling profile and weather, `moistureCoupledHarvestLossPct`, `shatterLossFactor`, `harvestGrade` and a realized `grainTestWeightBand` (`crop-completion.ts:831-872,1146-1185`).
- **Engine mutation.** `field.cropStand` cleared, `fieldHistory` appended, `field.residueKgHa` updated, graded inventory lot minted (`crop-completion.ts:1248-1390`).
- **Scheduler/Night caller.** `createSchedulerSystem` executes harvest and gates completion (`systems.ts:166`; `scheduler/index.ts:1674`).
- **Persisted state + invariants.** Lot quantity (safe integer), moisture, testWeight, grade, valueCents, `harvestReport` persist; `assertStateInvariants` rejects unsafe quantities and duplicate lot ids (`invariants.ts:807-808,975`).
- **Observation/alert.** `get_field_status` predicted harvest moisture and stand stage; `moistureSettlementPreview`/`readGrainLotQuality` expose realized quality (`harvest.ts:493-544`; `observe-views.ts:376`).
- **Ledger/NAV settlement.** Graded lot value enters inventory NAV (`scoring.ts:452-454`); moisture discount and grade haircut apply at sale (`harvest.ts#moistureDiscountCents`; `market-sale-paths.ts#GRADE_DISCOUNTS`).
- **Exact source symbols.** `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct#moistureCoupledHarvestLossPct`, `engine/harvest.ts#drydownMoisture#harvestGrade#moistureDiscountCents#moistureSettlementPreview`, `engine/timing-curves.ts#shatterLossFactor`, `engine/crop-quality.ts#grainTestWeightBand`, `engine/crop-completion.ts#applyHarvestCompletion#estimateHarvestMoisture`, `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`.
- **Evidence class.** Engine wiring: source-verified. Window dates: committed-artifact. Source arithmetic (GDD maturity before window) is source-verified, not a runtime probe.

## Gate notes

Exposed/Reachable/Executed PASS; Effective PASS for moisture math but **PARTIAL** for window enforcement (DB-08) and late disease (DB-04); Observable PASS; Settled PASS; Repeatable PASS.

## Stage verdict

**Partially functional.** Early/late penalties are real, but the published harvest window does not gate the tool and the guide does not publish it.
