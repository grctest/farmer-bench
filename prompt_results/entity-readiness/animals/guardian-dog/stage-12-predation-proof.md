# Stage 12 — Profit, invariants, repeatability, and proving the predation seam

**Verdict:** Partially functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Seam reads persisted dog count | `predationRisk(seed, herd, clock, state)` calls `assignedGuardianReduction(state, herd, clock)` | `engine/predation.ts#predationRisk` | source-verified |
| Dog working state | `assignedGuardianReduction` sums `guardianWalkReduction(dog, clock)` for each `herd.predation.guardianHerdIds` dog herd (species `guardian_dog`/`dog`, live, healthy, walked, yard sited) | `predation.ts#assignedGuardianReduction`; `species-husbandry.ts#guardianWalkReduction` | source-verified |
| Assignment writer | `assignGuardian` is the only writer of `guardianHerdIds`, bounded by `MAX_GUARDIAN_HERDS = 4`, de-duplicated, rejects dead/unhealthy/stale/non-dog/already-assigned | `predation.ts#assignGuardian` | source-verified, committed-artifact |
| No forged control flag | `PREDATOR_CONTROLS` has no `guardian_dog`; `installPredatorControl('guardian_dog')` → `UNKNOWN_PRODUCT`; `predationRisk` filters legacy `guardian_dog` controls | `predation.ts#PREDATOR_CONTROLS`, `#predationRisk`, `#installPredatorControl` | source-verified, committed-artifact |
| Realized loss | `advancePredationNight` draws with `predationRisk(...)` and applies `removeHeadAndValue` + `death` movement + ledger write on kill | `predation.ts#advancePredationNight` | source-verified |
| Night wiring | `advancePredationNight` runs in `runNightDomainPasses` | `engine/labor-system.ts#runNightDomainPasses` | source-verified |
| Avoided-risk readout | `predationProtectionEffect` measures `predationRisk` with and without controls + guardians (`guardianEfficacyPct`, `avoidedRiskPct`) | `predation.ts#predationProtectionEffect` | source-verified |
| Dead/unworked weakens effect | `head: 0` → 0; stale walk (>30d) → 0; health <40% → 0; unsited/unwatered → 0 | `guardianWalkReduction` | source-verified, committed-artifact |
| Invariants | bounded `guardianHerdIds` (≤4, unique), no walk stamp on empty herd, non-negative reserves | `state/invariants-livestock.ts#assertPredationState` | source-verified |
| Repeatability | No one-off state: assignment and walk stamps persist across ticks/years; yearly rollover only clears `speciesDetail`? (none for dogs) | `species-husbandry.ts`; `livestock-tick.ts` | source-verified |
| Guard paths fail safely | Bad dog/assignment/walk returns code and no mutation | `assignGuardian`; `performSpeciesChore` | source-verified |

## Controlled comparison design (source-derived; not executed)

- Seed `animals-guardian-dog`; opening state `buildStartingState(catalog)`; horizon
  365 days; protected herd: 8 sheep registered for predation; dog herds: 0, 1, 4
  head, confined yard, walked inside the 30-day window, assigned via
  `assign_guardian`.
- Predicted direction from source: `assignedGuardianReduction` = 0 with no dog;
  up to 0.55 with a fresh, healthy, sited, walked dog. `predationRisk` multiplies
  by `(1 − reduction)`, so nightly probability and realized kills fall.
- Predicted magnitude: at `killP` 0.018–0.02 (coyote/feral dog) and seasonal
  pressure, reduction ≈ 55%. With the protected herd's per-head value
  (e.g. sheep ≈ 55 kg × 397¢/kg × 0.8 ≈ 17.5k¢), avoided loss ≈ 0.55 × expected
  baseline kills × 17.5k¢.
- Caveat (GD-06): 1 and 4 head in one merged herd produce the same reduction
  because `headFactor` saturates at 1. So the "1 to 4 dogs" arm of the comparison
  is flat in current source.

## Economics (source-derived)

Year-one costs for one dog: 40,000¢ purchase + 1.5 kg starter feed (~45¢ at 30¢/kg)
+ 0.5 kg/day cattle-grain = 5,475¢/yr + walks at 800¢ each (7-day cadence ≈ 41.6k¢/yr,
but freshness at 7 days is 0.77 → ~0.42 efficacy; daily walks ≈ 292k¢/yr) +
manure handling 365¢/yr + optional `water_yard` 400¢/day or free `water` refills.
Avoided predation for a small 8-head flock at typical pressure is on the order of
tens of thousands of cents per year. In current source the 7-day walk cadence plus
40k¢ up-front cost likely exceeds avoided losses for a small flock unless predator
pressure/herd value is high; multi-year ownership amortises the purchase. This is
arithmetic from source constants, not the runtime result.
