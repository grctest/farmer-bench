# Stage 10: Failure modes and recovery

**Stage verdict: Fully functional (source-verified).** No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Enumerated failure modes: overdue inspection, failed asset, blocked field, lost housing/storage capacity, raised spoilage, storm damage at cap, lien-blocked sale.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | All rejection codes are specific and registered in the domain code taxonomy. |
| Reachable | PASS | Each guard is reachable from a public tool or Night pass. |
| Executed | PASS | Guards return before state mutation. |
| Effective | PASS | Blocked/overdue/failed states change persisted state; no free condition or cash on rejection. |
| Observable and recoverable | PASS | Every refusal names an enabling tool; repair/inspect/protect paths recover. |
| Settled and durable | PASS | Rejections return the original state; repair posts once. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `register_infrastructure_asset`, `protect_flood_assets` (`tools/registry/infrastructure.ts`); code taxonomy in `tools/tool-codes.ts#DOMAIN_REJECTION_CODES`.
- **Registration / availability predicate.** Guards precede mutation in each handler.
- **Handler / engine mutation (enumerated).**
  - **Overdue inspection:** status points at `inspect_infrastructure_asset`; inspection requires a seed (`VALIDATION_ERROR` with reason otherwise, lines 270–276); unknown id → `UNKNOWN_ID` (288–294).
  - **Failed asset:** failure notice names `repair_infrastructure_asset`; repair handles it (lines 301–412).
  - **Blocked field:** scheduler emits `FIELD_BLOCKED_BY_DITCH` with ids/kinds/scope and `repair_infrastructure_asset` (scheduler/index.ts:977–994); order paused, not destroyed.
  - **Lost housing/storage capacity, raised spoilage:** `structureProvidesService` (infrastructure-assets.ts:1181) gates barn/shed; `failedStorageSpoilageFactor` (1203) gates linked bin/silo/cooler — separate kinds, not ditch (scope note).
  - **Storm damage at cap:** `applyStructureWeatherDamage` clamps to 40 (123/1329); protection via `protect_flood_assets` requires flood window or paid sandbagging, else `NO_FLOOD` with enabling args (898–909).
  - **Lien-blocked sale:** `sell_structure` uses `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` (`lat.md/tool-plumbing.md#sell_structure sale path`); applies to structures, not a ditch asset (a ditch is not sold via that tool).
  - **Full inventory / no cash / no construct order:** `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_CASH`, `PRECONDITION_FAILED` with reasons (`no completed construct work order`, `construct work order is not bound to this asset`, `NO_CONSTRUCT_REMAINING`, `NO_REPAIR_NEEDED`).
- **Scheduler / Night caller.** Night failure and notices (Stage 3); scheduler field pause (Stage 4).
- **Persisted state and invariants.** Every rejection branch returns the unmodified `state`; `assertInfrastructureState` validates persisted state.
- **Observation / alert.** Notices and status disclose the enabling tool; notice stamps suppress repeats and clear on repair.
- **Ledger / NAV settlement.** No cash/condition mint on rejection; paid repair posts once; construct gain idempotent on `lastConstructWorkOrderId`.
- **Evidence class.** source-verified.

## Entity-specific checks (ditch)

- All enumerated ditch-relevant rejections are specific and non-destructive and leave an actionable path (inspect/repair/protect/borrow).
- A rejected repair does not mint condition or cash: `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH` and `PRECONDITION_FAILED` all return the original state before `repairInfrastructureAsset`.
- Re-inspection of an already failed asset does not re-charge the -15 loss (Stage 2); a repeated construct-based repair is blocked by `lastConstructWorkOrderId` (Stage 5).
- Housing/storage spoilage and lien-blocked sale are separate domain seams; the prompt's scope guardrail keeps them out of the ditch loop except to note they do not consume ditch condition.

## Resolved since prior audit

- No new remediation item for this stage; the full-inventory refusal and once-only repair posting described in the prior lead are re-verified in source.

## Findings

- No stage-specific finding. Retry/recovery through the dispatcher was not runtime-probed.

Back to the [pack index](README.md).
