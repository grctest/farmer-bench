# Stage 5 — Management practices: best and worst

**Stage verdict: Partially functional.** Interventions (seedbed, downforce, spray,
REI, calibration, label) mutate persisted state and scheduling binds resources; the
two headline sugar-beet-specific asks — a mandatory crop-scoped lifter and a mandatory
next-season plow — are both priced/warned rather than hard-enforced.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| Seedbed/downforce/spray efficacy | `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`, `#sprayCoverageEfficacy`, `#reiEntryOutcome` | source-verified | Effective |
| Calibration penalties | `src/farmbench/engine/calibration.ts#UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`, `#planterSeedErrorPct` | source-verified | Effective |
| Label / PHI / REI gates | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`; blocking reasons `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` | source-verified | Effective |
| Work order binds or queues | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; capacity `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified | Executed |
| Lifter crop-scope | `src/farmbench/catalog/data/equipment.json:773-792` (`kind: specialist`, `crop_scope:['sugar_beet']`); gate `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict:142-217` | source-verified | Effective (**fails**) |
| Activation header scope | `src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding:803-850` (crop_scope checked only when `headerId` supplied) | source-verified | Effective (partial) |
| Plow after harvest | `crop-completion.ts:1256-1295`, warning `registry-work-order-planting.ts:140` | source-verified | Effective (partial) |

## Full trace

- **Public tool / action + schema**: `plant_field`/`harvest_field` (`field_work`, `M/A`, args include `fieldId|cropId|machineId|operatorId|headerId|cylinderConcaveMm|fanRpm|groundSpeedKph|trafficOverride|frostOverride|forecastMinC`) at `src/farmbench/tools/registry/field-work.ts:375`, `src/farmbench/tools/registry-work-order-harvest.ts:60-304`; `activate_work_order` and `manage_sprayer` in `registry-work-orders.ts` / `registry-work-order-activation.ts`.
- **Registration / availability predicate**: one `harvest_field` entry per domain file; `availableToolsForState` gates by phase; machine-scope checks are in the handler, not the availability predicate.
- **Handler**: `createHarvestWorkOrder` checks stand maturity (`CROP_NOT_MATURE`, `registry-work-order-harvest.ts:65-71`), trafficability (`:72-74`), priced crop (`UNPRICED_CROP`, `:78-91`), header compatibility when a header is supplied (`:110-159`), combine setting bounds (`:181-219`), frost gate (`:236-273`), then `maybeActivateCropWorkOrder(...,{requireRunnable:true})` (`:280-282`).
- **Engine mutation**: work order bound/queued with machine+operator; completion settles stand into lot and soil (`crop-completion.ts`), posts fuel/wear ledger in `runScheduler`.
- **Scheduler / Night caller**: `runScheduler` (`scheduler/index.ts`) uses the same `machineCapabilityVerdict` for auto-dispatch and activation (per `lat.md/v6-remediation.md#Night and work-order wiring`); Night domain passes in `src/farmbench/engine/labor-system.ts#runNightDomainPasses`.
- **Persisted state + invariants**: `WorkOrderState.effectData`, machine `headerId`, `FieldState.plowRequiredNext`; invariants couple operation↔`effectData.kind`.
- **Observation / alert**: `observe.ts#buildObservation` surfaces proposed orders naming `activate_work_order` with machine/operator; `get_field_status` warns `plowRequiredNext`, `stoneLoad`, `rei`.
- **Ledger / NAV settlement**: fuel/wear/chemical costs posted by scheduler and completion; no caller price enters (SV).
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass | Orders bind or queue with actionable enabling tool. |
| Executed | Pass | Synchronous mutations + scheduler path live. |
| Effective | **Fail for lifter; partial for plow** | Generic harvester with `harvest` capability passes when no header bound (`machine-capability.ts:202-217`); catalog-wide `.some()` not owned machine (SB-02). Plow is a 0.85 penalty (SB-04). |
| Observable/recoverable | Pass | Blocked work returns specific codes (`IMPLEMENT_INCOMPATIBLE`, `FROST_RISK`, `FIELD_NOT_TRAFFICABLE`) and enabling tools. |
| Settled/durable | Pass |  |
| Repeatable/economical | Pass (tech) | Lifter costs 8.5M¢ + 35-day lead (catalog), a real capital decision. |

Findings: **SB-02**, **SB-04**.
