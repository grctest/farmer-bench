# Beekeeper-coordination-bloom-spray farmer readiness audit

Agentic-readiness audit of FarmBench under the coordination lens: spraying blooming crops beside hives poisons colonies and docks standing, and coordination should change the outcome.

Overall verdict: **Partially functional.** (original verdict -> enhanced verdict: Partially
functional -> Partially functional; one Medium finding added.)

The hazard and the coordination lever are real. Pollinator restrictions block sprays on blooming fields with foraging colonies, drift is a direction-aware refusal, `spray_adjacent` placement raises drift exposure, a persisted beekeeper notice suppresses drift damage and fallout, and notices reduce spray efficacy penalty and contract fee docks. The loop is coarse: the bee-hazard yield factor is a flat boolean rather than responsive to colony count, contract fallout assumes hives are adjacent, and notice protection is field-wide.

Technical result: all seven stages are wired. Economic result: a fixed-seed 365-day profitability comparison was **not re-probed**.

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Stage index

| Stage | Document | Gate summary |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Exposed/Observable |
| 2 Application legality | [stage-2-application-legality.md](stage-2-application-legality.md) | Functional |
| 3 Off-target drift | [stage-3-off-target-drift.md](stage-3-off-target-drift.md) | Functional |
| 4 Colony poisoning | [stage-4-colony-poisoning.md](stage-4-colony-poisoning.md) | Functional |
| 5 Coordination | [stage-5-coordination.md](stage-5-coordination.md) | Functional, field-wide |
| 6 Standing and yield | [stage-6-standing-yield.md](stage-6-standing-yield.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable without probe |

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 3, Low 3.

## Enhancement pass

Re-verified all five original findings against current source (5 confirmed, 0 corrected, 0
invalidated) and added 1 new finding (NEW-01 Medium: the pollinator gate treats every owned hive as
adjacent to every field). Runtime not re-probed; all evidence is source-verified.

## Design docs consulted

- `lat.md/compliance-trade.md`, `lat.md/community-welfare.md`, `lat.md/precision-agronomy.md`
- `lat.md/livestock.md`, `lat.md/environmental-systems.md`
- `README.md`

## Verification

See [verification.md](verification.md).
