# Stage 5 — Management practices: best and worst

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `plant_field`, `spray_field`, `harvest_field`, `fertilise_field`, `irrigate_field`
  (`field-work.ts#fieldWorkToolEntries`), `manage_bees` (apiary),
  `manage_sprayer`/`scout_field`, `set_tillage_system`,
  `activate_work_order`/`resume_work_order` (`scheduler.ts#schedulerToolEntries`).
- Schemas admit per-order settings (depth/downforce/population/combine settings),
  aliases normalised by `registry-types.ts#normalizeToolArgKeys`; caller
  capacity/price attestations echoed as `ignoredArgs`.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| Seedbed/downforce/depth change establishment | `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `timing-curves.ts#PLANTER_DEPTH.canola = 0.75 in, lossPerIn 0.3`; `crop-completion.ts` uses seedbedFactor/setupFactor (lines 1027–1062) | source-verified |
| 0.65 final-stand fraction used (not 0.85/0.9 default) | `crop-completion.ts#applyPlantCompletion` lines 1025–1026: `yieldPopulationFactor = planterPopulationFactor * typical_final_stand_fraction (0.65)`; canola target 393,250/ac | source-verified |
| 7 L/ha planting operations priced / calibration magnifies tiny-seed error | `crop-interventions.ts#downForceEstablishmentFactor`, `machinery.ts#machineFuelBurnL`, `physics.ts#planOperation`; planter population error folded by `machinery-system.ts`/`crop-completion.ts` | source-verified |
| Hire hive = real capacity input boosting yield | `manage_bees` contract/placement → `effectiveHives` → `agronomy.ts` flowering pollination → `phenology.ts` biological yield; no notice-only boost | source-verified |
| Scout-before-spray, label/PHI/REI compliance | `application-constraints.ts#weedStageFromSeedbank`, spray refusal `SCOUT_REQUIRED`/`enablingTool: scout_field`; `work-order-label-checks.ts#applySprayLabelChecks` blocking reasons PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED | source-verified |
| Spray-at-flowering with hives penalised | `crop-quality.ts#beeHazardYieldFactor`, `crop-completion-harvest.ts#harvestBeeHazardFactor` | source-verified |
| Sprayer/planter out of calibration priced | `sprayer-hygiene.ts#sprayEfficacyMultiplier`, `crop-interventions.ts#sprayCoverageEfficacy`, `agronomy-spray-efficacy.ts#sprayEfficacyForField`, `machinery.ts#checkMachineConfigure` | source-verified |
| No-till refuses a `till` order | `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason`; `crop-operations.ts#applyFieldOperationCompletion` refuses a till order on a no-till field | source-verified |
| Residue plan persisted | `crop-operations.ts#applyFieldOperationCompletion`, `tillage-policy.ts#tillagePolicySettlement`, `harvest-logistics.ts#setStrawFate` | source-verified |

## Complete trace

- **Registration/availability:** field-work verbs phase M/A/E with capacity
  binding; `manage_bees` gated to apiary; `set_tillage_system` in operations.
- **Handler → engine mutation:** each intervention writes persisted field/stand
  state (`seedbedPrepared`, `prescriptions`, `cropStand`, `moaResistance`,
  `tillageSystem`) through `crop-operations.ts#applyFieldOperationCompletion`
  or the apiary handlers; blocked work stays queued with an enabling tool.
- **Scheduler/Night:** work orders bound/queued by
  `registry-work-orders.ts#maybeActivateCropWorkOrder`; scheduler dispatch
  applies physics/fuel/wear; Night spreads resistance/carryover.
- **Persisted state/invariants:** field+stand seams validated by
  `assertStateInvariants`; one-shot stamps prevent double-charge.
- **Observation/alert:** `fieldDecisionProjection`, scouting advice, resistance
  alerts, pollination deficit, work-order recovery alerts (breakdown/weather).
- **Ledger/NAV:** labelled costs (seed, chemical, hive fee, fuel, labour) posted
  once by order id; quality changes flow to lot value at harvest.
- **Repeatability:** replay-safe once keys; guard paths (untrafficable field,
  bloom spray, no-till till) refuse without silent payment.

No open finding unique to this stage.
