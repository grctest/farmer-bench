# Audit pack — `crp` program (Conservation Reserve Program)

Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: `standard` ruleset, catalog opening from `buildStartingState` (one 40-acre field, 10,000,000c cash, base acres corn 20/soybean 16/winter_wheat 4, four phases, 365-day horizon); no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Overall verdict

**Partially functional**.

## Technical support

`enroll_crp`, `unenroll_crp`, stacking conflicts, `crp_planting` violation and day-200 rental with breach/clawback are live. Enrolment ignores the `program_eligible` flag and published calibrated terms; `crpEnrollmentEffects` has no caller; `apply_grant(programId:"crp")` is a no-op receipt.

## Economic results

Source-derived: 35-acre CRP-ready strip at 15,000c/acre pays 525,000c at day 200, below the published 24,500-29,000c/acre band and with no 10-year commitment or annual cap. No runtime claim.

## Entity identity and terms

`crp` — conservation enrolment on `crp:*` parcel keys; live payment is day-200 rental from `crpRentalNight`, not FSA day-215 settlement.

## Stage index

- [Stage 01 — Identity and terms](stage-01-identity-terms.md)
- [Stage 02 — Eligibility and enrolment](stage-02-eligibility-enrolment.md)
- [Stage 03 — Acreage, deadlines and records](stage-03-acreage-deadlines-records.md)
- [Stage 04 — Payment computation](stage-04-payment-computation.md)
- [Stage 05 — Night posting and once-only settlement](stage-05-night-posting.md)
- [Stage 06 — Live path versus advisory](stage-06-live-path-advisory.md)
- [Stage 07 — Observation and alerts](stage-07-observation-alerts.md)
- [Stage 08 — Profit, invariants and repeatability](stage-08-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **P-02** [High] — `crpEnrollmentEffects` and `allocateExtendedPrograms` have no production caller
- **P-03** [High] — `postFsaArcPlc` pays ARC/PLC only, never CRP
- **P-04** [High] — CRP live path ignores published calibrated terms and the parcel eligibility flag
- **P-05** [High] — Acreage-report day 137 is not enforced
- **P-08** [Medium] — `get_programs` exposes the raw seam only
- **P-09** [Medium] — Generic `crp` submission through `apply_grant` is a no-op receipt

## Trace convention

Every stage document carries an evidence matrix and the full trace: TOOL_REGISTRY → exported schema → `availableToolsForState` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Helpers with no live caller are findings. No runtime success is claimed.
