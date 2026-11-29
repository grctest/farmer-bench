# Entity readiness audit — Irrigation pivot (`equipment/irrigation-pivot`)

## Overall verdict

**Partially functional** on technical support (one Medium gap: field winterisation is a 6,000¢ close-out without a pivot binding); **Partially functional** on economics — not established, no fixed-seed 365-day run. Two active findings (1 Medium, 1 Low); prior calibration "no seam" and odometer claims resolved.

## Persona and evidence basis

Install one `irrigation_pivot` (T2, 12M new, 28-day lead, no used/lease price) early, run `irrigate_run` against field capacity/ET deficit, honour the winterisation deadline, service/repair/lay-up/sell. Seed not probed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**

## Stage index

[01 identity/acquisition](stage-01-identity-catalog-acquisition.md) · [02 work/compatibility](stage-02-work-enabled-compatibility.md) · [03 field conditions](stage-03-field-conditions.md) · [04 settings/calibration](stage-04-settings-calibration.md) · [05 operation/refuelling](stage-05-operation-capacity-refuelling.md) · [06 wear/service/breakdown](stage-06-wear-service-breakdown.md) · [07 repair/parts](stage-07-repair-parts.md) · [08 winter/cold start](stage-08-winter-layup-cold-start.md) · [09 enterprise interaction](stage-09-storage-handling-interaction.md) · [10 resale/auction/NAV](stage-10-resale-auction-nav.md) · [11 failure modes](stage-11-failure-modes-recovery.md) · [12 profit/invariants/repeatability](stage-12-profit-invariants-repeatability.md) · [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md).

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | irrigation/winterise/configure/calibrate/refuel/status tools registered once |
| Reachable | Pass | T2 catalog row, 28-day lead, `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` |
| Executed | Pass | dispatcher → handler → engine; field water and Night burst live |
| Effective | Partial | field winterisation charges 6,000¢ without pivot `laidUp` seam |
| Observable and recoverable | Pass | deadline observable; specific codes and enabling tools |
| Settled and durable | Pass | ledger/NAV/invariants survive tick/year |
| Repeatable and economical | Technical partial / economics unmeasured | no used/lease path; no runtime season |

## Top findings

- **winter-fee [Medium]** Field winterisation charges 6,000¢ and can complete without a pivot binding; the 8,500¢ machine lay-up is a separate tool.
- **auction-fee [Low]** 7,500¢ fee posted in settlement, not relisting.

## Now-fixed items

- Prior "no irrigation calibration seam" claim does not reproduce: `irrigation` is in `CALIBRATION_KINDS` with a 180-day interval.
- **config-obs RESOLVED:** status map publishes `configure`/`installedOptions`.
- **odom-drift RESOLVED:** unconditional Night odometer documented and sourced.
