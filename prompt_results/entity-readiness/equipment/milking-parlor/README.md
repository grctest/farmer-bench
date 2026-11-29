# Entity readiness audit — Milking parlor (6-stall) (`equipment/milking-parlor`)

## Overall verdict

**Fully functional** on technical support (all seven gates source-verified); **Partially functional** on economics — not established, no fixed-seed 365-day run. One Low finding; two prior findings fixed (one High).

## Persona and evidence basis

Acquire one `milking_parlor` (T1 specialist, 9M/4.5M/200k, 28-day lead, 6 stalls), staff 2–3 milkings/day, watch per-cow yield/SCC/withdrawal, cool and ship milk, service/repair/lay-up/sell. Seed not probed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**

## Stage index

[01 identity/acquisition](stage-01-identity-catalog-acquisition.md) · [02 work/compatibility](stage-02-work-enabled-compatibility.md) · [03 conditions](stage-03-field-conditions.md) · [04 settings/hygiene/calibration](stage-04-settings-calibration.md) · [05 operation/capacity](stage-05-operation-capacity-refuelling.md) · [06 wear/service/breakdown](stage-06-wear-service-breakdown.md) · [07 repair/parts](stage-07-repair-parts.md) · [08 winter/cold start](stage-08-winter-layup-cold-start.md) · [09 dairy interaction](stage-09-storage-handling-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md) · [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md).

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | acquisition/configure/calibrate/milk/sell tools registered once |
| Reachable | Pass | T1 specialist row, 28-day lead, parlor/operator/tank gates |
| Executed | Pass | dispatcher → handler → engine; milk settlement live |
| Effective | Pass | per-cow milk/SCC/components and tank state change from collect |
| Observable and recoverable | Pass | status publishes parlor state; specific codes and withdrawal notices |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season |

## Top findings

- **auction-fee [Low]** 7,500¢ fee posted in `settle_machine_auction`, not `relist_machine_auction` (prompt wording divergence).

## Now-fixed items

- **parlor-cow RESOLVED (was High):** `registry-livestock.ts:952-969` defaults a collect to all sale-eligible clean cows (not one); per-cow `saleGateForHerd` gate (`:1323-1331`); `saleBlocked:false` written only to milked IDs (`:1550-1567`), treated cows untouched.
- **dairy-obs RESOLVED:** `machinery.ts:760-771` publishes `parlorStalls`/`parlorSessionCows`/`linerHours`/`vacuumKpa`/`milkCapacityL`/`milkUsedL`/`bulkTankUsedL`.
- Parlor calibration seam is live (`milking_parlor`, 180 d); odom-drift remains resolved.
