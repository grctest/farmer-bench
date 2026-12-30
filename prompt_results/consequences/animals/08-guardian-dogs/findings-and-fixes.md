# Findings and fixes — guardian dogs

Re-derived 2026-12-29 from current source for `prompts/consequences/animals/08-guardian-dogs.md`. Every finding below is **source-verified**; no runtime probe was executed. Severity: **High** breaks a stated consequence or money invariant; **Medium** weakens enforcement / reachability / observability; **Low** is description or payload drift.

---

## H1 — Guardian handling risk and bite liability are unreachable from the public read/settle path (High)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `engine/wellbeing-system.ts#guardianDogDisposition` (`:204`), `#guardianDogBiteProbability` (`:222`), `#guardianDogLiabilityCents` (`:243`), `#postGuardianDogLiability` (`:259`), `#ownerStatusPayload` (`:381`); `tools/registry/observe.ts#get_owner_status` (`:1815`) and `get_wellbeing_status` (`:1607`); `engine/species-husbandry.ts#advanceHerdIncidentsNight` (`:1357`).
- **Caller chain:** `get_owner_status`/`get_wellbeing_status` → `ownerStatusPayload({ wellbeing })`, never passing `guardianDogs`. The only live caller of `postGuardianDogLiability` is `advanceHerdIncidentsNight`, gated on a fire/spill `incident` on a `guardian_dog` herd with a fresh walk stamp.
- **Persisted before/after:** no disposition persisted; an incident path writes one ledger pair (`losses`/`cash`, 50,000 ¢ per incident-day, cap 250,000) and a `GUARDIAN_LIABILITY` notice.
- **Ledger/NAV:** no handling action can post the liability; `guardianBiteProbability`/`guardianLiabilityCents` are never populated in a public readout.
- **Consequence:** N8 cannot be provoked with public tools; the published handling readout is dead; the incident-path liability is flat 50,000 ¢ regardless of disposition/contacts.
- **Fix:**
  1. In `get_owner_status` and `get_wellbeing_status`, populating the payload from persisted `state.livestock` (filter `speciesId === 'guardian_dog'`) with `{healthPct, walkFresh: guardianWalkReduction(dog, state.clock) > 0}` and `handlingContacts` from a persisted daily counter (a `handlingContacts` field written by `walk_guardian_dogs`, default 1).
  2. Make the paid handling path (`walk_guardian_dogs`) roll `guardianDogBiteProbability` once per phase/day and, on hit, call `postGuardianDogLiability` under a once key (`GUARDIAN-BITE-${herdId}-${year}-${day}`).
  3. Replace the flat `postGuardianDogLiability(next, clock, 1)` incident coupling with the computed bite count or remove the incident coupling into its own field.
- **Regressions:**
  - Negative: `get_owner_status` after buying a dog returns `guardianDisposition` and `guardianBiteProbability <= 0.05`; calling the bite handler twice in one phase posts one 50,000 ¢ `losses`/`cash` pair and the second returns no additional ledger row.
  - Positive: a stable, freshly walked dog returns `guardianDisposition: 'steady'`, bite probability `≈0.001`, `guardianLiabilityCents: 0`; an aggressive stale dog returns `'aggressive'` and `> 0.01` liability preview.

---

## H2 — Assignment is silently blocked by dog-herd registration and water-care freshness; the refusal says `GUARDIAN_WALK_STALE` (High)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `engine/species-husbandry.ts#performSpeciesChore` (`:281`, `walk_guardian_dogs` branch writes `predation.guardianWalk*` only when `herd.predation !== undefined`); `#guardianWalkReduction` (`:605`, reads `herd.predation` and requires `care.lastWaterCheck*` ≤2 days + `waterReserveL>0` at `:629-643`); `engine/predation.ts#assignGuardian` (`:301`, `guardianWalkReduction(...) <= 0 → GUARDIAN_WALK_STALE`); `tools/livestock/registry-livestock-sales.ts` buy path (`:2355`) sets `yardSiting.water` from the starter reserve but records no water-care stamp.
- **Caller chain:** `buy_livestock` → `perform_species_chore walk_guardian_dogs` (800 ¢) → `manage_predation action=assign_guardian` → `assignGuardian` → `guardianWalkReduction`.
- **Persisted before/after:** a freshly bought, registered, walked dog has `speciesDetail.lastGuardianWalk*` and `predation.guardianWalk*` but `care.lastWaterCheck*` undefined, so `guardianWalkReduction` = 0. `assign_guardian` returns `GUARDIAN_WALK_STALE` and writes no link; the agent is charged for the walk again on retry. Without `manage_predation action=register` on the dog herd, `walk_guardian_dogs` does not even write a walk stamp.
- **Consequence:** the advertised lifecycle (`buy → walk → assign`) fails closed and loops; the error code misidentifies the missing water/registration condition.
- **Ledger/NAV:** every failed `assign_guardian` retry is free, but the wasted `walk_guardian_dogs` charges 800 ¢ to `labor`/`cash` each time; no link or protection enters NAV.
- **Fix:**
  1. Teach `guardianWalkReduction` to fall back to `speciesDetail.lastGuardianWalkYearIndex/Day` when `predation` is absent (or write both stamps).
  2. When `assignGuardian` sees a zero reduction, return a specific code (`GUARDIAN_NOT_REGISTERED`, `GUARDIAN_WATER_STALE`, `GUARDIAN_YARD_UNFIT`) instead of one catch-all.
  3. Have `speciesChoreAlerts` name `manage_predation action=register` and `perform_species_chore choreId=water_yard` for an unregistered/unwatered working dog.
- **Regressions:**
  - Negative: a bought, unregistered dog returned by `perform_species_chore walk_guardian_dogs` still has `guardianWalkReduction === 0`; `assign_guardian` refuses with `GUARDIAN_NOT_REGISTERED` and no `guardianHerdIds` write. A dog with a fresh walk but no water stamp is refused with `GUARDIAN_WATER_STALE` (not `GUARDIAN_WALK_STALE`).
  - Positive: after `manage_predation action=register` on the dog herd, `water_yard`, and `walk_guardian_dogs`, `assign_guardian` succeeds and `assignedGuardianReduction > 0`.

---

## H3 — Reportable-disease depopulation pays a 50% cash indemnity on a guardian dog (High)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup` (`:402`), `#depopulateFollowup` (`:556`); `engine/livestock-reportable.ts#orderStandstill` (`:277`), `#depopulationPlan` (`:403`), `#DEPOPULATION_INDEMNITY_RATE` (`:55`). Neither path has a species gate.
- **Caller chain:** `manage_livestock action=report_disease herdId=<dog> pathogen=foot_and_mouth` → `orderStandstill` sets `disease {pathogen, quarantined, daysRemaining}` (no species check) → `manage_livestock action=depopulate herdId=<dog> all=true reason=...` → `depopulationPlan` allows (active + reportable) → `removeHeadAndValue`, then `cash` debit / `gov_payments` credit at 50% of book value.
- **Persisted before/after:** dog herd removed; `losses`/`livestock` write-off; cash increases ~20,000 ¢/head; `DEPOPULATION_ORDER` notice.
- **Ledger/NAV:** NAV loses the dog book value while cash rises by half; this is a lawful-looking cash exit for a species with `WORKING_ANIMAL_NOT_SALEABLE`.
- **Fix:** gate `reportDiseaseFollowup` to species with a disease model (exclude `guardian_dog`/`dog`), and gate `depopulationPlan` on an eligibility list that excludes working animals (`workingAnimal === true` or `workingAnimalNotSaleable(speciesId)`), while still allowing paid destruction via `euthanize_livestock`.
- **Regressions:**
  - Negative: `manage_livestock action=report_disease herdId=<dog> pathogen=foot_and_mouth` returns `VALIDATION_ERROR` with no standstill; a direct `depopulate` on a dog herd is refused with no cash/write-off.
  - Positive: the same report on an eligible cattle herd still orders a standstill and pays the 50% indemnity once.

---

## H4 — `rehome_livestock` bypasses the working-animal sale gate and grants standing for free (High)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `tools/registry/animal-care.ts#rehome_livestock` (`:1782`). It never calls `livestockSaleGate`, accepts a caller-supplied `feeCents` (0 allowed), writes off book value, and grants neighbour standing +5 and processor reputation +2.
- **Caller chain:** `rehome_livestock herdId=<dog> headCount=1 feeCents=0` → `payCost` (0) → `removeHead` → `recordLivestockWriteOff` → movement `transfer` → standing/reputation bumps.
- **Persisted before/after:** dog removed; `losses`/`livestock` write-off; `professional_fees`/`cash` 0; standing/reputation increased; no sale gate or disposal duty.
- **Ledger/NAV:** dog book value removed from livestock NAV; no cash; standing/reputation positive.
- **Consequence:** contradicts "no saleable output; only disposal cost and replacement purchase" and gives a free removal + relational gain for a dog.
- **Fix:** either (a) refuse rehoming for `workingAnimalNotSaleable(speciesId)` or require the same `livestockSaleGate`, or (b) treat it as an explicit disposition with a fixed published fee, no caller override, and no standing gain beyond a neutral transfer.
- **Regressions:**
  - Negative: `rehome_livestock` on a `guardian_dog` returns `WORKING_ANIMAL_NOT_SALEABLE` with no head/standing/ledger change.
  - Positive: rehoming an eligible surplus sheep still removes head at the published fee and records a transfer movement.

---

## M1 — Same-phase repeat disposal / husbandry pays twice without a second effect (Medium)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `engine/predation.ts#chooseDisposalMethod` (`:750`, pays before `recordDisposalCareTask`); `engine/care.ts#recordCareTask` (`:515`) with `careTaskClaimedThisTick` (`:478`); `tools/registry/animal-care.ts` husbandry handler (`:599-609`, `payCost` before `recordCareTask`).
- **Caller chain:** `manage_predation action=dispose` → `pay` → `recordDisposalCareTask` → `recordCareTask` (no-op on second same-phase call). `husbandry_task` has the same ordering.
- **Persisted before/after:** with two deaths, the first call pays 400-1,800 ¢ and records one `dispose`; the second same-phase call sees `uncollectedCarcassCount > 0`, pays again, and `recordCareTask` refuses the duplicate record.
- **Ledger/NAV:** double expense and cash credit; attractance/disease multiplier unchanged.
- **Fix:** check `careTaskClaimedThisTick(herd, 'dispose', clock)` before `pay`, or use `postOnceKeyedLedgerEntry` keyed by `dispose:${herdId}:${year}:${day}:${phase}` and only advance disposition when a new record is written. Same guard for `husbandry_task` before `payCost`.
- **Regressions:**
  - Negative: two carcasses, one `manage_predation action=dispose method=render` posts one 1,800 ¢ entry and leaves one carcass; a duplicate call in the same phase returns `PRECONDITION_FAILED` with zero charge.
  - Positive: after N calls (N = carcass count) `uncollectedCarcassCount === 0` and exactly N×fee is posted.

---

## M2 — Interleaved species chores bypass the one-claim-per-phase guard (Medium)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `engine/species-husbandry.ts#performSpeciesChore` (`:281`) guard at `:303-308` compares only `detail.lastChoreId`; the state records a single `lastChoreId` at `:545`. No per-chore map and no `postOnceKeyedLedgerEntry`.
- **Caller chain:** `perform_species_chore choreId=walk_guardian_dogs`, then `choreId=water_yard`, then `walk_guardian_dogs` again in the same phase → each succeeds; each walk adds `healthDelta: 1` and posts `labor`/`cash` 800.
- **Persisted before/after:** health increases up to the 100 clamp, ledger posts multiple times, only `lastChoreId` is overwritten.
- **Ledger/NAV:** multiple labour/cash charges and repeated healing for one phase.
- **Fix:** persist a per-chore phase stamp (e.g. `lastChorePhaseByChore: Record<string,string>` or a bounded `[[choreId,year,day,phase]]` list) and guard on that; or key the ledger posting once per chore/day/phase.
- **Regressions:**
  - Negative: `walk → water → walk` in one `morning` phase returns `PRECONDITION_FAILED` on the second walk with one ledger charge and one health increment.
  - Positive: `walk` then `water` (different chores) both succeed once each; next phase allows a new claim.

---

## M3 — `get_herd_status` publishes an event-count band instead of the engine risk band (Medium)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `tools/registry/foundation.ts#herdStatus` (`:723-728`) derives `predationRiskBand` from `herd.predation.events.length`; `engine/predation.ts#predationRiskBand` (`:457`) and `predationRiskView` (`:664`) derive it from `nightlyRiskPct`; `engine/observe-views.ts` (`:6550`) uses the engine band.
- **Caller chain:** `get_herd_status` (read only) vs `manage_predation action=risk` / `get_observation`.
- **Persisted before/after:** read-only; no state change.
- **Consequence:** a stale-walk herd with zero events reports `low` in `get_herd_status` while the engine risk view reports `medium`/`high`.
- **Ledger/NAV:** read-only; no ledger or NAV effect.
- **Fix:** replace the event-count expression with `predationRiskBand(predationRisk(seed, herd, clock, state).probability * 100)` or reuse the risk view; keep `historicalEvents` for history.
- **Regressions:**
  - Negative: a herd with a stale walk and one prior kill reports the same band from `get_herd_status` and `manage_predation action=risk`.
  - Positive: a fully protected herd with three old events reports `low` in both.

---

## M4 — No unassign/reassign path; dead dog references are never pruned (Medium)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `engine/predation.ts#assignGuardian` (`:301`, only writer of `guardianHerdIds`; `protectsElsewhere` rejects a second herd with `GUARDIAN_ALREADY_ASSIGNED`); `tools/registry/predation.ts` has no unassign action; `advancePredationNight` never prunes a dead dog id.
- **Caller chain:** no public call can remove a `guardianHerdIds` entry.
- **Persisted before/after:** dead dog id remains in the protected herd's `guardianHerdIds`; `assignedGuardianReduction` returns 0 because `guardianWalkReduction` is 0.
- **Consequence:** prompt recovery "reassign a fit dog" is unreachable; a restocked dog on the same id re-uses the inert link after walking.
- **Ledger/NAV:** read-only; no ledger or NAV effect (assignment itself is free).
- **Fix:** add `manage_predation action=unassign_guardian` (validate membership) and prune ids whose dog is absent or `head <= 0` inside the Night predation pass (preserving a notice).
- **Regressions:**
  - Negative: `manage_predation action=unassign_guardian` removes one id; a second call returns `PRECONDITION_FAILED`. Assigning an already-linked dog to a second herd still returns `GUARDIAN_ALREADY_ASSIGNED`.
  - Positive: after a kill, the next Night prunes the dead id from `guardianHerdIds` and `assignedGuardianReduction` remains 0.

---

## M5 — No owner-workload or fatigue coupling for dog handling (Medium)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `tools/registry/species-husbandry.ts#perform_species_chore` calls `performSpeciesChore(state, herdId, choreId, state.clock)` with no operator hours; `engine/species-husbandry.ts#performSpeciesChore` posts `labor`/`cash` and never writes `hoursByOperator`; `engine/labor-system.ts` feeds `advanceOwnerWellbeing` from work-order hours only.
- **Caller chain:** `perform_species_chore` → ledger; no `recordDirectHerdChore`, no `advanceOwnerWellbeing` input.
- **Persisted before/after:** `state.extendedSystems.wellbeing` unchanged by dog chores; no operator availability block.
- **Consequence:** unlimited dog chores per phase with no fatigue/slip risk; the owner-workload leg of the prompt does not exist.
- **Ledger/NAV:** chores still debit `labor`/credit `cash` at 400-12,000 ¢; no owner-hour / fatigue settlement.
- **Fix:** route `walk_guardian_dogs`/`repair_yard`/`water_yard` through the existing direct-chore hour booking (0.5-1 h) so they consume crew/owner capacity and feed `advanceOwnerWellbeing`; gate on `stockOperatorQualified` (owner default) and worker availability.
- **Regressions:**
  - Negative: exceeding the dataset load with dog chores raises `fatigue` via `advanceOwnerWellbeing` and is visible in `get_owner_status`; a blocked worker returns an availability refusal.
  - Positive: one routine walk within the sustainable load books the operator hours once and leaves fatigue unchanged.

---

## M6 — `MAX_PREDATION_EVENTS` saturation permanently disables future draws (Medium)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `engine/predation.ts#MAX_PREDATION_EVENTS` (`:118`), `advancePredationNight` (`:895`, `if (current.events.length >= MAX_PREDATION_EVENTS) continue;`).
- **Caller chain:** after 24 events the Night draw is skipped forever; events are never pruned.
- **Persisted before/after:** `predation.events` length stays 24; no new draw, kill or injury ever.
- **Consequence:** contradicts "progressive and bounded" and can hide a neglected predator problem on 730-day runs.
- **Ledger/NAV:** no direct ledger; the missing draw means no predation write-off and no NAV loss from that herd.
- **Fix:** retain a rolling window (`events.slice(-MAX_PREDATION_EVENTS)`) instead of early-continuing, or keep a capped history plus an unbounded counter for the risk draw.
- **Regressions:**
  - Negative: at 24 events the next Night still draws and can log a 25th kill; retained history is capped at 24.
  - Positive: the oldest event drops while risk and alerts remain bounded.

---

## M7 — Fire/spill reduces dog health but never invalidates `yardSiting`; no yard containment path (Medium)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `engine/species-husbandry.ts#HERD_INCIDENT_SPECIES` includes `guardian_dog` (`:1229`); `seedHerdIncidentsFromEvents` (`:1270`) and `advanceHerdIncidentsNight` (`:1357`) debit health/condition/feed; no writer touches `yardSiting`; `fishSpillContainmentQuote` (`:1470`) is fish-only.
- **Caller chain:** `open_incident kind=barn_fire|chemical_spill` → Night seeding → incident consumption.
- **Persisted before/after:** health/condition/feed fall; `yardSiting` remains `{secured:true,sheltered:true,water:true}`.
- **Consequence:** a burned/unsecured yard still reports secured and keeps deterrence until re-walked; no yard remediation cost after fire/spill.
- **Ledger/NAV:** incident damages health/condition/feed, so NAV can fall via `livestockNavValueCents`; no yard-repair ledger debit is forced.
- **Fix:** on a fire/spill incident for a dog herd, set `yardSiting` secured/sheltered false (or persist `yardDamage`), so `guardianWalkReduction` fails closed until the paid `repair_yard` chore runs; publish a yard-spill containment quote analogous to the fish helper.
- **Regressions:**
  - Negative: after a `barn_fire` incident on a dog herd, `guardianWalkReduction` returns 0 until `perform_species_chore repair_yard` succeeds and is charged 12,000 ¢.
  - Positive: an incident-free confined dog keeps `yardSiting` and its 0.55 ceiling.

---

## M8 — Bad-yard welfare penalty is too small to change the band (Low/Medium)

_Evidence class: source-verified; no runtime probe._

- **Files/symbols:** `engine/livestock-welfare.ts#herdWelfare` (`:183-197`), `WELFARE_MINIMUM_STANDARD = 50`, `HERD_HOUSING_CAPS.guardian_dog = 4`.
- **Consequence:** a one-dog herd's care score drops by at most 5 (2+2+1) out of 10; with the default 25 space and 12 confined housing points the total stays well above 50, so a bad yard never trips the buyer minimum.
- **Ledger/NAV:** no ledger; welfare is derived and the dog has no sale outlet, so the too-small penalty does not move NAV.
- **Fix:** either publish a dedicated working-animal readiness score or weight the siting penalty so a failed yard caps the dog's welfare band below `acceptable`.
- **Regressions:**
  - Negative: `herdWelfare` for a dog with `yardSiting {false,false,false}` reports `meetsMinimumStandard: false` (or a dedicated `sitingReady: false`).
  - Positive: a properly sited, walked dog reports `sitingReady: true` and `good`/`excellent`.

---

## L1 — Tool descriptions are stale against the live registry (Low)

_Evidence class: source-verified; no runtime probe._

- `tools/registry/species-husbandry.ts#perform_species_chore` description omits `repair_yard` and `water_yard` (both in `SPECIES_CHORES` and the siting recovery path).
- `tools/livestock/livestock.ts#buy_livestock` description omits `guardian_dog` from the species list though the schema accepts it.
- **Ledger/NAV:** none (description only).
- **Fix:** derive descriptions from `Object.keys(SPECIES_CHORES)` and add `guardian_dog` to the buy description.
- **Regression:** an assertion that the description names every `SPECIES_CHORES` key and includes `guardian_dog`.

---

## L2 — Status payloads omit structured yard siting, walk freshness and assignment (Low)

_Evidence class: source-verified; no runtime probe._

- `tools/registry/species-husbandry.ts#get_species_status` returns only `...speciesDetail`; `tools/registry/foundation.ts#herdStatus` has `housing` but not `yardSiting`; `tools/registry/predation.ts` `status` omits `guardianHerdIds` and walk stamps.
- **Ledger/NAV:** none (read-only payloads).
- **Fix:** add `yardSiting`, `walkFresh`/`walkAgeDays`, `workingAnimal` and `assignedHerdIds` to the status payloads from persisted state.
- **Regression:** positive: after a walk `get_species_status` reports walk age ≤ 1; negative: `manage_predation action=status` lists the linked `guardianHerdIds`.

---

## L3 — Dead-dog alerts and passive notices (Low)

_Evidence class: source-verified; no runtime probe._

- `engine/species-husbandry.ts#speciesChoreAlerts` adds `yard_siting` and missing-assignment alerts without checking `head > 0`; `advanceSpeciesChoresNight` appends `SPECIES_CHORE_MISSED` and `PREDATION_EVENT` notices with no `enablingTool`.
- **Ledger/NAV:** none (alert/notice text only).
- **Fix:** skip yard/assignment alerts when `head <= 0`; add `enablingTool` to the missed-chore and predation-notice rows.
- **Regression:** negative: a head-0 dog herd produces no yard/assignment alert. Positive: a missed walk notice carries `enablingTool`.

---

## L4 — `repair_yard` is unreachable for a range-purchased dog until it is moved (Low)

_Evidence class: source-verified; no runtime probe._

- `engine/species-husbandry.ts#performSpeciesChore` `repair_yard` (`:500-518`) requires `housing === 'confined' || housingId !== undefined`. A dog bought with `housing: 'range'` and no `housingId` has `yardSiting.secured=false, sheltered=false`, and `repair_yard` returns `PRECONDITION_FAILED`; the `yard_siting` alert names `repair_yard`.
- **Ledger/NAV:** recovery is blocked before any ledger posting; no cash moves while blocked.
- **Fix:** either allow `repair_yard` to re-site a working animal regardless of housing, or have the alert/description name `move_herd` first.
- **Regression:** negative: a range dog's `repair_yard` succeeds (or names `move_herd`); positive: a confined dog's repair works unchanged.

---

## Resolved since prior audit

Prior audit `prompt_results/consequences/animals/08-guardian-dogs/` reported F1-F12 (with F3b). Re-checked against the 2026-12-29 tree:

| Prior finding | Status | Current evidence |
|---|---|---|
| F1 handling/bite unreachable | **Still open** (H1) | `observe.ts:1815` passes only `{wellbeing}` to `ownerStatusPayload`; `advanceHerdIncidentsNight` is the only `postGuardianDogLiability` caller |
| F2 walk invisible without dog-herd registration; wrong code | **Still open** (H2), plus the water-care precondition | `guardianWalkReduction` (`species-husbandry.ts:605`) reads only `herd.predation`; `assignGuardian` returns a single `GUARDIAN_WALK_STALE` for walk/water/yard causes |
| F3 disposal double charge | **Still open** (M1) | `chooseDisposalMethod` (`predation.ts:750`) pays before `recordDisposalCareTask`; `recordCareTask` no-ops on a same-phase dispose |
| F3b depopulation indemnity for a guardian dog | **Still open** (H3) | no species gate in `reportDiseaseFollowup`/`depopulationPlan` |
| F4 `get_herd_status` event-count band | **Still open** (M3) | `foundation.ts:723` uses `events.length` |
| F5 no unassign / stale dead-dog refs | **Still open** (M4) | no `unassign` action; no pruning in `advancePredationNight` |
| F6 no owner workload coupling | **Still open** (M5) | `performSpeciesChore` never writes `hoursByOperator` |
| F7 `MAX_PREDATION_EVENTS` saturation | **Still open** (M6) | `predation.ts` `events.length >= MAX_PREDATION_EVENTS → continue` |
| F8 fire/spill does not invalidate yard | **Still open** (M7) | no `yardSiting` writer in incident path |
| F9 welfare penalty too small | **Still open** (M8) | `herdWelfare` siting penalty max 5 |
| F10 stale descriptions | **Still open** (L1) | descriptions still omit `repair_yard`/`water_yard`/`guardian_dog` |
| F11 status omits yard/walk/assignment | **Still open** (L2) | `get_species_status`/`get_herd_status`/`manage_predation status` unchanged |
| F12 dead-dog alerts / passive notices | **Still open** (L3) | `speciesChoreAlerts` has no `head>0` guard |

New in this pass: **H4** (`rehome_livestock` bypass), **M2** (interleaved chore double-claim), **L4** (range-dog yard repair), and the water-care predecessor in **H2**.

The entity-readiness findings previously marked resolved remain resolved in current source: GD-01 cross-herd guardian effect (`assignedGuardianReduction`/`predationRisk`), GD-02 cap (`WORKING_DOG_CAP=4`, `WORKING_DOG_LIMIT_EXCEEDED`), GD-03 dead/ill fail-closed (`guardianWalkReduction`, `withoutGuardianWalkStamp`, `assertPredationState`), GD-04/GD-09 no installable dog control (`PREDATOR_CONTROLS`, `UNKNOWN_PRODUCT`), GD-05 provider keys, GD-06 manure baseline 0.5 kg, GD-07 persisted `workingAnimal`/`yardSiting`, GD-08 `ANIMAL_IDS`.
