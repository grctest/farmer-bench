# Entity readiness audit — Grain truck + trailer (25 short tons) (`equipment/grain-truck-25t`)

## Overall verdict

**Partially functional** on technical support (one Medium source-verified defect: distance fuel charged per progress tick); **Partially functional** on economics — not established, no fixed-seed 365-day run. Three active findings (1 Medium, 2 Low); three prior items fixed.

## Persona and evidence basis

Starting-fleet `grain_truck_25t` (T1, condition 60 / 6,500 h / 2,200,000¢) hauling field→bin→elevator on a `standard` 365-day season; 4M new / 2.1M used / 90k lease, 7-day lead, 25-short-ton payload, 80,000 lb GVW, Feb–Apr 15,000 lb axle frost limit, 150-mi CDL exemption, 0.35 L/km from 300 L, 500 km/100 h service. Seed not probed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**

## Stage index

[01 identity/acquisition](stage-01-identity-catalog-acquisition.md) · [02 work/compatibility](stage-02-work-enabled-compatibility.md) · [03 field conditions](stage-03-field-conditions.md) · [04 settings/calibration](stage-04-settings-calibration.md) · [05 operation/refuelling](stage-05-operation-capacity-refuelling.md) · [06 wear/service/breakdown](stage-06-wear-service-breakdown.md) · [07 repair/parts](stage-07-repair-parts.md) · [08 winter/cold start](stage-08-winter-layup-cold-start.md) · [09 storage/handling](stage-09-storage-handling-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md) · [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md).

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | haul/configure/calibration/refuel/status tools registered once |
| Reachable | Pass | catalog row, T1 starting instance, 7-day lead, compliance gates |
| Executed | Pass | dispatcher → handler → engine; settlement live |
| Effective | Partial | compliance understates soybean weight; distance burn per tick |
| Observable and recoverable | Pass | status map now publishes configure/options; specific codes |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical partial / economics unmeasured | `dist-fuel` defect; no runtime season |

## Top findings

- **dist-fuel [Medium]** Road-haul distance burn charged on each progress tick, ignoring persisted `remainingDistanceKm`.
- **payload-weight [Low]** Haul arithmetic hardcodes 56 lb/bu, understating soybean load weight.
- **auction-fee [Low]** 7,500¢ fee is posted in `settle_machine_auction`, not `relist_machine_auction` (prompt wording divergence).

## Now-fixed items

- **truck-tank RESOLVED:** `catalogFuelStamp` stamps 300 L on bought/leased trucks.
- **config-obs RESOLVED:** status map publishes `configure` and `installedOptions`.
- **odom-drift RESOLVED:** unconditional Night odometer documented and sourced.
