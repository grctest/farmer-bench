# Stage 2 — Grain carts

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `registry/harvest-logistics.ts#manage_harvest(cart):35-51`, M/A/E | one entry | source-verified |
| Reachable | `orderId` admitted; `cartId`/`cartCapacityBu` absent from schema | **fixed default 250, empty cart id** | source-verified |
| Executed | `engine/harvest-logistics.ts#assignGrainCart:80-113` | record written | source-verified |
| Effective | `starvationRisk ≈ 0.722` only in alerts/invariants | **no throughput effect** | source-verified |
| Observable | `harvestLogisticsAlerts:235` | warning emitted | source-verified |
| Settled | no cash/ledger effect | source-verified |
| Repeatable | duplicate assignments get unique ids | source-verified |

## Complete trace

The prior caller-authored-capacity mechanism no longer reproduces: both `cartId` and `cartCapacityBu` are absent from the schema vocabulary and rejected at validation. `assignGrainCart` uses `CART_CAPACITY_BU = 250`, computes `starvationRisk` from that constant, and the only consumers are `harvestLogisticsAlerts` and `assertHarvestLogisticsState`; `capacityResourcesForState` never reads carts. Finding: **V33-01 (High, restated)**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`. Historical stage analysis above is retained; no runtime probe was run.
