# Gate 1 — Triggerable and reachable

**Verdict: Pass** (source-verified; no runtime probe). Every omission named in the prompt has a public tool or Night path for `corn_early`; one recovery path (thin-stand replant) is unreachable — recorded under Gate 7/F-1, not here.

Run identity: seed 1 (repeat seeds 2/3), ruleset `standard`, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary); `realism_v1` for frost-pocket. Evidence: source-verified (no runtime probe).

| Trace element | Detail (source-verified) |
|---|---|
| Public tools / actions | `plant_field` (domain `field_work`), `harvest_field`, `spray_field`, `fertilise_field`, `terminate_crop`, `store_grain`, `sell_grain`, `get_field_status`, `get_crop_guide`, `get_replant_advice`; Night passes via `runTick`. |
| Registration / availability predicate | `TOOL_REGISTRY` / `exportToolSchemas` register the above; `plant_field` requires `field_id` + `crop_id`; planting available in `phase: '*'`, spray/fertilise in `M/A/E`. |
| Handler | `registry-work-order-planting.ts` (`createPlantingWorkOrder`), `registry-work-order-harvest.ts`, `registry/field-work.ts` (`spray_field`, `fertilise_field`, `terminate_crop`), `registry/markets*.ts` (`sell_grain`), `registry/observability.ts` (`get_field_status`, `get_crop_guide`, `get_replant_advice`). |
| Engine mutation | `crop-completion.ts#applyPlantCompletion` builds `CropStand` via `phenology.ts#createCropStand` (gdd base/upper 10/30, target `clampVarietyGddTarget(varietyGddTarget, 1250)`); agronomy advances stand via `advanceStandDayWithClimate`; `crop-kill-gates.ts#evaluateCropKillGates` sets `stage: 'failed'`; `crop-completion-harvest.ts` writes the lot. |
| Scheduler / Night caller | `tick.ts#runTick` canonical order: `climate` → `agronomy` → `markets` (storage/spoilage) → `scoring` → `observation`. |
| Persisted state | `field.cropStand` (gdd, stage, infectionPressure, shatterPct, crustRain48hMm, replantRecommended), `field.fieldHistory`, `field.weedSeedbank`, `field.soil.*`, `inventory` lots, `workOrders`. |
| Observation / alert | `observe.ts#buildObservation`; `observe-alerts.ts` crusting/replant, population gap, frost injury, flowering heat, standing shatter, infection pressure, spray-window. |
| Recovery action | `terminate_crop` (failed stand / cover), replant via `plant_field` with `replant: true` (failed stand), `spray_field` fungicide, `store_grain`/`manage_storage` aeration, `sell_grain`. |
| Buyer / disposal gate | `market-sale-paths.ts#settledLotPriceCents`, `elevator.ts#buildSettlementTicket`, `specialty-contracts.ts#identityPreservedSettlementCents`, feed/donation outlets. |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry` (seed, fuel, drying), `scoring.ts#computeNav` / `#scoreFarmRun`. |
| Omissions reachable | Late planting (after optimal May 5, penalty tiers 126–140 and 141+; insurance void after day 155); frost/chill (`plantingFrostStandFails`, `evaluateCropKillGates`); no harvest by Oct 15 (advisory only, shatter accrues at Night); damp bin (inherited `corn` profile); skipped fungicide (`spray_field` optional); skipped weed control; withheld water. |
| Evidence class | source-verified (catalog values committed-artifact). |

## Numbered causal-chain entry (baseline)

- Field `F-001` (opening base field, 40 ac, microclimate profile); opening cash 10,000,000¢, operating line 5,000,000¢; opening inventory carried.
- `corn_early` opening stand is created only by `plant_field`; `buildStartingState` does not pre-plant.
- Plant date vs early optimum: `CALIBRATED_PLANTING_WINDOWS.corn_early` optimal 105–125 (Apr 15–May 5).
- Frost-pocket exposure: `fieldWeatherProfileForField` / `realism_v1` microclimate resolves `frostPocketOffsetC`.
- Disease rating: catalog variety `corn_early_95rm` `disease_resistance_pct: 55`; engine variety `.diseaseResistance = 0.55`.
- Seed premium: engine `seedCostCentsPerAcre: 9408` (−4% vs `corn-95rm` 9800).
- Soil/weed state: `DEFAULT_WEED_SEEDBANK = 0.15`, soil N from opening state.

## 11-step verdicts

| Step | Result |
|---|---|
| 1 Baseline | source-verified |
| 2 Trigger | public tool/Night path reachable for all omissions |
| 3 Immediate effect | run day 2 gate; persisted by `applyPlantCompletion` |
| 4 Delayed degradation | detailed in Gate 3 |
| 5 Spread | host group / neighbours / bin (Gate 4) |
| 6 Persistence | Gate 5 |
| 7 Observation | Gate 6 |
| 8 Recovery | Gate 7 |
| 9 Value / refusal | Gate 8 |
| 10 Settlement | Gate 9 |
| 11 Bypass attempts | Gate 10 |

**Unreachable sub-path:** thin-stand replant. `hasReplantTriggerForCrop('corn_early')` is false (`REPLANT_TRIGGERS` lacks the id), so `cropWeatherStress` returns `replantRecommended: false`, and `plant_field` only allows overwrite when `stage === 'failed'` or `replantRecommended === true`. See F-1 / Gate 7.
