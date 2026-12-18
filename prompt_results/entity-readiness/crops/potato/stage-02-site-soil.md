# Stage 2 — Site and soil: best and worst ground

Verdict: **fully functional** (all gates pass). Evidence: source-verified.
Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `get_field_status`, `get_soil_report`, `recommend_lime`, `scout_field`; generated schemas via `tools/registry.ts#fallbackInputSchema`, ids/filters/paging for reads. |
| Registration / availability | `observe` domain entries phase `*`; field-work entries phase-gated (`M/A/E`). No potato-only registration shadow. |
| Handler → engine mutation | `soil.ts#createSoil`/`#updateSoilWithFlux`; `soil-grading.ts#soilGradingQualityFactor`/`#limeStaleStatus`; `crop-operations.ts#applyFieldOperationCompletion`. |
| Scheduler / Night caller | `agronomy.ts#createAgronomySystem` runs the field pass each tick; stone/trafficability/residue settle there. |
| Persisted state / invariants | `FieldState.soil` (texture, pH, compaction, stoneLoad, nitrogenKgHa), `field.lime`, `field.fieldHistory`; `state/invariants-*` bound soil numerics. |
| Observation / alert | `get_field_status` publishes soil class, pH, trafficability reason, stone load; `get_soil_report` publishes N/P/K and sufficiency; crust/plow/stone alerts in `observe-alerts.ts#fieldDecisionProjection`. |
| Ledger / NAV | soil N/P/K/compaction/stone contribute signed `scoring.ts#environmentalQualityBreakdown`; lime/field ops post via `ledger.ts#postLedgerEntry`. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Soil class yield multipliers, pH sufficiency, trafficability | `soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason` | source-verified | live and read by agronomy/plant/harvest gates |
| Stone is a bruise/internal-brown-spot hazard and is shown before commitment | `timing-curves.ts#collectPlantingWarnings` (`registry-work-order-planting.ts`, pushes `stone_load:…:pick_before_lifting` for potato); `harvestQualityOverlay` bruise from `field.stoneLoad`; `harvestToInventory` handling bruise | source-verified | live pre-commit warning + persisted bruise |
| Rotation interval 3 enforced | `crop-quality.ts#ROTATION_INTERVAL_YEARS.potato = 3`; `registry-work-order-planting.ts#collectPlantingWarnings` emits `rotation_interval_short` with inoculum | source-verified | priced warning; `field-history.ts#rotationAcceptance` never hard-refuses (agent free will) |
| Solanaceous predecessor raises blight/PVY/blackleg pressure | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS.potato = 'solanaceae'`, `#rotationPathogenPressure`; `agronomy.ts` feeds prior-potato count into `potatoBlightPressure` | source-verified | live for same-crop predecessors; only `potato` is catalogued in the solanaceous group today, so a tomato/pepper predecessor cannot exist in this crop set |
| Next-season plow required rather than silently optional | `registry-work-order-planting.ts` hard `PLOW_REQUIRED` gate when `field.plowRequiredNext === true` and no completed till this year; `crop-completion.ts#applyPlantCompletion` 0.85 penalty; `scheduler/carry-over.ts#plowObligationResumeDecision` holds paused followers | source-verified | hard gate live; `PLOW_REQUIRED` is a registered tool code (`tool-codes.ts`) |
| Frost pocket / hail swath microclimate | `weather.ts#fieldWeatherProfileForField`, `#frostPocketOffsetForProfile`, `#hailSwathIntensity`, `#hailDamageForField`; `crop-kill-gates.ts#evaluateCropKillGates` | source-verified | live |

No open findings in this stage. No claim of profitability or runtime success is made.
