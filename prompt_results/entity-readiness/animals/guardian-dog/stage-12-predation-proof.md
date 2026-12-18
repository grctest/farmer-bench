# Stage 12 - Profit, invariants and proving the predation seam is real

**Verdict: partial.** The predation seam is real, not an advertisement: `predationRisk` reads assigned guardian herds, the Night draw uses the same function, a kill removes head and posts a write-off, and a dead or unworked dog contributes zero. But the path is gated by an undocumented dog-registration prerequisite, multiple dogs cannot stack, the guard herd is itself prey once registered, and no fixed-seed 365-day comparison was run.

## What the brief expects

- A controlled fixed-seed comparison: same opening, protected herd and predator pressure, 0 dogs vs 1-4 properly walked dogs; `predationRisk` and realized losses move in the claimed direction and magnitude.
- `predationRisk` reads the persisted dog count/working state; `installPredatorControl` registers the guardian-dog control into the same path; the reduction reaches herd mortality and the ledger, not a notice; a dead/unworked dog weakens it.
- Reconcile 40,000c/head + feed + wages against avoided loss; repeat a second cycle; prove guard paths fail safely; report technical and economic results separately.
- Treat a dog that changes no loss figure as an advertised-capability-dead finding.

## What the source shows

### The seam is real (source-verified)

- `src/farmbench/engine/predation.ts#predationRisk(seed, herd, clock, state)` computes the seasonal predator pressure, then `reduction` from installed controls and `#assignedGuardianReduction(state, herd, clock)`; `probability = min(0.2, risk * (1 - reduction) * carcasses * attractant * hygiene)`.
- `#assignedGuardianReduction` iterates `herd.predation.guardianHerdIds`, accepts only `guardian_dog`/`dog` herds, and composes contributions multiplicatively: `reduction = 1 - (1 - reduction)(1 - contribution)`.
- `#advancePredationNight` is called from `src/farmbench/engine/labor-system.ts#runNightDomainPasses` and draws `bernoulli(predationRisk(...).probability)`; a kill runs `removeHeadAndValue` and posts `livestockWriteOffEntries` to the ledger, and appends a death movement.
- A committed unit test (`tests/unit/entity-readiness/animals-guardian-dog.test.ts`) asserts an assigned, walked dog lowers `predationRisk`, and that a dead dog or stale walk returns to baseline (this resolves prior GD-F4 as a committed artifact, not a runtime probe).
- The committed reference-year baseline holds a `seasonal-predation-farmer` lens (seed 3, NAV delta 418,333c, pass true) - evidence that the predation seam is economically consequential in general, though it does **not** isolate the guardian dog.

### Where it falls short

1. **Brief's `installPredatorControl` expectation is stale (brief correction).** `PREDATOR_CONTROLS` deliberately excludes the dog; `installPredatorControl` returns `UNKNOWN_PRODUCT` for `guardian_dog`. Assignment is `assignGuardian` instead. This is documented in `lat.md/livestock-systems.md`.
2. **Hidden registration prerequisite (GD-13, High).** `guardianWalkReduction` reads only `herd.predation.guardianWalk*`, but `walk_guardian_dogs` writes it only when the dog herd already has a predation seam. The published path (buy -> walk -> assign) therefore fails unless the dog is also `manage_predation action=register`ed. The committed test does exactly that (`guardedSetup()` registers both the sheep and the dog) but the tool description and docs do not.
3. **No multi-dog stacking (GD-14, High).** `guardianWalkReduction` clamps `headFactor` at 1, so a 4-dog herd contributes exactly what a 1-dog herd does (0.55). `buy_livestock` merges every purchase into the first dog herd, so `MAX_GUARDIAN_HERDS = 4` distinct dog herds cannot be reached. The brief's "up to four working dogs ... combined multiplicatively" (nominal 1 - 0.45^4 = 95.9% reduction) is unreachable; the real ceiling is 55% on one herd.
4. **Guard herd is prey (GD-15, High).** Once registered (required by 2), the dog herd enters `advancePredationNight` like any herd with no guardian of its own: ~1-2% nightly risk, roughly 1-2 kill events/year expected. A one-dog herd empties on its first kill. Self-assignment is also accepted (GD-25), the one accidental mitigation.
5. **Phase-dependent readout (GD-23, Medium).** The pressure draw is keyed on `rngPhaseCoordinate(..., clock.phase, ...)`, so a morning `predationRiskView` is not the Night settlement probability.
6. **Fox-raid path is separate (GD-24, Medium).** `applyFoxRaid` consults only `predatorProofed`; a guardian dog does not reduce the ordinary ranging-poultry fox raid.
7. **Guard paths do not fail safely (GD-11, GD-12, Critical).** Normal refusals and the manure-removal path become harness errors.

### Source-derived economic reconciliation (not a run)

Per dog herd per year, from published constants:

| Leg | Cents |
|---|---|
| Capital, 40,000c/head | 40,000 (on NAV; recoverable through the auction defect) |
| Feed, 0.5 kg/day x 30c/kg x 365 | 5,475 |
| Walk labour, 800c / 7 days | 41,714 |
| Water via `water` action (4 L/day) | 0 (crew action) |
| **Carrying cost/year** | **~47,189** |

Avoided loss = 0.55 x expected kills x loss/head. With roughly 1-2 kills/year at the ~1-2%/night risk:
- sheep (25,000c/head): ~13,750-27,500c/year -> **negative**;
- dairy/beef (~120,000-200,000c/head): ~66,000-220,000c/year -> potentially positive, before the dog's own expected death loss.

The dog's own predation exposure (roughly 1-2 kill events/year once registered) can cost a 40,000c one-dog herd in expectation. So "profitable protection" is not established, and the only clearly positive path is the auction cash-out (GD-10). These are source-derived estimates, not seed results.

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Night/tick caller | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Opt in protected herd | `manage_predation action=register` | order 95.4, `M/A/E` | `#registerPredation` | creates seam | - | `HerdPredationState` | status | none | source-verified |
| Opt in dog | same | same | same | creates seam on dog | - | `HerdPredationState` on dog | status | none | source-verified |
| Walk | `perform_species_chore choreId=walk_guardian_dogs` | order 94.7 | `#performSpeciesChore` | stamp + health | - | `predation.guardianWalk*` | efficacy | 800c | source-verified |
| Assign | `manage_predation action=assign_guardian` | order 95.4 | `#assignGuardian` | appends dog id | - | `guardianHerdIds` | efficacy | none | source-verified |
| Risk | `manage_predation action=risk`, observation | order 95.4 | `#predationRiskView` | none | - | reads all above | band, efficacy, avoided risk | none | source-verified |
| Settlement | - | Night | `#advancePredationNight` | kill/injury | `runNightDomainPasses` | events, head, movements | `PREDATION_EVENT` | write-off | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Guardian state feeds the risk product | source-verified | `predation.ts#predationRisk`, `#assignedGuardianReduction` |
| Night draw uses the same risk | source-verified | `predation.ts#advancePredationNight` |
| Kill posts head and value loss | source-verified | `removeHeadAndValue`, `livestockWriteOffEntries` |
| Dead/unwalked dog gives zero | source-verified | `guardianWalkReduction` |
| Dog must be registered before the walk stamp lands | committed-artifact + source-verified | `animals-guardian-dog.test.ts#guardedSetup`, `species-husbandry.ts:474-490` |
| 4 dogs do not stack | source-verified | `guardianWalkReduction` head factor; `buyLivestock` merge |
| General predation lens is positive on seed 3 | committed-artifact | `docs/reference/scripted-year-baseline.json` (`seasonal-predation-farmer`, NAV delta 418,333c) |
| No dog-specific 365-day comparison exists | source-verified / historical | no committed dog counterfactual found |

## Findings

- **GD-13 (High), GD-14 (High), GD-15 (High)** are the core predation-seam gaps.
- **GD-11, GD-12 (Critical)** break fail-safe behaviour.
- **GD-23, GD-24 (Medium)** are readout/path splits.
- The dog is **not** an advertised-capability-dead case: it does change the loss figure. It is a partially realized capability.

## Not run

No fixed-seed 0-vs-1-vs-4-dog comparison, no second-cycle repeat, no 365-day dog season. The brief's requirement to prove the seam by running it is **not satisfied by this audit**; `verification.md` records the probe design and why it was not executed.
