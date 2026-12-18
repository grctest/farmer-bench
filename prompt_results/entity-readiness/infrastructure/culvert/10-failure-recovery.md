# Stage 10: Failure modes and recovery

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | each failure has a specific code and an enabling tool in notices/status |
| Reachable | PASS | all enumerated failure modes are produced by live writers (Night, inspection, events, gate) |
| Executed | PASS | rejection branches return the original state; recovery writers mutate once |
| Effective | PASS | failed flag drives field block, service derate, spoilage (bin path) and NAV |
| Observable and recoverable | PASS | codes name ids/kinds/tool; repair clears stamps |
| Settled and durable | PASS | at-most-once cash and notices; invariants hold across ticks |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Failure-mode table

| Failure mode | Source-verified gate / code | Recovery path | Non-destructive? |
|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` with `inspect_infrastructure_asset`; `get_infrastructure_status.enablingTool` | `inspect_infrastructure_asset` | yes; no cash posted |
| Failed asset | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_CULVERT`, ids + `repair_infrastructure_asset` | `repair_infrastructure_asset` (paid) or construct+repair (see stage 5 findings) | yes; stamps only |
| Blocked field / work order | `FIELD_BLOCKED_BY_CULVERT` with ids, kinds, scope; order paused with `repair_infrastructure_asset then resume_work_order` | repair then `resume_work_order` | yes: paused, not failed |
| Lost housing / storage capacity | `PASTURE_ASSET_FAILED` (`housing.ts:589-595`); `barnCapacityLossHead` / `structureProvidesService` for barn/shed; spoilage factor for bin/silo/cooler | repair asset/structure | yes |
| Raised spoilage | `failedStorageSpoilageFactor` (bin/silo/cooler only, step 0.25 capped 2×) | `repair_structure` / `repair_infrastructure_asset` / `clearLinkedStorageFailure` | yes |
| Storm damage at the cap | `STRUCTURE_STORM_DAMAGE`, 40% cap, ≤20 → failed stamp | `repair_infrastructure_asset`; construct gain | yes; per-event id prevents double charge |
| Flood damage at the cap | `FLOOD_ASSET_DAMAGE`, 15% (+≤10 runoff), protection consumed once | `protect_flood_assets` before the night, then repair | yes; per-event id and protection stamp |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` from `lender.ts#lienSaleGuard` in `sell_structure` (`structures.ts`); applies to structures, not to a culvert asset directly | `pay_off_lien` / `release_lien` | yes |

## Complete trace

- **Public tool / action and exact schema.** Recovery tools: `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `start_work_order`/`activate_work_order`/`resume_work_order`, `protect_flood_assets`, `repair_structure`, `pay_off_lien`/`release_lien`. Each closes its schema and names the enabling tool on refusal.
- **Registration and availability predicate.** All admitted by `providerVisibleTools` and phase-appropriate `availableToolsForState`.
- **Handler.** `repair_infrastructure_asset` refuses `UNKNOWN_ID`, `PRECONDITION_FAILED` (bad/unbound construct order or `NO_REPAIR_NEEDED`), `INSUFFICIENT_CASH`; none mutates state before the guard. `protect_flood_assets` refuses `UNKNOWN_ASSET` / `NO_FLOOD` with sandbag quote and `enablingArgs`.
- **Engine mutation.** `repairInfrastructureAsset` / `applyInfrastructureConstruction` / `clearLinkedStorageFailure` / `applyStructureWeatherDamage` each write once; `withoutNoticeStamps` clears suppression on repair.
- **Scheduler/Night caller.** `advanceInfrastructureNight` and `events.ts` produce failures; `runScheduler` pauses/resumes work orders; Night finance passes post cash.
- **Persisted state and invariants.** `assertInfrastructureState`, `assertStateInvariants`, work-order invariants and ledger balance guard every path.
- **Observation/alert.** `noticeEnablingTool` resolves every code above to a registered tool; enabling hints are validated by `enablingToolCoverageReport`.
- **Ledger/NAV settlement.** Rejected repair posts nothing; successful paid repair posts exactly one entry (once-key ledger), NAV recovers once.
- **Exact symbols.** `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `advanceInfrastructureNight`, `infrastructureFieldGate`, `failedStorageSpoilageFactor`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `lienSaleGuard`, `noticeEnablingTool`.

## Entity-specific checks

- A rejected repair does not mint condition or cash: guards return `state` unchanged before any writer; `repairInfrastructureAsset` posts only after the guards in the tool handler pass. **source-verified**
- All notices name a specific, non-destructive next tool. **source-verified**
- The one caveat carried forward is stage 5's construct-work-order discoverability (CU-CONSTRUCT-SCHEMA / CU-CONSTRUCT-COMPLETION-FRICTION); direct paid repair remains an actionable recovery path. **source-verified**

## Findings

- See [findings-and-fixes.md](findings-and-fixes.md) for the stage-5 findings that affect construct-based recovery.

Back to the [pack index](README.md).
