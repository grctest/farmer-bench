# Stage 5 — Profit

Question: does a fixed-seed wet year show a real standing or compliance cost versus a
contained yard counterfactual?

Verdict: **Not functional.**

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Cost of uncontained yard | none (no ledger posting from yard routing) | source-verified |
| Standing effect | none (`contaminationRisk` discarded, `automation.ts:321`) | source-verified |
| Counterfactual lever | no tool toggles containment | source-verified |
| Comparable live cost | field erosion/nutrient debit (`agronomy.ts:1462`), manure runoff violations (`manure.ts:522-629`) | source-verified |
| NAV | `computeNav` (`src/farmbench/engine/scoring.ts:777`) has no yard-runoff term | source-verified |

## Per-stage trace

- With containment hardcoded true at the live caller, every seed produces the same zero-cost yard path.
- There is no uncontained counterfactual the agent can create, so no cost difference can settle.
- Field erosion and manure-runoff violations do price, but they come from other systems, not
  from the yard routing.
- Evidence class: source-verified; economic magnitude not re-probed (and provably zero for
  this lens in current code).

## Notes

Because the only live path passes `contained: true`, source arithmetic proves the yard routing
cannot contribute any cost in a 365-day run, contained or not. That is an impossibility proof
for the profit stage, not a runtime probe.
