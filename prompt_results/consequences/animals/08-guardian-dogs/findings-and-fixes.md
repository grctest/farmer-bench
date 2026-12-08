# Findings and fixes - guardian dogs

Severity: Critical / High / Medium / Low. Evidence classes per the brief.

Enhancement-pass counts (current source): confirmed 5 · corrected 0 · invalidated 0 · new 2
(Headline severity mix unchanged: 1 High, 2 Medium, 2 Low, plus 1 new Medium and 1 new Low.)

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

Re-verified: `registry-livestock-sales.ts:2079-2088` (`secured: housing === 'confined'`);
`species-husbandry.ts:482-503` (repair refuses without confined/structure), `:504-517`
(`water_yard` preserves a false `secured`), `:617-632` (yard flags fail closed),
`predation.ts:327-329` (assign rejects). **Fix assessment: Needs improvement.** Prefer the
buy-time rule: a range dog with no structure is a purchase error, not something a yard chore
should silently convert to "secured". If `repair_yard` is relaxed, it is shared with every
working-dog herd - it must still charge the 12,000c round and must not set `water` without a
live reserve (`:500-501`). This fix does not collide with G5 (control ids) or with 07-swine /
06-sheep fixes (different helpers).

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

Re-verified: `wellbeing-system.ts:209-244` (disposition and capped probability),
`:267-302` (poster), `:425-450` (readout projects one flat 50,000c when p > 0.01);
`species-husbandry.ts:1405-1436` (poster requires an incident, history length 1 and a fresh walk).
**Fix assessment: Needs improvement.** The probability is at most 0.05 and is not itself an
event; posting from it directly would mint liability deterministically. The fix must (a) draw a
seeded bite event at handling time, (b) use a once-key so replay cannot double-post, and (c)
reconcile the readout to the same event/expected value instead of a flat 50,000c. Removing the
incident-history trigger also removes liability for genuine kennel-fire bite exposure - keep a
separate incident-liability line so that case is not regressed.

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

Re-verified: `predation.ts:272-294` (dead ids are skipped but not counted for efficacy),
`:330-336` (cap uses the raw id array length), `:121` (`MAX_GUARDIAN_HERDS = WORKING_DOG_CAP` = 4).
**Fix assessment: Valid as written.** Pruning must preserve the duplicate rejection
(`current.includes`, `:331-333`) and the invariant bound (`invariants-livestock.ts:238-245`).

## G4 - No neighbour/premises predation spread
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `predation.ts` (whole module), `predationIntroductionMultiplier` (827-846).
- **Why it matters:** The prompt asks whether lost deterrence spreads to neighbours. Predation is
  strictly per-herd; there is no neighbour premises state. Losses do propagate to other herds only through a shared guardian id, and to disease through carcass attractants.
- **Exact fix:** If neighbour spread is intended, model a premises-level predator pressure that reads nearby herds' uncollected carcasses/hygiene; otherwise document the omission as out of scope.
- **Positive regression:** a neighbour herd with high carcass counts raises local pressure.
- **Negative regression:** a clean isolated herd is unaffected.

Re-verified: `predation.ts:368-434` (risk is per herd), `:827-846` (disease introduction
multiplier). **Fix assessment: Valid only as a documented scope decision** - adding premises
pressure would change every herd's risk and needs its own calibration; do not add it as a
local patch.

## G5 - Legacy `guardian_dog` predator-control entries are silently inert
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `predation.ts#predationRisk` (400-405); `invariants-livestock.ts`
  `PREDATOR_CONTROL_IDS` (172-178).
- **Why it matters:** The invariant still accepts `guardian_dog` as a control id, but risk filters it out (deterrence comes only from live assigned herds). `predationRiskView.controls` will list it with 0% efficacy, which is confusing and could mislead an agent into thinking it works.
- **Exact fix:** Migrate/drop legacy `guardian_dog` controls (or surface a deprecation notice with the assign path) and remove it from `PREDATOR_CONTROL_IDS` once no state carries it.
- **Positive regression:** a migrated herd has the control replaced by an assigned live dog and shows non-zero guardian efficacy.
- **Negative regression:** a persisted legacy control alone must not reduce risk and must be labelled inert.

Re-verified: `predation.ts:400-405` (guardian_dog filtered out of controls);
`invariants-livestock.ts:171-178` (still accepted). **Fix assessment: Valid as written**, but
removal from the invariant must come after migration, or persisted saves with the legacy id
will fail validation.

---

## New findings (enhancement pass)

## NEW-01 - A walked dog without its own predation seam earns no walk credit

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `species-husbandry.ts#performSpeciesChore` walk branch (453-481, the
  `if (herd.predation !== undefined)` guard at :465); `#guardianWalkReduction` (590-600,
  reads only `herd.predation`); `predation.ts#assignGuardian` (327-329);
  buy path `registry-livestock-sales.ts:2079-2088` (persists `workingAnimal` and
  `yardSiting`, no predation seam); `tools/registry/predation.ts` `register` action (43-49).
- **Why it matters:** the walk chore writes `predation.guardianWalk{YearIndex,Day}` only when
  the dog herd already has a predation seam. A newly bought dog has none unless the agent
  first calls `manage_predation action=register` on the dog itself. If the agent walks first
  (the natural order), it pays 800c and gets a `speciesDetail` stamp, but
  `guardianWalkReduction` reads `herd.predation` and returns 0, so `assign_guardian` fails
  `GUARDIAN_WALK_STALE`. No alert names the missing `register` step.
- **Exact fix:** create the predation seam for a working dog at purchase (or when the walk
  chore runs), or have `guardianWalkReduction` fall back to the `speciesDetail` walk stamp
  while still requiring live head, health and yard gates; publish a notice naming
  `manage_predation action=register` when the seam is absent.
- **Positive regression:** buy a confined dog, walk it once, then assign it - expect
  `ok:true` without an extra register call, and `predationRiskView` shows non-zero guardian
  efficacy.
- **Negative regression:** a dead or stale-walked dog still contributes 0; a herd without a
  protected-herd predation seam still cannot be assigned.

## NEW-02 - `GUARDIAN_WALK_STALE` hides water/yard/health prerequisites and water freshness is unalerted

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `species-husbandry.ts#guardianWalkReduction` (600-632: a single zero for no
  walk stamp, stale walk, head 0, health floor, unsecured/unshaded yard, stale water);
  `#performSpeciesChore` `water_yard` (504-517); `#speciesChoreAlerts` yard-siting alert
  (704-731); `predation.ts#assignGuardian` (327-329).
- **Why it matters:** `assign_guardian` reports one code for every deterrence-zero cause.
  In particular `yardSiting.water` can be true from the purchase reserve
  (`registry-livestock-sales.ts:2085`) while the water-care stamp is absent; water freshness
  is only 2 days (`GUARDIAN_WATER_FRESH_DAYS` :74) and the yard alert does not mention it.
  An agent with a freshly walked, confined dog is told `GUARDIAN_WALK_STALE` and has no
  observation telling it to run `water_yard`.
- **Exact fix:** return distinct codes/reasons (`GUARDIAN_YARD_UNSECURED`,
  `GUARDIAN_WATER_STALE`, `GUARDIAN_UNHEALTHY`, `GUARDIAN_WALK_STALE`, `GUARDIAN_NOT_LIVE`)
  from the assignment gate and include water freshness in the yard-siting alert with
  `enablingTool: perform_species_chore choreId=water_yard`.
- **Positive regression:** a confined dog with a fresh walk but stale water is refused with a
  water-specific code naming `water_yard`; after `water_yard` the same assign succeeds.
- **Negative regression:** a genuinely stale walk still returns `GUARDIAN_WALK_STALE`, and
  yard flags still fail closed.

## Enhancement pass summary

| ID | Disposition | Fix assessment | Evidence |
|---|---|---|---|
| G1 | Confirmed (High) | Needs improvement (buy-time rule; shared chore) | `registry-livestock-sales.ts:2079-2088`; `species-husbandry.ts:482-517,617-632`; `predation.ts:327-329` |
| G2 | Confirmed (Medium) | Needs improvement (seeded event + once-key; keep incident line) | `wellbeing-system.ts:209-302,425-450`; `species-husbandry.ts:1405-1436` |
| G3 | Confirmed (Medium) | Valid as written | `predation.ts:121,272-294,330-336` |
| G4 | Confirmed (Low) | Valid only as a documented scope decision | `predation.ts:368-434,827-846` |
| G5 | Confirmed (Low) | Valid as written (migrate before invariant removal) | `predation.ts:400-405`; `invariants-livestock.ts:171-178` |
| NEW-01 | New (Medium) | - | `species-husbandry.ts:453-481,590-600`; `predation.ts:327-329`; `registry-livestock-sales.ts:2079-2088` |
| NEW-02 | New (Low) | - | `species-husbandry.ts:74,504-517,600-632,704-731`; `predation.ts:327-329` |

No finding was invalidated. Runtime remains not re-probed.
