# Entity readiness audit — Skid loader (`equipment/skid-loader`)

## Overall verdict

**Fully functional** on technical support (all seven gates source-verified); **Partially functional** on economics — not established, no fixed-seed 365-day run. One Low finding; three prior items fixed.

## Persona and evidence basis

Buy the `skid_loader` (T1, 3M new / 1.575M used / 67.5k lease, 0-day lead) for `construct` work restoring structures; 5 L/h from a 70 L tank, mud/frost/job gates, attachment config, service/repair/lay-up/sale. Seed not probed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**

## Stage index

[01 identity/acquisition](stage-01-identity-catalog-acquisition.md) · [02 work/compatibility](stage-02-work-enabled-compatibility.md) · [03 field conditions](stage-03-field-conditions.md) · [04 settings/calibration](stage-04-settings-calibration.md) · [05 operation/refuelling](stage-05-operation-capacity-refuelling.md) · [06 wear/service/breakdown](stage-06-wear-service-breakdown.md) · [07 repair/parts](stage-07-repair-parts.md) · [08 winter/cold start](stage-08-winter-layup-cold-start.md) · [09 storage/handling](stage-09-storage-handling-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md) · [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md).

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | machinery/configure/calibration/refuel/structure-repair tools registered once |
| Reachable | Pass | catalog row, 0-day lead, construct binding, attachment gates |
| Executed | Pass | dispatcher → handler → engine; construct completion live |
| Effective | Pass | structure condition/resale restored via gated `repair_structure` |
| Observable and recoverable | Pass | status publishes `configure`/attachment; specific codes |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season |

## Top findings

- **auction-fee [Low]** 7,500¢ fee posted in `settle_machine_auction`, not `relist_machine_auction` (prompt wording divergence).

## Now-fixed items

- **config-obs RESOLVED:** status map publishes `configure`/`installedOptions`.
- **struct-spread RESOLVED:** `repair_structure` now requires a delivered, grounded-free, in-service, not-laid-up `construct` machine (`machinery-repair.ts:458-472`); storm cap exists at `infrastructure-assets.ts:104`.
- **odom-drift RESOLVED:** unconditional Night odometer documented and sourced.
