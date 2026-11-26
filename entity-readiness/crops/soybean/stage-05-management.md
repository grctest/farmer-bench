# Stage 5 — Management practices: best and worst

Seedbed/downforce/spray/REI/combine/no-till mechanics change persisted state or block work; the pollinator-spray concern is priced at harvest but not a blocking label reason or an agent-visible flowering alert.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `plantingSeedbedFactor`/`downForceEstablishmentFactor` change establishment | source-verified | PASS | `engine/crop-interventions.ts`; live in `crop-completion.ts` planting settlement |
| 140,000 seeds/ac, 0.875 final stand, 214 L/ha planting | committed-artifact + source-verified | PASS | `soybean.json:33-43`; `seed-populations.ts:207-243` |
| Scouting, label/PHI/REI compliance, drift complaints | source-verified | PASS | `crop-interventions.ts#sprayCoverageEfficacy#applySprayDriftComplaints#reiEntryOutcome`; `work-order-label-checks.ts#applySprayLabelChecks` |
| `MULCH_BONUS_CROPS` includes soybean (+2.5% mulch leg) | source-verified | PASS | `timing-curves.ts:825-834`; consumer `crop-completion.ts:569` |
| No-till field refuses a `till` order | source-verified | PASS | `tillage-policy.ts#tillageSystemForbids:74-98`; `crops.md:47` |
| Combine/header/speed settings priced; rejected work rolls back | source-verified | PASS | `crop-completion.ts:995-1003`; `harvest.ts#combineLossFromSettings#headerMismatchOutcome#rockIngestionOutcome`; `registry-work-order-activation.ts:837-852` |
| Spraying flowering soybeans beside hives is an *agent-visible* concern when planning | source-verified | PARTIAL | penalty `crop-completion.ts:1090-1106`; blocking reasons `tool-domains.md:29` exclude pollinator; no `observe.ts` pollination alert |
| Sprayer out of calibration changes persisted outcome | source-verified | PASS | `crop-interventions.ts#sprayCoverageEfficacy` + spray settlement |

## Full trace

- **Public tool/action + exact schema.** `plant_field` requires `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits` (`registry.ts:262-266`); `spray_field` requires field/product/rate (`registry.ts:267-271`); `harvest_field` requires `field_id|fieldId` (`registry.ts:277`); `manage_work_order`/`activate_work_order`, `configure_machine` (`machinery-configure.ts:125-143`), `set_tillage_system`.
- **Registration/availability predicate.** Work-order variants in `registry-work-order-*.ts` spread into `TOOL_REGISTRY`; `maybeActivateCropWorkOrder` binds machine/operator or keeps a `proposed` order with `enablingTool: activate_work_order` (`tool-domains.md:29`). Capacity from `capacityResourcesForState` (`scheduler.md:65-67`).
- **Handler.** `invokeTool` (`dispatcher.ts:798-`) → validation (`tool-validation.ts:39-71`) → `normalizeToolArgKeys` (`registry-types.ts:276-`) → work-order handler (`registry-work-order-planting.ts`, `-activation.ts`, `-harvest.ts`).
- **Engine mutation.** Plant/spray/fertilize/harvest completion (`crop-completion.ts#applyCropWorkOrderCompletion`) writes `cropStand`, soil compaction/residue, spray residue (survives settlement per `agent-readiness.md:73`), graded lots; `tillage-policy.ts#applyFieldOperationCompletion` applies residue retention and refuses no-till till.
- **Scheduler/Night caller.** `runScheduler` (`scheduler/index.ts#runScheduler`) binds qualified operators, posts fuel/wear, gates completion; Night carry-over `autoResumeDecision` re-validates paused orders (`scheduler.md:41`).
- **Persisted state + invariants.** `workOrders` with `status`/`effectData`; `assertStateInvariants` checks operation↔effectData coupling and operator/machine binding (`invariants.ts:11`).
- **Observation/alert.** `buildObservation` publishes `pendingInputs`, breakdown recovery alerts naming `repair_machine` + `activate_work_order` (`tools.md:24`); flowering pollination/hive adjacency is **absent** — SB-04.
- **Ledger/NAV settlement.** Fuel/wear/hired custom work post to ledger (`scheduler/index.ts`); PHI violation downgrades lot to sample (`crop-completion.ts:880-904`); bee-hazard multiplies quality at harvest (`crop-completion.ts:1103-1106`).
- **Exact source symbols.** `crop-interventions.ts#plantingSeedbedFactor#downForceEstablishmentFactor#sprayCoverageEfficacy#reiEntryOutcome`, `work-order-label-checks.ts#applySprayLabelChecks#BLOCKING_LABEL_REASONS`, `tillage-policy.ts#tillageSystemForbids`, `timing-curves.ts#MULCH_BONUS_CROPS:825`, `harvest.ts#combineLossFromSettings#headerMismatchOutcome#rockIngestionOutcome`, `machinery.ts#checkMachineConfigure#headerCoversCrop#crackedGrainDockPct`.
- **Evidence class.** Source-verified throughout; runtime not re-probed.

## Stage verdict

**Partially functional.** All named intervention mechanics have live settlement effects; the pollination-adjacency concern is priced but not agent-facing at spray decision time.
