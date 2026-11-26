# Stage 9 — Harvest execution and "grading"

For cover mixes there is no combine, test weight or moisture grade: execution is a termination/grazing work order depositing biomass/residue, and "grading" is the measured N credit, weed-pressure reduction and residue return. This stage checks that no grain machinery/grade is required, that `harvestToInventory` does not mint a saleable `cover_crop` lot, and that rejected termination rolls back rather than granting the service credit.

## Persona question

Does termination produce residue and measured soil effects instead of a grain lot, and can a rejected termination not silently pay the 5,000¢/ac credit?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| No `headerCoversCrop`/`combineLoss`/moisture grade required | source-verified | `createHarvestWorkOrder` rejects `cover_mix` as `UNPRICED_CROP` before header logic (`registry-work-order-harvest.ts:78-90`); `harvestGrade`/`drydownMoisture` not reached | Pass (no sale lot) |
| `harvestToInventory` guards `cover_crop` / unsellable class | source-verified | `engine/harvest.ts#harvestToInventory:418-469` (no class guard); live caller `crop-completion.ts:1152` is after cover early-return `:767` | **Fail (CM-09)** — latent, no live mint |
| Zoned harvest path mints a lot from `stand.cropId` with caller price | source-verified | `engine/crop-zones.ts:889-906` (realism_v1) | Partial (realism-only) |
| Termination deposits biomass/residue | source-verified | `crop-operations.ts:989-995` (residue = biomass × 0.6, zero for stand); `intercropping.ts:389` (companion residue) | **Fail (CM-02)** |
| Rejected termination rolls back / no service credit granted | source-verified | work-order activation/rollback in `runner/dispatcher.ts#invokeTool:798` and `invokeBatch:1557`; no service-credit writer exists at all | Pass (no credit to grant) |
| Grain handling class `cover_crop` has no moisture/sale path | source-verified | `catalog/grain-handling.ts:26` (`cover_crop` literal); no `cover_mix` grain profile consulted in cover path | Pass |

## Full trace

- **Public tool/action + schema:** `terminate_crop` (`field_id`, machine/operator), `harvest_field` (`field_id`, header options), `manage_harvest`, `activate_work_order`.
- **Registration/availability predicate:** `tools/registry.ts#TOOL_REGISTRY:380`, `#REQUIRED_TOOL_ARGS:277-282`, `#TOOL_BY_NAME:432`, `#availableToolsForState:498`; `harvest_field` refuses unpriced crop.
- **Handler:** `createTerminateWorkOrder` (`registry-work-orders.ts:1412`); `createHarvestWorkOrder` (`registry-work-order-harvest.ts:32`) rejects cover_mix at `:78-90`; `harvestToInventory` (`harvest.ts:418`) has ID/quantity/value validation but no crop-class guard.
- **Engine mutation:** `applyFieldOperationCompletion` (`crop-operations.ts:1000`) → `applyCoverTermination` (zero N/residue for stand); `applyCropWorkOrderCompletion` (`:1397`) `terminate_crop` effect clears stand (`:1431-1442`).
- **Scheduler/Night caller:** `scheduler/index.ts:1623,1674` applies both completion handlers; a rejected order is not marked complete so no mutation occurs.
- **Persisted state + invariants:** `assertStateInvariants` (`state/invariants.ts:89`), ledger balance (`ledger.ts#assertLedgerBalanced:214`); no cover-class lot invariant.
- **Observation/alert:** no grain-grade read for cover mixes; `get_field_status` publishes `weedSeedbank`/`residueKgHa` but the weed cut is not attributed to the mix.
- **Ledger/NAV settlement:** no `crop_sales` posting for cover_mix; `postLedgerEntry` (`ledger.ts:132`) would record a sale only if a lot existed (CM-09/CM-10). No service-credit posting (CM-01).
- **Exact source symbols:** `registry-work-order-harvest.ts:32,78`; `harvest.ts:418-469`; `crop-completion.ts:767,1152`; `crop-operations.ts:963,989,1000`; `crop-zones.ts:889`; `catalog/grain-handling.ts:26`; `dispatcher.ts:798,1557`; `ledger.ts:132,214`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Termination exposed; harvest correctly refused. |
| Reachable | Pass | No hidden prerequisite. |
| Executed | Partial | Termination executes with no effect; lot mint unreachable in standard. |
| Effective | **Fail** | No residue/biomass deposition from a cover_mix stand (CM-02). |
| Observable/recoverable | Partial | Rejection is safe; no measurement published. |
| Settled/durable | Fail | No durable residue/credit record. |
| Repeatable/economical | Fail | Nothing to repeat economically. |

## Stage verdict

- Technical support: **Partial** — sale-lot guard is effectively correct by early-return, not by explicit class check.
- Economic viability: **Not verifiable**.
