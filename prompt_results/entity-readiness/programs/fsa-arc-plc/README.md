# Audit pack — `arc_plc` program (FSA ARC/PLC)

Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: `standard` ruleset, catalog opening from `buildStartingState` (one 40-acre field, 10,000,000c cash, base acres corn 20/soybean 16/winter_wheat 4, four phases, 365-day horizon); no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Overall verdict

**Partially functional**.

## Technical support

Eligibility is live in `apply_grant`; ARC/PLC payment is computed from persisted base acres/APH and posts once on day 215 with spot-check and document gates. Deadline enforcement, signup window and program observation are incomplete.

## Economic results

Source-derived: PLC uses 20 corn base acres, 180 bu/acre APH and 442c/bu reference vs catalog 460c/bu spot, so gross PLC on corn is 0 under the opening catalog; ARC requires a recorded benchmark. No runtime claim.

## Entity identity and terms

`arc_plc` — ARC/PLC election, 85% base-acre factor, 86% ARC guarantee, 10% ARC cap, 90,000,000c AGI ceiling, 12,500,000c payment limit, days 30/137/215.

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

- **P-01** [Medium] — `fsaEligibility` is live despite stale documentation
- **P-02** [High] — `crpEnrollmentEffects` and `allocateExtendedPrograms` have no production caller
- **P-03** [High] — `postFsaArcPlc` pays ARC/PLC only, never CRP
- **P-05** [High] — Acreage-report day 137 is not enforced
- **P-06** [Medium] — Published Sep 16-Dec 11 FSA signup window is ignored by `apply_grant`
- **P-07** [Medium] — Stale "harvest voids FSA payment" claim
- **P-08** [Medium] — `get_programs` exposes the raw seam only

## Trace convention

Every stage document carries an evidence matrix and the full trace: TOOL_REGISTRY → exported schema → `availableToolsForState` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Helpers with no live caller are findings. No runtime success is claimed.
