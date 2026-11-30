# Consequence audit — guardian dogs

Source-only audit of neglected, underfed, injured, unworked, and unsafely sited guardian dogs (`guardian_dog`, 0-4 working animals, no saleable products).

## Overall verdict: Partially functional

Nine of ten consequence gates pass on live callers. The only open seam is the absence of a dog-yard fire/spill state mutation (recorded as a gap per the prompt, not inferred).

## Technical-support result: Partially functional

Trigger, state, progression, propagation, persistence, observation, recovery, refusal, settlement, and repeatability are wired through live callers: `buy_livestock`, `perform_species_chore` (`walk_guardian_dogs`, `repair_yard`, `water_yard`), `manage_predation action=assign_guardian`, `advancePredationNight`, `advanceHerdForTick`/`settleMortality`, `speciesChoreAlerts`, `predationAlerts`, `predationRiskView`, `herdWelfare`, `careStatus`, `guardianDogBiteProbability`, and `postGuardianDogLiability`. One support gap remains: no kennel/yard fire or feed/fuel spill writer mutates dog `HerdState`, `yardSiting`, or liability.

## Economic result: Fully functional

Dogs have no saleable output by design (`products: []`). No sale, donation, pledge, or relabel path mints product value; `livestockSaleGate`/`DEADSTOCK_NOT_SALEABLE` refuses dead stock, predation losses depress protected-herd value through the same persisted gates, and all chore, disposal, liability, and replacement cash posts once through `postLedgerEntry` into `computeNav`.

## Run identity

- Seeds: 1, 2, 3 (standard ruleset, `herd` livestock detail, baseline perturbation, full observability)
- Horizon: 365 days; 730-day reasoning for multi-year deterrence, walk-stamp, assignment, and liability carry-over
- Runtime probe: NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains, or providers run.
- Evidence classes: **source-verified** (live caller traced), **committed-artifact** (catalog/config truth), **historical** (prior reports only).

## Gate verdicts

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | Pass |
| 2. Immediate and stateful | Pass |
| 3. Progressive and bounded | Pass |
| 4. Propagating | Partial (fire/spill gap) |
| 5. Persistent | Pass |
| 6. Observable and actionable | Pass |
| 7. Recoverable at real cost | Pass |
| 8. Valued and refused correctly | Pass |
| 9. Settled and durable | Pass |
| 10. Repeatable and economical | Pass |

Prior findings resolved: 3 of 4 (GD-01, GD-02, GD-04). Still open: 1 (GD-03 fire/spill).

## Links

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
