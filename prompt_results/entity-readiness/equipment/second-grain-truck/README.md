# Entity readiness audit — Second grain truck (`equipment/second-grain-truck`)

## Overall verdict

**Partially functional** on technical support (one Medium defect: distance fuel per progress tick, doubled across two trucks); **Partially functional** on economics — the parallelisation claim is not established, no fixed-seed 365-day with/without comparison. Three active findings (1 Medium, 2 Low); three prior items fixed.

## Persona and evidence basis

Acquire a distinct second 25-short-ton truck (`grain_truck_second`, 4.5M new / 2.3625M used / 101.25k lease, 7-day lead) and parallelise harvest hauling; two units bound to two loads at one tick, 0.35 L/km from each 300 L tank, shared elevator/bin/dryer capacity. Seed not probed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**

## Stage index

[01 identity/acquisition](stage-01-identity-catalog-acquisition.md) · [02 work/compatibility](stage-02-work-enabled-compatibility.md) · [03 field conditions](stage-03-field-conditions.md) · [04 settings/calibration](stage-04-settings-calibration.md) · [05 operation/refuelling](stage-05-operation-capacity-refuelling.md) · [06 wear/service/breakdown](stage-06-wear-service-breakdown.md) · [07 repair/parts](stage-07-repair-parts.md) · [08 winter/cold start](stage-08-winter-layup-cold-start.md) · [09 storage/handling](stage-09-storage-handling-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md) · [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md).

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | distinct ID; haul/configure/calibration/refuel/status registered once |
| Reachable | Pass | catalog row absent from fleet; 7-day lead; compliance gates |
| Executed | Pass | dispatcher → per-unit handler → engine; settlement live |
| Effective | Partial | compliance 56 lb/bu hardcode; distance burn per tick per truck |
| Observable and recoverable | Pass | per-unit status publishes configure/options; specific codes |
| Settled and durable | Pass | per-unit ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical partial / economics unmeasured | kernel fault isolated per unit; no runtime season |

## Top findings

- **dist-fuel [Medium]** Distance burn charged per progress tick; adding a second truck multiplies the defect.
- **payload-weight [Low]** Payload arithmetic hardcodes 56 lb/bu.
- **auction-fee [Low]** 7,500¢ fee posted in settlement, not relisting.

## Now-fixed items

- **truck-tank RESOLVED:** `catalogFuelStamp` stamps 300 L on bought/leased trucks.
- **config-obs RESOLVED:** status map publishes `configure`/`installedOptions` per unit.
- **odom-drift RESOLVED:** unconditional Night odometer documented and sourced.
