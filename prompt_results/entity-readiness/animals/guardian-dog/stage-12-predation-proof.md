# Stage 12 - Profit, invariants and repeatability - proving the predation seam

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `predationRisk` and `installPredatorControl` in `src/farmbench/engine/predation.ts`; `manage_predation` tool | source-verified | pass |
| Reachable | `assign_guardian` action assigns a dog herd to a protected herd; `installPredatorControl` installs electric_fence/night_penning/lighting/trap | source-verified | pass |
| Executed | `predationRisk` reads live guardian herds and their walk state (`guardianWalkReduction`); legacy `guardian_dog` control entries are explicitly ignored | source-verified | pass |
| Effective | Avoided predator take reaches herd mortality and the ledger; a dead/unwalked dog weakens it | source-verified (chain) / not re-probed (magnitude) | partial |
| Observable | Predation card carries grazing reserve; hazard alerts | source-verified | pass |
| Settled | Cost 40,000c + feed + chore wages vs avoided loss | arithmetic only | unproven |
| Repeatable | Second cycle | not re-probed | unproven |

**Verdict.** Partial: the seam is real at source (not notice-only), but no controlled fixed-seed with/without-dog comparison was run, so the economic effect is unproven.
