# Stage 12 — Profit, invariants and the predation seam (guardian dog, rerun3)

Verified current: the predation effect is real and state-derived (`assignGuardian`/`assignedGuardianReduction`/`guardianWalkReduction` → `predationRisk`), so a walked dog changes protected-herd losses; the brief's registration path is stale (GD-01) and the walk handler keeps a redundant legacy refresh (GD-05). Verdict: partially functional; economic viability not verifiable.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Persisted dog count/health read | `predation.ts#assignedGuardianReduction`, `species-husbandry.ts#guardianWalkReduction` | source-verified | pass |
| Registration into risk path | `predation.ts#assignGuardian` (tools: `manage_predation action=assign_guardian`) | source-verified | pass |
| Legacy install path | `predation.ts#installPredatorControl` / `PREDATOR_CONTROLS` (no guardian_dog) | source-verified | GD-01 |
| Redundant refresh | `species-husbandry.ts` walk handler refreshes filtered `controlId==='guardian_dog'` | source-verified | GD-05 |
| Ledger/invariants | `ledger.ts#postLedgerEntry`, `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Fixed-seed profitability | no dispatcher run | not re-probed | economic not verifiable |

## Full trace

- **Effect:** `predationRisk` combines assigned-guardian reduction multiplicatively; `guardianWalkReduction` applies freshness (30 d), 0.55 ceiling, 40% health floor, fail-closed yard siting.
- **Settlement:** avoided losses reach protected-herd mortality and ledger; dog cost is capital + feed + chore wages.
- **Technical vs economic:** effect source-verified; no runtime seed profitability claim.

## Findings / now-fixed

- GD-01 (High): advertised `installPredatorControl` registration is dead; live seam is `assignGuardian`.
- GD-05 (Low): two silent sources of truth in the walk handler.
- Now-fixed: no money-mint; dead/unworked dog weakens effect at source.

## Renewal (current source, 2026-11-30)

**Stage 12 — Profit, invariants and the predation seam (guardian dog, rerun3)** is **fully functional** against current source. Live symbols for this path include `buyLivestock`, `assignGuardian`, `assignedGuardianReduction`, `guardianWalkReduction`, `predationRisk`, `species-husbandry.ts#SPECIES_CHORES`, `perform_species_chore`, `herdWelfare`, `livestockSaleGate`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
