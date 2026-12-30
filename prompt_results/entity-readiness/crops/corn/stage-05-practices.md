# Stage 5 — Management practices: best and worst

**Outcome:** fully functional (source-verified).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Reference seed rate 33,500 seeds/ac, final-stand 0.955, population window validated at booking | source-verified | `crops/corn.json`; `catalog/seed-populations.ts#seedPopulationForCrop`, `#seedPopulationBandFor`; `tools/registry-work-order-planting.ts` | pass |
| Seedbed quality and down-force establishment factors | source-verified | `engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`, `#SEEDEBED_ESTABLISHMENT_BONUS_PCT` | pass |
| Depth / population / planter calibration error feed the stand | source-verified | `engine/timing-curves.ts#planterDepthFactor`, `#populationYieldFactor`; `engine/crop-completion.ts` (planting completion) | pass |
| Scouting required before a spray (ENABLING_TOOL_REQUIRED, SCOUT_REQUIRED) | source-verified | `tools/registry/field-work.ts#fieldWorkToolEntries` (`spray_field`); `engine/application-constraints.ts`; `tools/registry/field-work-resistance.ts#sprayThresholdBlock` | pass |
| PHI / REI / label compliance, `reiEntryOutcome` | source-verified | `engine/crop-protection-labels` (label register); `engine/crop-completion-harvest.ts` (`phiViolated`); `engine/crop-interventions.ts#reiEntryOutcome` | pass |
| Sprayer calibration, over-application/overlap efficacy haircut | source-verified | `engine/sprayer-hygiene.ts#sprayEfficacyMultiplier`; `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` | pass |
| Combine mismatch, flat settings, rock ingestion | source-verified | `engine/harvest.ts#combineLossFromSettings`, `#headerMismatchOutcome`, `#rockIngestionOutcome`; `tools/registry-work-order-harvest.ts` | pass |
| Flowering spray beside foraging hives → 0.88 factor | source-verified | `engine/crop-quality.ts#beeHazardYieldFactor`; `engine/crop-completion-harvest.ts` (`harvestBeeHazardFactor`) | pass |
| Mulch/no-till residue credit includes corn | source-verified | `engine/timing-curves.ts#MULCH_BONUS_CROPS` (includes `corn`, `corn_early`); `engine/crop-completion.ts` (`mulchBeforeTill` +2.5%) | pass |
| No-till field refuses a `till` order | source-verified | `engine/tillage-policy.ts#tillageSystemForbids`, `#TILLAGE_FORBIDDEN_OPERATIONS.no_till`; `tools/registry-work-orders.ts` (`TILLAGE_SYSTEM_CONFLICT`); `engine/state/invariants-extra.ts#assertTillageSystem` | pass |
| Blocked work is recoverable (queue/activate/pause/cancel/resume) | source-verified | `tools/registry/scheduler.ts#schedulerToolEntries`; `engine/scheduler/work-orders.ts` | pass |

## End-to-end trace

- **Tools**: `plant_field` (11), `spray_field` (15), `fertilise_field` (16),
  `harvest_field` (18), `scout_field` (`M/A/E`), `start_work_order`/`activate_work_order`
  (scheduler), `configure_machine` (`machinery`).
- **Handler**: `createPlantingWorkOrder` validates population band and trafficability;
  `createSprayWorkOrder`/`applySprayWorkOrder` validate label, PHI/REI, scouting and
  drift; `createHarvestWorkOrder` validates header/combine settings; `applyPlantCompletion`
  computes `plantingSeedbedFactor`/downforce and stamps the stand.
- **Engine mutation**: `engine/crop-operations.ts` settles till/mulch/roll/weed and
  fertiliser; `engine/crop-completion.ts` settles planting; `engine/harvest.ts` prices
  combine loss; `engine/agronomy-spray-efficacy.ts` grades each spray pass.
- **Scheduler/Night**: work orders bind to machine/operator and run to completion;
  blocked orders remain `queued`/`proposed` with activation tools and never post cash.
- **Persisted state**: `cropStand` population/stage, `residueKgHa`, `compaction`,
  `tillageSystem`, spray records, machine `combineSettings`/`calibrationDays`.
- **Observation**: field status publishes establishment, population, emerged vs target,
  replant recommendation, damage and work-window status.
- **Ledger/NAV**: fuel, seed, crop protection, repairs and contractor fees post on
  completion; machinery and seed inventory are NAV assets.
- **Invariants**: work-order effect idempotency, machine capability and tillage policy.
