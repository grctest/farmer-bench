# Stage 5 — Management practices: best and worst

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** Each intervention mutates
persisted state; blocked work stays recoverable; mulch/no-till residue, label/PHI/REI,
bee hazard, calibration and no-till refusal are all live.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 33,500 seeds/ac, 0.955 final stand | S | `catalog/data/crops/corn.json:33-39` |
| Seedbed/downforce establishment factors | S | `engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `lat.md/crop-operations.md:11` |
| `MULCH_BONUS_CROPS` includes corn and reaches settlement | S | `timing-curves.ts#825`; `crop-completion.ts:569` |
| No-till field refuses `till` order | S | `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS:75-83`, `#tillageConflictReason:86`; `tools/registry-work-orders.ts:203-210`; `invariants-extra.ts:1443` |
| `beeHazardYieldFactor` 0.88 gated on foraging colonies + bloom spray | S | `crop-quality.ts#beeHazardYieldFactor:841`; `crop-completion.ts:1090-1107` |
| Spray label/PHI/REI blocking taxonomy | S | `tools/work-order-label-checks.ts#isBlockingLabelReason`, `#BLOCKING_LABEL_REASONS` (`lat.md/tool-domains.md:29`) |
| Machine calibration / implement compatibility | S | `machinery.ts#checkMachineConfigure`; `scheduler/machine-capability.ts:56`; `machinery-system.ts:778-821` |
| Rejected work rolls back rather than paying and forgetting | S | `runner/dispatcher.ts#invokeBatch` (transactional), `invokeToolCore:881`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` |

## Full trace

- **Public tool / action + schema.** `plant_field`, `spray_field`, `fertilise_field`,
  `till_field`, `apply_lime`, `harvest_field`, `check_machine_configure`,
  `set_tillage_system`, `manage_shop`: field_work, machinery and operations entries in
  `tools/registry.ts#TOOL_REGISTRY:380` (groups in `field-work.ts`, `machinery-configure.ts`,
  `shop.ts`). Closed schemas declare `dry_run` for dry-run domains
  (`tools/registry.ts#exportToolSchemas:586-630`; `lat.md/tool-domains.md:13-17`).
- **Registration / availability predicate.** One entry per name (`registry.ts:432`);
  capacity and enabling predicates in `availableToolsForState:498`. Crop-work tools bind a
  runnable machine/operator or queue with `enablingTool:'activate_work_order'` instead of
  charging a `proposed` order (`lat.md/scheduler.md:67`, `agent-readiness.md:113-116`).
- **Handler.** `tools/registry-work-order-planting.ts` builds planting effects with
  `germinationFactor:928`, `seedLotPlantingEligibility:740`, `seedSkuGateMet:821`,
  `rankVarietiesCanonical:1091`; activation re-checks gate at
  `tools/registry-work-order-activation.ts:341,355-356,837`. Spray handlers run
  `tools/work-order-label-checks.ts#applySprayLabelChecks`.
- **Engine mutation.** `engine/crop-completion.ts#applyCropWorkOrderCompletion` settles
  plant/spray/fertilize/harvest into `field.cropStand` and graded inventory lots;
  `crop-operations.ts#applyFieldOperationCompletion:1091-1106` applies residue retention
  and scaled fuel/wear and refuses forbidden operations; `crop-interventions.ts` grades
  seedbed/downforce/drift/REI. `postStewardshipFine`
  (`specialty-contracts.ts:550`) posts a real fine for saved trait seed.
- **Scheduler / Night caller.** `engine/scheduler/index.ts#createSchedulerSystem` binds
  qualified operators, enforces daylight/qualification/truck slots and posts fuel/wear;
  `runNightDomainPasses` (`labor-system.ts`) advances owner-only night domains;
  `machinery-system.ts:778-821` applies calibration/rotor loss once per lot
  (`combineLossApplied` guard at `crop-completion.ts:1162`).
- **Persisted state + invariants.** `field.cropStand`, `field.tillageSystem`,
  `field.sprayApplications`, `field.rei`, `machine.combineSettings`, `workOrders`
  (`state/field-state.ts`, `state/land-state.ts`); `assertStateInvariants:89`,
  `invariants-extra.ts:1443`, `assertCoverageInvariants` (`scheduler/work-orders.ts`).
- **Observation / alert.** `get_field_status` publishes population, `crustLossPct`,
  `sprayApplications`, `rei`, `tillageSystem`, `stones`, `compaction`
  (`observability.ts:269-311`). `buildObservation` surfaces proposed orders naming
  `activate_work_order` and breakdown recovery (`lat.md/tools.md:19-24`).
- **Ledger / NAV settlement.** Fuel/wear/chemicals/post fines post via
  `ledger.ts#postLedgerEntry:132`; `scoring.ts#scoreFarmRun:813` carries machine condition
  and standing-crop value. Rejected work returns a typed code with no mutation
  (`tool-codes.ts#classifyToolError`, `dispatcher.ts:1156-1179`).
- **Exact symbols.** `crop-completion.ts:526,569,1090-1107,1162`;
  `crop-operations.ts:1091-1106`; `tillage-policy.ts:75-113`;
  `registry-work-orders.ts:203-210`; `crop-quality.ts:841`; `machinery-system.ts:778-821`.

## Gate assessment

Exposed ✓ · Reachable ✓ (capacity-bound) · Executed ✓ · Effective ✓ ·
Observable+recoverable ✓ (specific codes, activation paths) · Settled+durable ✓ ·
Repeatable+economical — not runtime-probed.
