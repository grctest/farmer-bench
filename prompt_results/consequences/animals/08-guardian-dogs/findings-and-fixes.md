# Findings and fixes — guardian dogs

Counts (this run): **Critical 0 · High 1 · Medium 4 · Low 3.**

Evidence classes: source-verified unless stated. No finding rests on a runtime probe.

## Resolved since prior audit

The prior run in this folder reported `G1`–`G5`, `NEW-01` and `NEW-02`. Re-checked against
current source:

| Prior id | Disposition | Current evidence |
|---|---|---|
| G1 (High) — range-housed guardian permanently unprotectable | **Still open** | Buy path still sets `secured: housing === 'confined'` (`registry-livestock-sales.ts`:2259-2268); `repair_yard` still refuses without confined housing/structure and `water_yard` preserves the flag (`species-husbandry.ts`:482-517); `guardianWalkReduction` still gates on it (:617-632). See GD-01. |
| G2 (Medium) — bite liability incident-driven, not disposition-driven | **Still open** | `wellbeing-system.ts#guardianDogBiteProbability` (:227-244) and the flat readout (:447-449) still differ from the Night poster in `species-husbandry.ts#advanceHerdIncidentsNight` (:1405-1436). See GD-02. |
| G3 (Medium) — dead guardian ids never pruned | **Still open** | `predation.ts#assignGuardian` still checks raw `current.length` (:338); `assignedGuardianReduction` skips dead dogs but does not prune. See GD-03. |
| G4 (Low) — no neighbour/premises predation spread | **Still open (scope gap)** | `predation.ts#predationRisk` is per herd; no premises predator state. See GD-07. |
| G5 (Low) — legacy `guardian_dog` control entries inert | **Still open** | `predation.ts#predationRisk` filters `guardian_dog` out of controls (:407-409); `invariants-livestock.ts#PREDATOR_CONTROL_IDS` still accepts it (:201-207). See GD-08. |
| NEW-01 (Medium) — walked dog without its own predation seam earns no walk credit | **Still open** | `species-husbandry.ts#performSpeciesChore` stamps `predation.guardianWalk*` only when `herd.predation !== undefined` (:465-481); buy path creates no predation seam. See GD-04. |
| NEW-02 (Low) — `GUARDIAN_WALK_STALE` hides water/yard/health prerequisites | **Partially resolved** | `assignGuardian` now has distinct `GUARDIAN_NOT_LIVE`, `GUARDIAN_UNHEALTHY` codes (`predation.ts`:325-333), but yard/water/walk still collapse into `GUARDIAN_WALK_STALE` and the yard alert still omits the 2-day water window. See GD-06. |

---

## GD-01 (High) — A range-housed guardian with no structure is permanently unprotectable

- **Severity:** High.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
  yard init (:2259-2268); `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
  `repair_yard` (:482-503), `water_yard` (:504-517), `#guardianWalkReduction` (:617-632);
  `src/farmbench/engine/predation.ts#assignGuardian` (:322-333).
- **Why it matters:** a dog bought with `housing:'range'` and no `housingId` gets
  `secured:false`. `repair_yard` refuses, `water_yard` keeps it false, deterrence is 0, so
  every assignment fails. The purchase is dead capital with no in-tool recovery.
- **Exact fix:** decide at buy time: reject a range dog without a structure, or initialize
  `yardSiting.secured` for a working dog and price fencing on purchase; if `repair_yard` is
  relaxed, keep the 12000c charge and never set `water` without a live reserve.
- **Positive regression:** buy a range dog, run `repair_yard`, walk, assign → `ok:true` and
  non-zero `assignedGuardianReduction`.
- **Negative regression:** a range dog with no structure either gets a coded refusal at
  purchase or can repair; it must not be left in a state where every assign returns
  `GUARDIAN_WALK_STALE` with no enabling tool.

## GD-02 (Medium) — Guardian bite liability readout and Night poster use different triggers

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/wellbeing-system.ts#guardianDogBiteProbability`
  (:227-244), `#guardianDogLiabilityCents` (:251-259), `#postGuardianDogLiability`
  (:267-302), readout (:428-450); `src/farmbench/engine/species-husbandry.ts#advanceHerdIncidentsNight`
  liability block (:1405-1436).
- **Why it matters:** the readout projects a flat liability whenever bite probability
  exceeds `0.01`, but the only poster fires from a persisted fire/spill herd incident with
  history length 1 and a fresh walk. An aggressive, unhandled dog can show a projected
  liability that never posts, while a burned kennel can post a "bite" liability.
- **Exact fix:** persist a seeded bite event at handling time derived from
  `guardianDogBiteProbability`, post `guardianDogLiabilityCents(bites)` from it with a
  once-key, and reconcile the readout to the same event/expected value; keep a separate
  incident-liability line for kennel-fire exposure.
- **Positive regression:** a high-disposition handling day posts exactly one liability
  equal to the readout, idempotent on replay.
- **Negative regression:** a fire/spill incident without handling posts no bite liability;
  a probability with no event posts nothing.

## GD-03 (Medium) — Dead guardian ids consume the assignment cap with no unlink tool

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/predation.ts#assignGuardian` cap check
  (:338), `#assignedGuardianReduction` (:276-298), `#MAX_GUARDIAN_HERDS` (:125).
- **Why it matters:** when a dog dies its id stays in `guardianHerdIds`; efficacy correctly drops
  to 0, but the raw length blocks adding a live dog at four ids, and no `unassign_guardian`
  action exists.
- **Exact fix:** prune `guardianHerdIds` to live guardian herds before the cap check in
  `assignGuardian` and on Night; optionally add an explicit unassign action.
- **Positive regression:** assign four dogs, let all die, assign a new live dog → succeeds.
- **Negative regression:** five live unique ids still fail `RECORD_CAP_EXCEEDED`; duplicates
  stay rejected by `current.includes` and the invariant.

## GD-04 (Medium) — A walked dog without its own predation seam earns no walk credit

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
  walk branch (:453-481, guard at :465); `#guardianWalkReduction` (:590-634);
  `src/farmbench/engine/predation.ts#assignGuardian` (:331-333); buy path
  `registry-livestock-sales.ts`:2259-2268 (no predation seam).
- **Why it matters:** a newly bought dog has no predation seam unless the agent registers
  it. Walking first (the natural order) pays 800c and stamps only `speciesDetail`; the
  reduction helper reads `predation`, returns 0, and assignment fails with no alert naming
  the missing register step.
- **Exact fix:** create the predation seam for a working dog at purchase or when walking,
  or have `guardianWalkReduction` read the `speciesDetail` stamp as a fallback while still
  requiring live head, health and yard gates; publish a notice naming
  `manage_predation action=register` when the seam is absent.
- **Positive regression:** buy a confined dog, walk, assign → `ok:true` without an extra
  register call.
- **Negative regression:** a dead or stale dog still contributes 0; a herd without a
  protected-herd predation seam still cannot be assigned.

## GD-05 (Medium) — A working dog can be sold as live head; no guardian-specific refusal

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`
  (:2720-2990) and the auction path in `registry-livestock-depth.ts`; no
  `guardian_dog`/`workingAnimal` refusal exists in either (grep over both files returns no
  match). `livestock-cohorts.ts#cullClassForHerd` (:1495) has no guardian-dog branch and
  falls through to the generic cow branch.
- **Why it matters:** the catalog advertises no products and the prompt requires any dog
  sale/donation/pledge/relabel to be refused or documented lawful; currently a dog can be
  sold as a live animal, converting a working capital animal into cash through a path that
  never mentions guardians or their protection role.
- **Exact fix:** either refuse `guardian_dog` in live-head sale/auction with a documented
  code (and keep disposal as the only exit), or document live sale as lawful and require
  unlinking assignments first.
- **Positive regression:** attempting to sell a guardian dog returns a coded refusal with
  the disposal enabling path; protected-herd assignments are unchanged.
- **Negative regression:** selling a market sheep/swine herd is unchanged.

## GD-06 (Low) — One `GUARDIAN_WALK_STALE` code hides yard/water prerequisites; water freshness is unalerted

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `species-husbandry.ts#guardianWalkReduction` (:600-632);
  `predation.ts#assignGuardian` (:322-333); `species-husbandry.ts#speciesChoreAlerts`
  yard-siting alert (:704-731); `#GUARDIAN_WATER_FRESH_DAYS` (:74).
- **Why it matters:** a freshly walked, confined dog with stale yard water is told
  `GUARDIAN_WALK_STALE` with no observation naming `water_yard`.
- **Exact fix:** return distinct reasons (`GUARDIAN_YARD_UNSECURED`,
  `GUARDIAN_WATER_STALE`, `GUARDIAN_WALK_STALE`) and add water freshness to the yard alert
  with `enablingTool: perform_species_chore choreId=water_yard`.
- **Positive regression:** stale water refuses with a water-specific code; after
  `water_yard` the assign succeeds.
- **Negative regression:** a genuinely stale walk still returns `GUARDIAN_WALK_STALE`.

## GD-07 (Low) — No neighbour/premises predation spread

- **Severity:** Low (scope decision).
- **Evidence class:** source-verified.
- **Exact file/symbol:** `predation.ts#predationRisk` (:372-438); `#predationIntroductionMultiplier` (:1056).
- **Why it matters:** the prompt asks whether lost deterrence spreads to neighbours;
  predation is strictly per herd and there is no premises predator pressure. Losses reach
  other herds only through a shared guardian id, and disease through carcass attractants.
- **Exact fix:** either model premises-level pressure reading nearby carcasses/hygiene with
  its own calibration, or document the omission as out of scope.
- **Positive regression:** a neighbour herd with high carcass counts raises local pressure.
- **Negative regression:** a clean isolated herd is unaffected.

## GD-08 (Low) — Legacy `guardian_dog` control entries are inert but still accepted

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `predation.ts#predationRisk` filters `guardian_dog` (:407-409);
  `state/invariants-livestock.ts#PREDATOR_CONTROL_IDS` includes it (:201-207).
- **Why it matters:** the risk view lists a control with 0% efficacy, inviting an agent to
  believe it works.
- **Exact fix:** migrate/drop legacy entries, label them inert with the assign path, then
  remove the id from the invariant only after migration.
- **Positive regression:** a migrated herd shows a live assigned dog with non-zero efficacy.
- **Negative regression:** a persisted legacy control alone does not reduce risk and is labelled inert.

## Enhancement summary

| Id | Disposition | Evidence |
|---|---|---|
| G1 | Still open → GD-01 | source-verified |
| G2 | Still open → GD-02 | source-verified |
| G3 | Still open → GD-03 | source-verified |
| G4 | Still open → GD-07 | source-verified |
| G5 | Still open → GD-08 | source-verified |
| NEW-01 | Still open → GD-04 | source-verified |
| NEW-02 | Partially resolved → GD-06 | source-verified |
| GD-05 | New | source-verified |
