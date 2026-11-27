# Stage 3 — Fee authority

Verdict: **Fully supported by source** (fee is state/calibration-derived; cash direction is defective — see stage 4).

## Public tool, schema and registration

No separate pricing tool. Fee is produced by `pollinationOffers` (`tools/livestock/registry-apiary-contracts.ts:178-186`) from `calibratedPollinationFeeCentsPerHive()` and a seed-derived bid factor; persisted on `contract.feeCentsPerHive`; consumed by `settleApiaryTick` (`engine/bees.ts:1526-1558`).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Fee travels on `manage_bees` offers/contracts, no price argument in the schema (source-verified) |
| Reachable | Pass | Any accepted contract carries the fee (source-verified) |
| Executed | Pass | Settlement recomputes from `feeCentsPerHive`, `fulfilledColonies`, `feeFactor` (source-verified) |
| Effective | Pass | `settlementCents` is an integer, stored on the settled contract and re-derived by the invariant (source-verified) |
| Observable/recoverable | Pass | `inspect_contracts` exposes `settlementCents` and `settlementKind` (source-verified) |
| Settled/durable | Pass | Invariant recomputes exact expected settlement (stage 5) |
| Repeatable/economical | Partial | Fee is real and non-callable-forged, but posts as an expense (F100-01) |

## Trace

`calibratedPollinationFeeCentsPerHive` (`engine/calibrated-livestock.ts:341`) returns the midpoint of `CALIBRATED_APIARY.pollinationContractCentsPerHive` — no arguments, so a caller cannot pass a price. Delivery settlement is `round(feeCentsPerHive * fulfilledColonies * feeFactor)` where `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage`, all derived from persisted weather, work orders and colony health (`bees.ts:1521-1541`). No-delivery settlement is `round(feeCentsPerHive * colonyIds.length * POLLINATION_BOOKING_FEE_SHARE)` with `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`engine/apiary-booking-fee.ts:2`). Channel-gate override: none — `sell_honey` gating (`tools/livestock/apiary.ts:27-31`) concerns honey only and never touches contract fees. No runtime probe was run.
