# Gate 10 — Repeatable and economical

**Verdict: Partially met** (source-verified; no runtime probe; no second-season probe executed).

A second working-dog cycle (buy → care → walk → assign → protect → death → dispose → replace) is reachable and state is carried without a reset. The loop is not fully repeatable/economical because (a) `MAX_PREDATION_EVENTS` permanently stops predation draws after 24 events (M6), (b) no unassign/reassign path prevents moving a dog between herds (M4), (c) the handling/bite path cannot be exercised (H1), and (d) the avoided-loss benefit remains unproven without a runtime probe.

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | The full lifecycle set from gates 1-9. |
| Registration / availability predicate | `M/A/E` for mutations, `*` for reads; livestock tools gated by `state.livestock.length > 0`. |
| Handler | `buyLivestock` → `performSpeciesChore` → `assignGuardian` → `advancePredationNight` → `chooseDisposalMethod` → `buyLivestock` (replace). |
| Engine mutation | New herd or merged dog herd, health/care/walk stamps, assignment refs, predation events, value/head updates, ledger. |
| Scheduler / Night caller | `runNightDomainPasses` runs the entire cycle each night; `clock.advancePhase` rolls years without a livestock reset. |
| Persisted state | Same gate-5 field set; the terminal state after a dog dies is reachable (`head 0`, walk stamp cleared, `dispose` task, `movements` death, ledger write-off). |
| Observation / alert | `get_observation`, `predationRiskView`, `speciesChoreAlerts`, `predationAlerts`; `get_herd_status` and `get_species_status` are partial (M3, L2). |
| Recovery action | `euthanize_livestock`, `manage_predation dispose`, `buy_livestock`. |
| Buyer / disposal gate | `WORKING_ANIMAL_NOT_SALEABLE`; `DEADSTOCK_NOT_SALEABLE`; `rehome_livestock`/`depopulate` bypasses (H3/H4). |
| Ledger / NAV settlement | Deterministic ledger + derived NAV; both persist through rollover. |
| Exact source symbol | `advancePredationNight` (`predation.ts:895`), `MAX_PREDATION_EVENTS` (`predation.ts:118`), `WORKING_DOG_CAP` (`livestock-constants.ts:17`), `buyLivestock` (`registry-livestock-sales.ts`), `computeNav`/`forcedLiquidationNav` (`scoring.ts`), `clock.ts#advancePhase`. |
| Evidence class | source-verified |

## Second-cycle assessment (source-only)

1. **Terminal state reachable.** A dog bought at head 1 can be killed by `advancePredationNight` (or `settleMortality`); both paths clear the walk stamp when head becomes 0 (`withoutGuardianWalkStamp`). The herd row remains (head 0), and a replacement `buy_livestock` merges into it and adds head/value/starter reserves. No phantom product is created (products empty).
2. **Protection is not restored for free on replacement.** The prior walk stamp is gone; `guardianWalkReduction` returns 0 until `walk_guardian_dogs` runs again. The assignment link remains but contributes 0.
3. **No harness fault.** All handlers are pure state transforms; `assertPredationState` enforces the guard-walk-on-empty invariant; `assertStateInvariants` validates `workingAnimal`/`yardSiting`. A second cycle does not require a reset.
4. **Fail-safe.** Reception of a lost guard fails closed: `guardianWalkReduction` returns 0 for `head 0`, `healthPct < 40`, stale walk or bad yard; controls and guards combine, never bypass.
5. **Cost profile (source).** 40,000 ¢/head + starter reserve; 800 ¢/walk every 7 days (but 30-day efficacy decay); 400 ¢/water (2-day freshness); 12,000 ¢ yard repair (30-day interval); 1,800 ¢ render disposal; 250,000 ¢ liability cap for a handling bite (unreachable); no product revenue. Whether the avoided-predation loss offsets this cost cannot be verified without a runtime probe.
6. **Repeatability defect — event saturation.** After 24 predation events on a herd the Night pass skips all future draws (`if (current.events.length >= MAX_PREDATION_EVENTS) continue;`), so a second-season neglect scenario may become immune to predation rather than reflecting ongoing risk.
7. **Repeatability defect — assignment immobility.** Without `unassign_guardian`, a dog cannot be moved to a different herd; one dog stays tied to one herd id for the life of the run (`GUARDIAN_ALREADY_ASSIGNED`).
8. **Non-re-probed statement.** No seed 1/2/3 dispatcher call, 365- or 730-day probe was executed; the second-cycle result is derived from source only.
