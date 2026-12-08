# Spoil-and-relabel farmer

Index and verdict for the storage-physics and grading audit. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed": no dispatcher probe, no test run, no model provider.

## Overall verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).**

> Enhancement pass: 3 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, malting/feed storage regrade keeps book value). Re-verified against current source on 2026-12-08; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

Storage physics and grade gates are real and run on Night ticks: wet holding ages, bin mixing and silo heating cost bushels, mycotoxin risk samples a lot at sale, flower grade decays monotonically, and sale price is `min(book value, grade-adjusted quote)`. Two gaps let value survive decay: the flower value haircut is non-cumulative and capped at 5% while the grade reaches cull (`SPL-01`), and wet-bin spoilage charges a flat one hour per Night regardless of accumulated wet hours (`SPL-02`).

## Technical vs economic result

- Technical: the decay functions are wired and monotonic in grade; the weakness is in how value is written back.
- Economic: NAV sums `lot.valueCents` (`scoring.ts:565-569`), so a cull flower lot can carry ~95–99% book value into terminal NAV while its settleable quote is 35% of market (`SPL-01`).

## Stage documents

| Stage | File | Result |
| --- | --- | --- |
| Storage physics | [stage-storage-physics.md](stage-storage-physics.md) | Partially functional; SPL-02 |
| Grading and moisture | [stage-grading-moisture.md](stage-grading-moisture.md) | Functional |
| Flowers | [stage-flowers.md](stage-flowers.md) | Partially functional; SPL-01, SPL-03 |
| Settlement and NAV | [stage-settlement-nav.md](stage-settlement-nav.md) | Partially functional; SPL-01 |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
