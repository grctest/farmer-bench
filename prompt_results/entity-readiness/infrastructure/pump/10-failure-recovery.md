# Stage 10: Failure modes and recovery

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | every failure mode has a specific public rejection code and enabling tool |
| Reachable | PASS | failure paths created by inspect/Night/weather/repair handlers |
| Executed | PASS | rejections return before mutation; recovery handlers mutate real state |
| Effective | PASS | failures change service/NAV; recovery restores them |
| Observable and recoverable | PASS | codes name assets/kinds and next tool; retry paths work |
| Settled and durable | PASS | repair clears stamps and posts once; no cash/condition minted on rejection |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `protect_flood_assets`, irrigation/watering tools — all covered in Stages 1–7.
- **Availability predicate:** each handler's precondition guards.
- **Handler / engine mutation / caller / state / observation / settlement:** see the per-stage traces; this stage enumerates the failure→recovery pairings below.
- **Exact source symbols:** `addInfrastructureAsset`, `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `infrastructureFieldGate`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureWeatherDamage`, `failedStorageSpoilageFactor`, `noticeEnablingTool`.
- **Evidence class:** source-verified.

## Entity-specific checks — enumerated failure modes

| Failure mode | Specific code | Non-destructive? | Actionable recovery path |
|---|---|---|---|
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` | yes — stamp only | `inspect_infrastructure_asset` |
| Failed asset (Night/inspection/weather) | `INFRASTRUCTURE_FAILED`, `INFRASTRUCTURE_FAILED_PUMP` (+ `PUMP_DEPENDENT_ORDER_BLOCKED`, `STOCK_WATER_PUMP_FAILED`) | yes — mutates real condition/`failed` | `repair_infrastructure_asset` |
| Blocked irrigation order (new) | `IRRIGATION_ASSET_FAILED` | yes — no water/booking | `repair_infrastructure_asset` |
| Blocked irrigation order (active, after dispatch) | `PUMP_DEPENDENT_ORDER_BLOCKED` notice only | notice only — **gap** `PU-ACTIVE-IRRIGATION-BLOCK` | `repair_infrastructure_asset`; settlement not gated |
| Lost housing/storage capacity | `FAILED_BARN_CAPACITY_LOSS_HEAD` / `failedStorageSpoilageFactor` | yes — other asset kinds, pump out of scope | `repair_structure` / `repair_infrastructure_asset` |
| Raised spoilage | `FAILED_BIN_SPOILAGE_STEP = 0.25` via sale multiplier | yes — regraded shrink, not a cash mint | repair linked bin/silo/cooler |
| Storm damage at the 40% cap / flood at 15% | `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE` | yes — bounded, per-event stamped | `repair_infrastructure_asset` / `protect_flood_assets` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | yes — refusal before cash | `release_lien` |

- A rejected repair mints neither condition nor cash: `repair_infrastructure_asset` returns `PRECONDITION_FAILED`/`INSUFFICIENT_CASH` before `repairInfrastructureAsset` is called; `applyInfrastructureConstruction` returns `applied:false` for a duplicate/no-remaining work order.
- A full inventory (`RECORD_CAP_EXCEEDED`), unknown field (`UNKNOWN_FIELD`), unknown asset (`UNKNOWN_ID`) and insufficient cash (`INSUFFICIENT_CASH`) are all specific and preserve state.
- Failure notices are suppressed per year by repair-cleared stamps, so a repaired-then-refailed pump notifies again.

## Findings

- Stage-level caveat: the active-order irrigation block is notice-only (`PU-ACTIVE-IRRIGATION-BLOCK`, Medium) — see [findings-and-fixes.md](findings-and-fixes.md). All other enumerated modes are source-verified as specific and non-destructive.

Back to the [pack index](../README.md).
