# Stage 5 — Management practices: best and worst (`sorghum`)

Gate result: **Partially functional**. Seedbed/downforce/spray/tillage/header mechanics are live and blocked work is recoverable, but the stubble-flag residue plan is unwired and there is no sorghum variety choice.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| `plantingSeedbedFactor`, `downForceEstablishmentFactor`, `sprayCoverageEfficacy`, `applySprayDriftComplaints`, `reiEntryOutcome` | `src/farmbench/engine/crop-interventions.ts:46,86,188,216,324` | source-verified | Effective |
| Interventions change persisted crop/soil state through work-order completion | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified | Executed, Settled |
| Blocked work stays recoverable (proposal + `enablingTool: activate_work_order`, no silent payment) | `src/farmbench/tools/registry-work-order-activation.ts#maybeActivateCropWorkOrder`; `lat.md/tool-domains#Work-order tools` (design map) | source-verified | Observable, Recoverable |
| No-till refuses a `till` order; invariant backstop | `src/farmbench/engine/tillage-policy.ts:75-103`; `src/farmbench/tools/registry-work-orders.ts:203-210`; `state/invariants-extra.ts:1443` | source-verified | Executed |
| Mulch/no-till residue credit reaches state for sorghum | `timing-curves.ts:825-835`; `crop-completion.ts:569-570`; `crop-operations.ts:1262-1267` | source-verified | Effective |
| Corn header lists `sorghum` in `crop_scope`; `headerCoversCrop` accepts it | `src/farmbench/catalog/data/equipment.json:710`; `src/farmbench/engine/machinery.ts:527-531` | source-verified | Reachable, Effective |
| Header binding at activation and configuration | `registry-work-order-activation.ts:837`, `registry/machinery-configure.ts:125,143` | source-verified | Executed |
| Combine settings bounded by `COMBINE_SETTING_WINDOWS` | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`, `:1061-1077`; `harvest.ts#combineSettingsInBounds:242` | source-verified | Effective |
| Spray label/PHI/REI blocks; rate/wind/drift advisory-only | `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`, `applySprayLabelChecks`; `lat.md/tool-domains#Work-order tools` | source-verified | Effective |
| No sorghum variety or saved-seed SKU alias | `engine/varieties.ts:29-98`; `catalog/data/varieties/varieties.json`; `catalog/data/products/seed.json:86-90` (seed product exists, no variety) | source-verified | Reachable |

## Full trace

1. **Public tool/action + schema.** `create_work_order`/`activate_work_order` carry `operation`, `fieldId`, `cropId`, `machineId`, `operatorId`, `seedRate`, `seedUnit`, `populationFactor`, `implementId`, `combine` settings (`cylinderConcaveMm`/`concaveClearanceMm`, `fanRpm`/`fanSpeedRpm`, `groundSpeedKph`, `rotorSpeedRpm`), `headerId`, `tillageSystem`; `manage_storage action=prep_bin`; `configure_machine` for header pairing. Aliases normalized by `normalizeToolArgKeys` (`registry-types.ts:276-282`).
2. **Registration/availability.** One registration per tool; capacity-gated activation (`capacityResourcesForState`), `hire_contractor` gated by `externalLaborAllowed` (`registry.ts:510`). No duplicate registration found by grep.
3. **Handler.** `maybeActivateCropWorkOrder` binds a qualified operator/machine (`checkMachineConfigure`, `headerCoversCrop` at `registry-work-order-activation.ts:837,852`) or returns a queued proposal with `workOrderId`, `workOrderStatus`, `enablingTool`. Spray labels gate via `applySprayLabelChecks`/`checkZoneSprayBlocks`.
4. **Engine mutation.** `applyCropWorkOrderCompletion` settles seed/soil/spray/fertilize/harvest effects; `applyFieldOperationCompletion` applies residue retention and policy-scaled fuel/wear; `establishmentBonusPct` persists on the field.
5. **Scheduler/Night caller.** `createSchedulerSystem` (`systems.ts:166`) advances orders, posts fuel/wear, gates crop completion; `trafficOverride` permits forced work with priced mud wear/fuel.
6. **Persisted state + invariants.** `state.workOrders[]`, `field.establishmentBonusPct`, `field.tillageSystem`, `machine.configure`, `field.sprayApplications`, `field.rei`; invariants `assertStateInvariants`, `assertCoverageInvariants`, `assertTillageSystem` (`invariants-extra.ts:1443`).
7. **Observation/alert.** `buildObservation` surfaces proposed orders naming `activate_work_order`, breakdown recovery naming `repair_machine`, paused orders and label blocks; `get_field_status` publishes `tillageSystem`, `rei`, `sprayApplications`, `trafficabilityReason`.
8. **Ledger/NAV settlement.** Seed, fertilizer, lime, crop protection, fuel, wear and custom work post through `postLedgerEntry` (`ledger.ts:132`); rejected/paused paths do not mint inventory or cash.
9. **Exact symbols.** `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`, `#sprayCoverageEfficacy`, `#reiEntryOutcome`, `tillage-policy.ts#tillageSystemForbids`, `machinery.ts#headerCoversCrop`, `#COMBINE_SETTING_WINDOWS`, `work-order-label-checks.ts#applySprayLabelChecks` — source-verified.

## Gate assessment

- **Exposed/Reachable:** pass with caveat — no named sorghum varieties.
- **Executed:** pass — blocked work queues with an activation path; no-till refuses `till`.
- **Effective:** partial — establishment/spray/residue are live; "stubble flag changes residue handling" is not (flags unread).
- **Observable/recoverable:** pass — specific codes and enabling tools.
- **Settled/durable:** pass.
- **Repeatable/economical:** technically pass; no fixed-seed cost proof for sorghum.

Stage verdict: **Partially functional** — management mechanics work; identity-driven residue/variety seams are absent. Findings F-04, F-10.
