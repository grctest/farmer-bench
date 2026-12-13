# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Functional.** A food-safety invariant validates persisted residue outcomes and lot holds; guard paths fail closed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Residue/hold invariant exists | `state/invariants.ts#assertFoodSafetyState:377-430+` | source-verified |
| Reason vocabulary is closed | `:380-384` (`OK`, `RESIDUE`, `FOREIGN_MATTER`) | source-verified |
| tested/passed are booleans | `:412-419` | source-verified |
| riskPct is 0..100 and fine is a non-negative safe integer | `:420-433` | source-verified |
| lot hold is a non-negative safe integer | `:385-395` | source-verified |
| Wrong-phase path fails safely | tool phase `M/A/E`; dispatcher phase gate | source-verified |
| Active-withdrawal / positive-screen / missing-lineage / apiary-block fail closed | gates return blocks | source-verified |
| State survives a tick and the year boundary | lot fields and markers are ordinary state | source-verified |
| 365-day run reaches terminal state | not run | not re-probed |

## Trace

`runTick` -> handler mutations -> invariant gate -> snapshot.

## Notes

- No money mint was found. The gaps are penalty avoidance (LAB-02), dead-end inventory (LAB-03) and caller-trusted clearance (LAB-01).
