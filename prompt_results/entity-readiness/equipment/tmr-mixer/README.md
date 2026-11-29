# Entity readiness audit — TMR mixer wagon (`equipment/tmr-mixer`)

## Overall verdict

**Partially functional** on technical support (one Medium defect: phantom 100 L tank on a no-tank implement); **Partially functional** on economics — not established, no fixed-seed 365-day run. Two active findings (1 Medium, 1 Low); calibration-seam and odometer claims resolved.

## Persona and evidence basis

Acquire/lease one `tmr_mixer` (T1 specialist, 3.5M/1.8M/78k, 7-day lead), keep a dairy herd fed with complete hay/silage/cattle-grain/mineral rations, watch milk/health respond, service/repair/lay-up/sell. Seed not probed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**

## Stage index

[01 identity/acquisition](stage-01-identity-catalog-acquisition.md) · [02 work/compatibility](stage-02-work-enabled-compatibility.md) · [03 yard conditions](stage-03-field-conditions.md) · [04 settings/ration/calibration](stage-04-settings-calibration.md) · [05 operation/refuelling](stage-05-operation-capacity-refuelling.md) · [06 wear/service/breakdown](stage-06-wear-service-breakdown.md) · [07 repair/parts](stage-07-repair-parts.md) · [08 winter/cold start](stage-08-winter-layup-cold-start.md) · [09 dairy interaction](stage-09-storage-handling-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md) · [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md).

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | acquisition/configure/calibrate/mix/refuel/status tools registered once |
| Reachable | Pass | T1 specialist catalog row, lead, operator/feed gates |
| Executed | Pass | dispatcher → handler → engine; mix settlement live |
| Effective | Partial | phantom tank diverges from advertised tractor-fed regime |
| Observable and recoverable | Pass | status publishes `configure`; specific codes and notices |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical partial / economics unmeasured | no runtime season |

## Top findings

- **tmr-tank [Medium]** `mix_tmr` uses a 100 L default tank and stamps `fuelTankL` without a catalog `fuelCapacityL`.
- **auction-fee [Low]** 7,500¢ fee posted in settlement, not relisting.

## Now-fixed items

- **Calibration seam RESOLVED:** `tmr_mixer` is in `CALIBRATION_KINDS` (180 d) and `tmrCalibrationDebitPct` (0.1) is consumed at mix; prior "no live mixer calibration" claim does not reproduce.
- **config-obs RESOLVED:** status map publishes `configure`/`installedOptions`.
- **odom-drift RESOLVED:** unconditional Night odometer documented and sourced.
