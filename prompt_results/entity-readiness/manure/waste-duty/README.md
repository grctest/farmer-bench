# Waste duty (`waste duty`) entity audit

Source-first audit of FarmBench waste duties and deadlines, following
`prompts/plan-prompt/manure-06-waste-duty.md`. No source, test, catalog, config
or `lat.md` file was modified.

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days
- Runtime: **not re-probed**.

## Overall verdict

**Partially functional** (technical support). Original verdict -> enhanced verdict:
**Partially functional -> Partially functional** (unchanged; three new defects were added but
none changes the technical-support level).

Waste duties are a real, priced, scheduled obligation set: 11 duty kinds, a
7-day collection cadence, 24-72 h dead-stock windows, a 14-day notice-to-comply,
seeded Night inspections, spill liability with an optional pollution rider, and
live Night callers (`advanceWasteNightTick` from `lending-night.ts`,
`wasteInspectionOutcome` from `automation.ts` and the Night tick). The loop is
held back by a rider that is not honoured on the inspection path, a per-year
liability stamp that defeats the documented across-tick accrual, fines silently
clamped to available cash, and a `manure_storage` duty that is never enforced.

- Technical result: **partially functional**.
- Economic result: **not established**. Duty costs range 1,500-350,000 ¢ and the
  rider premium is 10 % of its cap, but no fixed-seed 365-day run was executed.

## Documents

- [stage-01-identity-registration.md](stage-01-identity-registration.md)
- [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md)
- [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md)
- [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md)
- [stage-07-observation-alerts.md](stage-07-observation-alerts.md)
- [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 6 (4 original + 2 new) |
| Low | 6 (5 original + 1 new) |

See [findings-and-fixes.md](findings-and-fixes.md) for ids and fixes.

## Enhancement pass

Re-verified against current `src/farmbench` (read/grep/glob only; runtime not
re-probed). Original findings: 9 -> **9 confirmed, 0 corrected, 0 invalidated**,
plus **3 new** (NEW-01 automation inspection re-posts spill liability nightly;
NEW-02 rider cover is never consumed; NEW-03 missed-collection enforcement
resets at the year boundary). Cross-report collisions: WD-04 = SP-05
(manure-stockpile audit); WD-03 should use the shared `payOrAccrue` helper from
the synthesis. Details in [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
