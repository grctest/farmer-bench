# Stage 5 — Management practices: best and worst

**Verdict: Partially functional.** Seedbed, downforce, calibration, mulch/no-till residue, label/PHI/REI compliance and work-order binding are wired into persisted state. The Feekes-timed fungicide is not distinguishable from an arbitrary calendar spray (WW-03), and blocked work recovery depends on the general activation path rather than a wheat-specific path.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| Seedbed/downforce change establishment | `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; consumed at `crop-completion.ts:577-608` | source-verified | Effective | pass |
| 1.35M seeds/ac and 0.85 final stand are recorded and consumed | `seedPopulationForCrop` (`w3-read-tools.ts#seedPopulationGuideTool`), `winter_wheat.json:39`; stand population factor at `crop-completion.ts:640-653` | source-verified | Effective | pass |
| 308 L/ha planting rate is published but not physically modelled as a rate | `winter_wheat.json:40-43` only; no engine consumer of `fs25_reference_seed_rate` | source-verified | Effective | partial |
| Fungicide at Feekes 10.5.1 changes persistence and grade | `crop-operations.ts#applySprayWorkOrderCore` persists spray residues; `crop-completion.ts:1036-1058` reads them | source-verified | Effective | partial (no stage gate — WW-03) |
| Calendar spray cannot substitute for Feekes spray | no growth-stage check on fungicide; any fungicide sets `sprayedAtHead` | source-verified | Executed | **fail** (WW-03) |
| Scout-before-spray and label/PHI/REI compliance | `crop-operations.ts#hasRecentScouting` (`:569`), `work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS` (PHI/REI/PLANT_BACK/BUFFER hard blocks), `reiEntryOutcome` | source-verified; committed-artifact `lat.md/tool-domains.md:29` | Executed | pass |
| `MULCH_BONUS_CROPS` residue credit reaches state | `timing-curves.ts:825` → `crop-completion.ts:566-574`; `crop-operations.ts#applyFieldOperationCompletion` | source-verified | Effective | pass |
| `no_till` field refuses a `till` order | `tillage-policy.ts#tillagePolicyFor` + `TILLAGE_POLICIES.no_till.blockedOperations:81`; `lat.md/crops.md:47` committed-artifact | source-verified + committed-artifact | Executed | pass |
| Blocked work remains recoverable, not paid-and-forgotten | `registry-work-orders.ts#maybeActivateCropWorkOrder` keeps `proposed` orders with `enablingTool: activate_work_order`; `observe.ts` surfaces machine-breakdown recovery alerts | source-verified; committed-artifact `lat.md/tool-domains.md:29`, `lat.md/tools.md:21-23` | Observable | pass |
| Sprayer out of calibration changes efficacy | `crop-interventions.ts#sprayCoverageEfficacy`, `subLabelRateOutcome`, `fieldMoaResistance` in `crop-operations.ts:549-569` | source-verified | Effective | pass |
| Unmatched header fails at order creation | `scheduler/machine-capability.ts#headerCoversCrop:56`, `machinery.ts#headerCoversCrop:527`, `registry-work-order-activation.ts:837` | source-verified | Executed | pass |

## Full trace

**Public tool/action + exact schema.** `plant_field` requires `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits`; `spray_field` requires `field_id|fieldId`, `product_id|productId`, `rate_l_ac|rateLPerAc` (`registry.ts#REQUIRED_TOOL_ARGS:262-271`); `harvest_field` requires `field_id|fieldId`; `set_tillage_system`, `manage_harvest`, `activate_work_order` are the enabling tools. (source-verified)

**Registration/availability predicate.** Each is one entry in a domain group (`fieldWorkToolEntries`, `schedulerToolEntries`, etc.) spread into `TOOL_REGISTRY`; uniqueness asserted at `registry.ts:432-441`. `providerVisibleTools():520` hides placeholders only; phase `*` keeps them reachable. Capacity binding is at `registry-work-order-activation.ts#maybeActivateCropWorkOrder`: orders without machine+operator stay `proposed` and are not charged. (source-verified)

**Handler.** `createPlantingWorkOrder` (`registry-work-order-planting.ts`), `createHarvestWorkOrder` (`registry-work-order-harvest.ts`), `applySprayWorkOrder` (`crop-operations.ts:867`), `applyFieldOperationCompletion` (`crop-operations.ts`). Label checks at `work-order-label-checks.ts#applySprayLabelChecks`. (source-verified)

**Engine mutation.** Planting writes `field.cropStand` via `createCropStand` (`crop-completion.ts:640-678`), consumes seed inventory (`registry-work-order-planting.ts:674-695`), and posts cost. Spraying consumes product inventory and posts `crop_protection`, records `sprayApplications`, `sprayDamage`, resistance and residues. Till/mulch mutate residue and compaction via `tillage-policy.ts` multipliers. (source-verified)

**Scheduler/Night caller.** `scheduler/index.ts#runScheduler` binds qualified operators, posts fuel/wear, gates crop completion via `applyCropWorkOrderCompletion`; registered before agronomy in `systems.ts:166-178`. Overdue/paused orders carry over (`scheduler/carry-over.ts#autoResumeDecision`). (source-verified)

**Persisted state + invariants.** `WorkOrderState.effectData` carries `growthStageAtApplication` (`scheduler/work-orders.ts:119`), seed lot, settings, header id; `assertStateInvariants` and `invariants-foundation.ts:741-742` validate the growth-stage enum. Residues survive work-order settlement (`lat.md/agent-readiness.md:73` committed-artifact). (source-verified)

**Observation/alert.** `get_field_status` publishes `sprayApplications`, `rei`, `tillageSystem`, `crustLossPct`, `replantRecommended`, trafficability (`observability.ts:295-310`); `observe-alerts.ts` emits actionable deadlines/enabling tools. (source-verified)

**Ledger/NAV settlement.** Every mutation posts a balanced entry through `ledger.ts#postLedgerEntry` (seed, spray, fuel/wear, custom hire); `assertLedgerBalanced` is checked at each state check (`lat.md/finance.md:9-11` committed-artifact). (source-verified + committed-artifact)

**Exact source symbols.** `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`, `#sprayCoverageEfficacy`; `crop-operations.ts#applySprayWorkOrderCore:460`, `applyFertilizerWorkOrder:180`, `:1278` (`bale_straw`); `tillage-policy.ts:46,81`; `work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS`; `registry-work-orders.ts#maybeActivateCropWorkOrder`; `scheduler/machine-capability.ts#headerCoversCrop:56`; `crop-completion.ts:566-678,1036-1058`. (source-verified)

**Findings touching this stage.** WW-03 (High), WW-05 (High). See `findings-and-fixes.md`.
