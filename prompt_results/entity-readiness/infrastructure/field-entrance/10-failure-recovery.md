# Stage 10: Failure modes and recovery

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | Refusal codes are registered (`tool-codes.ts`) and enabling tools provided on each rejection. |
| Reachable | PASS | Each guard is reachable through a public tool or the Night/scheduler path. |
| Executed | PASS | Guards return structured codes before mutation; non-destructive early returns. |
| Effective | PASS | Rejected repairs mint no condition and no cash; a failed entrance blocks work until repaired. |
| Observable and recoverable | PASS | Every refusal names the next enabling tool; repair/inspect/resume paths exist. |
| Settled and durable | PASS | Guard-path state unchanged; ledger balanced on accepted paths. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed. |

## Complete trace

- **Public tool / action / schema.** `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`, `protect_flood_assets`, work-order lifecycle tools.
- **Registration & availability predicate.** M/A/E for mutations, `'*'` for reads; one registration each; no placeholders.
- **Handler / engine mutation / guard codes (source-verified):**
  - Overdue inspection: Night emits `INFRASTRUCTURE_INSPECTION_DUE` with `inspect_infrastructure_asset` (`infrastructure-assets.ts:3213-3218,3291-3302`); inspection requires a run seed, else `VALIDATION_ERROR` (`registry/infrastructure.ts:270-276`).
  - Failed asset: Night sets `failed` with 15-point loss and emits `INFRASTRUCTURE_FAILED` plus kind code with ids and `repair_infrastructure_asset` (`infrastructure-assets.ts:3197-3205,3281-3317`).
  - Blocked field: `scheduler/index.ts:969-1001` pauses the order with `FIELD_BLOCKED_BY_FIELD_ENTRANCE`, ids/kinds/scope and `repair_infrastructure_asset ... then resume_work_order`; queued/resume paths skip while blocked (`:1250,1812,1890`).
  - Lost housing/storage capacity: `barnCapacityLossHead` (`infrastructure-assets.ts:1172-1178`) used by `housing.ts:470`; `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1203-1231`) used by `storage.ts:2435` and `market-system.ts:631` — neither is a field_entrance path; recorded as the separate infrastructure failure modes the prompt enumerates.
  - Raised spoilage: `FAILED_BIN_SPOILAGE_STEP = 0.25`, capped at 2× (`:1188-1231`).
  - Storm damage at the cap: `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`infrastructure-assets.ts:123,1329-1334`), flood cap 15 (`:126,1753-1758`).
  - Lien-blocked sale: `sell_structure` uses `lienSaleGuard` and returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` (`tool-plumbing.md` structure sale path; `tools/registry/structures.ts#structureInUse`). A field_entrance is not sold through this tool.
  - Full inventory: `RECORD_CAP_EXCEEDED` with `get_infrastructure_status` enabling tool (`registry/infrastructure.ts:171-181`).
  - Unknown field/id: `UNKNOWN_FIELD`/`UNKNOWN_ID` with `get_fields` or asset id (`registry/infrastructure.ts:155-167,313-315`).
  - Insufficient cash: `INSUFFICIENT_CASH` with `borrow_operating_line` (`registry/infrastructure.ts:184-193,384-393`).
  - No repair needed / stale construct: `NO_REPAIR_NEEDED`, `NO_CONSTRUCT_REMAINING`, `PRECONDITION_FAILED` with `start_work_order` (`registry/infrastructure.ts:330-344,354-364,377-383`).
- **Non-destructive guarantee.** `repairInfrastructureAsset` early-returns when `failed !== true && conditionPct >= 100` (`infrastructure-assets.ts:1014`), and the tool checks cash before calling it (`registry/infrastructure.ts:384-393`); `applyInfrastructureConstruction` early-returns on duplicate work order or full condition (`infrastructure-assets.ts:1083-1094`). No condition or cash is minted on a rejection.
- **Persistence/observation/settlement.** Accepted repairs persist condition/flags, post one balanced ledger entry, and restore service/NAV; guard paths leave persisted state untouched. Notices carry `enablingTool` into observation (`observe-views.ts:5186-5195`).
- **Exact source symbols.** `repairInfrastructureAsset` (`infrastructure-assets.ts:1003`); `applyInfrastructureConstruction` (`infrastructure-assets.ts:1066`); `infrastructureFieldGate` (`infrastructure-service.ts:302`); `infrastructureFailureCode` (`infrastructure-service.ts:274`); `noticeEnablingTool` (`observe-alerts.ts:4567`); `tool-codes.ts` domain rejection codes.

## Entity-specific checks

- Every listed failure mode has a specific code and an actionable enabling tool, with no state change on rejection — PASS.
- A rejected repair does not mint condition or cash — PASS (early returns and pre-flight cash/id checks).
- A failed field_entrance block clears on repair and the paused work order can be resumed — PASS (`infrastructure-assets.ts:1018`; `scheduler/index.ts:1812`).

## Findings

No stage-specific finding. Open items are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

Nothing specific to this stage; the prior pack recorded no open finding here.

Back to the [pack index](README.md).
