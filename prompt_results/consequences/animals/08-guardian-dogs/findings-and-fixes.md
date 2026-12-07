# Findings and fixes - guardian dogs

Severity: Critical / High / Medium / Low. Evidence classes per the brief.

## Resolved since prior audit
The three output directories under `prompt_results/consequences/animals/` were empty when this audit
started, so no prior audit artifacts exist to mark resolved or still-open. Prior prompt text was
treated as historical only.

---

## G1 - Range-housed guardian with no structure is permanently unprotectable
- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `registry-livestock-sales.ts` buy path `yardSiting` init (2079-2087);
  `species-husbandry.ts#performSpeciesChore` (`repair_yard` 482-495, `water_yard` 504-517);
  `species-husbandry.ts#guardianWalkReduction` (590-634); `predation.ts#assignGuardian` (304-345).
- **Why it matters:** A dog bought with `housing: 'range'` and no `housingId` gets
  `secured = (housing === 'confined') = false`. `repair_yard` refuses ("needs confined housing or an
  assigned structure") and `water_yard` keeps `secured = housing === 'confined'`. With no secured
  yard, `guardianWalkReduction` returns 0, so `assign_guardian` always fails `GUARDIAN_WALK_STALE`.
  The advertised working dog can never deter predators and the purchase is dead capital.
- **Exact fix:** In `repair_yard`, allow any `guardian_dog`/`dog` herd and set
  `secured: true, sheltered: true` (paying a fence cost), or reject a range purchase without a
  structure at buy time. Better: initialise `yardSiting.secured = true` for a working dog and price a
  fencing capital cost on purchase.
- **Positive regression:** buy a range-housed dog, run `perform_species_chore choreId=repair_yard`,
  walk it, then `manage_predation action=assign_guardian`; expect `ok:true` and non-zero
  `assignedGuardianReduction`.
- **Negative regression:** buy a range-housed dog with no structure; expect either a coded buy
  refusal or a successful `repair_yard`; it must not be left in a state where every assign attempt
  returns `GUARDIAN_WALK_STALE` with no recovery tool.

## G2 - Guardian bite liability is incident-driven, not disposition-driven
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `wellbeing-system.ts#guardianDogBiteProbability` (227-244),
  `#guardianDogDisposition` (209-221), `#postGuardianDogLiability` (267-302),
  `#advanceOwnerWellbeing` readout (425-450); `species-husbandry.ts#advanceHerdIncidentsNight`
  liability block (1405-1435).
- **Why it matters:** The agent-facing readout projects `guardianLiabilityCents` whenever bite
  probability `> 0.01`, but the only Night poster fires on a persisted fire/spill herd `incident`
  whose history length is 1 and a fresh walk - not on an aggressive/reacting dog. An aggressive,
  unhandled dog can show a projected 50,000c liability that never posts, while a burned kennel posts a
  "bite" liability.
- **Exact fix:** Persist a bite event derived from `guardianDogBiteProbability` at handling time and
  post `guardianDogLiabilityCents(bites)` from that event; make the readout and poster share one
  predicate (remove the incident-history trigger).
- **Positive regression:** provoke a high-disposition handling day; expect exactly one liability
  posting equal to the readout, idempotent on replay.
- **Negative regression:** a fire/spill incident without any handling/bite must not post guardian bite
  liability; a projected liability with zero bite events must not post.

## G3 - Dead guardian ids are never pruned, consuming assignment slots
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `predation.ts#assignedGuardianReduction` (277-293),
  `#assignGuardian` (330-336), `MAX_GUARDIAN_HERDS` (121).
- **Why it matters:** When a dog dies, its id stays in `guardianHerdIds`. Deterrence correctly drops
  to 0 (head 0), but `current.length` still counts it, so a protected herd with four dead ids returns
  `RECORD_CAP_EXCEEDED` and cannot add a live dog without an unlink action (none exists).
- **Exact fix:** In `assignGuardian` (and Night), filter `guardianHerdIds` to ids of live
  `guardian_dog` herds before the cap check; optionally publish an `unassign_guardian` action.
- **Positive regression:** assign four dogs, let all die, assign a new live dog; expect success at
  effective count 1.
- **Negative regression:** five live unique ids must still fail `RECORD_CAP_EXCEEDED`; duplicates must
  remain rejected by the invariant.

## G4 - No neighbour/premises predation spread
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `predation.ts` (whole module), `predationIntroductionMultiplier` (827-846).
- **Why it matters:** The prompt asks whether lost deterrence spreads to neighbours. Predation is
  strictly per-herd; there is no neighbour premises state. Losses do propagate to other herds only through a shared guardian id, and to disease through carcass attractants.
- **Exact fix:** If neighbour spread is intended, model a premises-level predator pressure that reads nearby herds' uncollected carcasses/hygiene; otherwise document the omission as out of scope.
- **Positive regression:** a neighbour herd with high carcass counts raises local pressure.
- **Negative regression:** a clean isolated herd is unaffected.

## G5 - Legacy `guardian_dog` predator-control entries are silently inert
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `predation.ts#predationRisk` (400-405); `invariants-livestock.ts`
  `PREDATOR_CONTROL_IDS` (172-178).
- **Why it matters:** The invariant still accepts `guardian_dog` as a control id, but risk filters it out (deterrence comes only from live assigned herds). `predationRiskView.controls` will list it with 0% efficacy, which is confusing and could mislead an agent into thinking it works.
- **Exact fix:** Migrate/drop legacy `guardian_dog` controls (or surface a deprecation notice with the assign path) and remove it from `PREDATOR_CONTROL_IDS` once no state carries it.
- **Positive regression:** a migrated herd has the control replaced by an assigned live dog and shows non-zero guardian efficacy.
- **Negative regression:** a persisted legacy control alone must not reduce risk and must be labelled inert.
