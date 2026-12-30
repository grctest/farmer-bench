# Gate 4 — Propagating

**Verdict: Partially met** (source-verified; no runtime probe).

A lost guardian propagates to its assigned herd through `predationRisk`, and carcass/hygiene state propagates to disease introduction. There is no cross-herd predator-pressure term and one dog can link to only one herd, so "spread to every protected herd" holds only through separately assigned dogs (M4). Owner-workload propagation does not exist (M5). Fire/spill does not propagate to the yard (M7).

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | `manage_predation` (`assign_guardian`, `dispose`, `hygiene`, `install`), `perform_species_chore`, `manage_livestock` (`feed|water|treat|report_disease|depopulate`), `open_incident`, `rehome_livestock`. |
| Registration / availability predicate | `M/A/E`; protected herd must have `predation` (`NOT_FOUND` otherwise); dog must be `guardian_dog`/`dog`; assignment is capped at 4 refs and one herd per dog. |
| Handler | `assignedGuardianReduction` → `predationRisk`; `predationIntroductionMultiplier` → `advanceHerdDisease` (via `advanceHerdForTick`); `removeHeadAndValue` + `livestockWriteOffEntries`; `advancePredationNight` on the dog herd itself. |
| Engine mutation | Protected herd's `predationRisk` probability; on a hit: `head`, `valueCents`, `movements`, ledger; dog herd's own `predation.events`/`healthPct` if a predator event hits the dog; protected herd's disease introduction multiplier; the dog's own carcass/hygiene state. |
| Scheduler / Night caller | `advancePredationNight` (`predation.ts:895`) for every herd with `predation`; `advanceHerdForTick` (`livestock-tick.ts:1160`) applies `predationIntroductionMultiplier` into `advanceHerdDisease`; `advanceHerdIncidentsNight` for incident seeding/consumption. |
| Persisted state | Protected herd: `predation.events`, `head`, `valueCents`, `movements`, `disease`. Dog herd: `head`, `valueCents`, `healthPct`, `predation.events`, `predation.guardianWalk*`. `state.ledger`, `state.notices`. |
| Observation / alert | `predationAlerts` (kill/injury, carcass deadline, hygiene) and `predationRiskView` (`nightlyRiskPct`, `protection.avoidedRiskPct`, `guardianWalkEfficacyPct`, recovery steps); `get_observation` per-herd `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `historicalEvents`; `speciesChoreAlerts` on the dog herd. |
| Recovery action | Re-walk/re-water the dog, repair yard, install priced control, run barn hygiene, dispose carcasses, treat injury, restock via paid `buy_livestock`. |
| Buyer / disposal gate | `livestockSaleGate` on protected-livestock sale/cull; `WORKING_ANIMAL_NOT_SALEABLE` on the dog; `DEADSTOCK_NOT_SALEABLE` on any dead individual record. |
| Ledger / NAV settlement | Kill: `losses`/`livestock` write-off; disposal: `veterinary`/`cash`; treatment: care/treatment posting; protected-herd NAV falls through `livestockNavValueCents`; dog NAV falls when `head` or `healthPct` falls. |
| Exact source symbol | `assignedGuardianReduction` (`predation.ts:272`), `predationRisk` (`:376`), `predationIntroductionMultiplier` (`:1069`), `uncollectedCarcassCount` (`:188`), `advancePredationNight` (`:895`), `livestock-tick.ts:1160`, `advanceHerdDisease`. |
| Evidence class | source-verified |

## Propagation paths (real)

1. **Dog → assigned herd.** `assignedGuardianReduction(state, herd, clock)` reads the dog's `guardianWalkReduction`; `predationRisk` multiplies `(1 - reduction)` into the protected herd's nightly kill probability. A stale walk, low health, death or bad yard zeroes the contribution and the protected herd returns to baseline risk.
2. **Lost herd head → NAV and sale.** Kill path calls `removeHeadAndValue` and `appendHerdMovement(..., kind:'death')`; ledger write-off `losses`/`livestock`; `livestockNavValueCents` shrinks with head; `livestockSaleGate` refuses dead stock (`DEADSTOCK_NOT_SALEABLE`) and the working animal (`WORKING_ANIMAL_NOT_SALEABLE`).
3. **Carcass/hygiene → disease introduction.** `predationIntroductionMultiplier` (uncollected carcasses + bedding + pests, scaled by `disposalMethod`) enters `advanceHerdDisease` via `livestock-tick.ts:1160`.
4. **Dog's own predation.** If the dog herd is registered, `advancePredationNight` can kill or injure it, and an emptied guard clears its own walk stamp.
5. **Incident → bite liability.** Fire/spill on a dog herd with a fresh walk posts one 50,000 ¢ liability per incident-night (not a handling bite; see H1).

## Propagation gaps (explicit)

- **No cross-herd predator pressure.** `predationRisk` is computed per herd from `herd.predation` and that herd's own draws; a kill on herd A does not raise herd B's risk. "Spread to every protected herd" is only reachable if each herd has its own assigned dog (and one dog cannot protect two herds: `GUARDIAN_ALREADY_ASSIGNED`).
- **No owner-workload / shared-worker coupling.** `performSpeciesChore` never books operator hours into `hoursByOperator`; `advanceOwnerWellbeing` is fed only by work-order hours (M5).
- **No yard propagation from fire/spill.** `advanceHerdIncidentsNight` reduces `healthPct`/`conditionScore`/`feedReserveKg`; `yardSiting` is never mutated (M7).
- **Neighbour pressure is independent of dog cover.** `neighbourIntroductionMultiplier` combines with `predationIntroductionMultiplier` but has no guardian term.
