# Stage 6 - Profit

Question: does a fixed-seed 365-day year make inherent soil grading consequential regardless of management?

## Design intent

If the class ceiling is a hard cap, a class-C field should never out-earn a class-A field under equal management. If the cap is bypassed on zoned stands, management can erase the inherent difference.

## What works

- Whole-field stands carry the ceiling into yield potential, so for them the cap is real.
- Compaction, stones and lime all reach harvest settlement, so management that avoids wet work and picks stones has a real cash effect.
- Fixed-seed runs replay deterministically for comparison.

## What is broken or missing for an AI agent

- On zoned stands (the default), the class ceiling is 1 (stage 2), so the "ceiling no management can erase" is not enforced exactly where most production happens.
- No counterfactual artifact compares two classes under identical management for one seed, so the profit claim is unproven in-run.
- Stone damage is gated behind the rock outcome, which derives from the same stone load (plus trap engagement), so the cost is deterministic given load and trap rather than unpredictable.
- Zoned harvest never applies the grading factor and zoned planting never applies the compaction uplift (NEW-01, NEW-02), so on the default zoned path the profit consequence of soil grading is largely missing.

## How to fix

- Fix the zoned ceiling first (stage 2); it is the one change that restores the lens.
- Add a lifecycle counterfactual across classes and print NAVs.
- Close the zoned harvest grading gap (NEW-01) before decoupling anything: do not roll stone damage independently of the rock outcome unless trap semantics are decided first.
