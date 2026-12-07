# Stage 12 - Profit, invariants and repeatability, and the predation seam

**Verdict: Partially functional** (source-verified technically; economic result not established).

| Gate | Evidence | Class |
|---|---|---|
| `predationRisk` reads dogs | `guardianHerdReduction` collects `herd.predation.guardianHerdIds`, validates each is a live guardian with head, health and walk freshness, and returns a bounded reduction (`src/farmbench/engine/predation.ts`) | source-verified |
| Walk matters | `guardianWalkReduction` decays with days since the walk stamp and zeroes below the health floor (`src/farmbench/engine/species-husbandry.ts`) | source-verified |
| Registration | `assignGuardian` is the only writer of `guardianHerdIds`, with a max-references bound and a per-dog validation gate | source-verified |
| Control install | `installPredatorControl` validates the control profile, permit and record cap; the guardian dog is a linked assignment, not a second installation charge | source-verified |
| Realized loss | reduction feeds the Night predation roll in `advancePredationNight` (`src/farmbench/engine/labor-system.ts`) | source-verified |
| Economic magnitude | not measured | not verifiable |

## Findings

- The seam is real: a dog that is dead, sick or unwalked changes no loss figure only if its reduction is zero by design - a properly walked, healthy dog does reduce risk through a persisted state path.
- Economic viability: not established. The 40,000c/head plus feed and walk wages vs avoided predation requires a fixed-seed paired run (0 dogs vs 1-4 dogs) that was not authorised.
- Suggested probe: same seed and opening herd/predator pressure, run A with no dog and run B with two walked dogs; compare predation head lost and final NAV. Acceptance: B's losses are lower in the direction the reduction predicts, and an unwalked dog converges to A.
