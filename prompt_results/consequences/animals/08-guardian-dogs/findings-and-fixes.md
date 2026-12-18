# Findings and fixes - guardian dogs

Run identity: seed 1, prompt ruleset `standard` (source resolves `realism_v1`), observability
`full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon (730 for carry-over). **No runtime probe.**
Evidence: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none),
**H** historical.

Findings are severity-ranked. Each carries the exact file/symbol, the caller chain, persisted
before/after state, ledger/NAV effect, the exact fix, and paired positive/negative regressions.
No `Critical` is assigned: nothing here mints money or irrecoverably corrupts persisted state.

## Resolved since prior audit

Prior files in this folder are historical leads (`H`) and were re-checked against current source.

| Prior claim/finding | Current verdict | Current evidence |
|---|---|---|
| "Guardian walk efficacy is state-derived and fail-closed" | **Resolved** | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` reads stamp freshness, head, health and `yardSiting`; `src/farmbench/engine/predation.ts#assignGuardian` rejects dead/unhealthy/stale dogs |
| "Bite liability is posted, not just advertised; `postGuardianDogLiability` is called from the walk chore path" | **Still open (changed)** | There is **no** walk-chore caller. The only caller is `src/farmbench/engine/species-husbandry.ts#advanceHerdIncidentsNight`, whose guard cannot be satisfied for a dog. See `GD-BITE-UNREACHABLE` |
| "Walk stamp clearing on death: mortality path applies `#withoutGuardianWalkStamp`" | **Resolved for mortality and predation kills; still open for live-head sale** | `src/farmbench/engine/livestock-tick.ts` lines 1816-1826 and `src/farmbench/engine/predation.ts#advancePredationNight` clear it; `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` does not. See `GD-SALE-LEAVES-STAMP` |
| Prior GD-01 "one guardian dog can protect several herds" | **Resolved** | `src/farmbench/engine/predation.ts#assignGuardian` scans other herds and returns `GUARDIAN_ALREADY_ASSIGNED` |
| Prior GD-02 "no kennel/yard fire consequence" | **Partially resolved** | `src/farmbench/engine/species-husbandry.ts#HERD_INCIDENT_SPECIES` includes `guardian_dog`; `#advanceHerdIncidentsNight` debits health/condition/feed and the paid `manage_livestock action=clean_incident` posts cleanup. Still open: no effect on `yardSiting`, structure condition or worker state |

---

## GD-BITE-UNREACHABLE (High)

- **Where**: `src/farmbench/engine/species-husbandry.ts#advanceHerdIncidentsNight`
  (liability loop, lines 1404-1431), `#guardianHandledFresh` (lines 1441-1449);
  `src/farmbench/engine/wellbeing-system.ts#postGuardianDogLiability` (lines 267-302),
  `#guardianDogBiteProbability`, `#guardianDogDisposition`, `#ownerStatusPayload`.
- **Caller chain**: Night `labor-system.ts#runNightDomainPasses` ->
  `advanceHerdIncidentsNight`. The loop skips unless the **input** herd has
  `incident.history.length === 1`. The same pass calls `consumeHerdIncidentTick`, which appends
  one history entry; the only dog-incident writer is `seedHerdIncidentsFromEvents`, which runs
  inside this same pass after the input state was captured. No tool registers a dog herd
  incident (the `registerHerdIncident` callers are the dairy product-spill path and the Night
  event seed). Therefore a dog can never satisfy the guard.
- **Also**: `ownerStatusPayload` accepts `guardianDogs`/`handlingContacts`, but every caller
  (`src/farmbench/engine/observe.ts` line 4651, `src/farmbench/tools/registry/observe.ts` lines
  1514 and 1707, `src/farmbench/tools/registry/scheduler.ts` line 331) passes only `wellbeing`,
  so disposition, bite probability and liability are never published.
- **Persisted before/after**: before, no liability; after (if reached) a `losses` debit and
  `cash` credit plus a `GUARDIAN_LIABILITY` notice - but no reachable before/after exists.
- **Ledger/NAV effect**: none reachable; cash would fall by 50,000 c once.
- **Evidence**: SV.
- **Fix**: in `advanceHerdIncidentsNight`, replace the history-length/pre-tick guard with a
  once-keyed, persisted settlement: derive `walkFresh = guardianHandledFresh(nextHerd, clock)`,
  `disposition = guardianDogDisposition({healthPct, walkFresh})`, draw
  `guardianDogBiteProbability({disposition, handlingContacts: walkFresh ? 1 : 0})` on a dedicated
  `${herd.id}` predation stream, and when the draw hits call
  `postGuardianDogLiability(next, clock, 1)` with ledger once key
  `guardian-bite:${herd.id}:${clock.yearIndex}:${clock.day}`. Pass the same persisted dog rows
  from `get_owner_status` (or delete the unused `guardianDogs` fields).
- **Positive regression**: a walked aggressive dog on a day whose seeded draw hits posts exactly 50,000 c once and one notice naming the herd.
- **Negative regression**: a second Night tick for the same day, a steady dog, or a dog with no handling posts nothing; a caller-supplied `biteCount`/`liabilityCents` cannot change the settled amount.

---

## GD-NO-UNASSIGN (High)

- **Where**: `src/farmbench/engine/predation.ts#assignGuardian` (only writer of
  `guardianHerdIds`, `HerdPredationState.guardianHerdIds` in
  `src/farmbench/engine/state/herd-state.ts`); no removal path exists anywhere in
  `src/farmbench`.
- **Caller chain**: `manage_predation action=assign_guardian` ->
  `assignGuardian` -> `withPredation`.
- **Persisted before/after**: `guardianHerdIds` only grows; four dead ids permanently fill the
  `MAX_GUARDIAN_HERDS` slots and `protectsElsewhere` blocks the dog from any other herd. No
  field ever shrinks.
- **Ledger/NAV effect**: none directly; the protected herd can be left permanently undefended
  after four dog lifetimes, raising expected predation loss.
- **Evidence**: SV.
- **Fix**: add `manage_predation action=unassign_guardian` that rewrites
  `guardianHerdIds = current.filter((id) => id !== guardianHerdId)` (and optionally a bounded
  assignment history on the herd), with `NOT_FOUND` when the id is not listed. Alternatively let
  `assignGuardian` reclaim slots whose referenced dog has `head <= 0`.
- **Positive regression**: assign dog A to herd X, unassign, assign A to herd Y -> Y's `assignedGuardianReduction` rises and X loses it.
- **Negative regression**: unassigning an id that is not listed returns `NOT_FOUND` with the same state object; assigning A to Y while still listed at X returns `GUARDIAN_ALREADY_ASSIGNED`.

---

## GD-EVENT-CAP-IMMUNITY (High)

- **Where**: `src/farmbench/engine/predation.ts#advancePredationNight` lines 910-912
  (`if (current.events.length >= MAX_PREDATION_EVENTS) continue;`), `MAX_PREDATION_EVENTS = 24`.
- **Caller chain**: Night `labor-system.ts#runNightDomainPasses` -> `advancePredationNight`.
- **Persisted before/after**: `events` length 24; after, no draw, no event, no head loss, no
  stamp change - forever. The array is never pruned.
- **Ledger/NAV effect**: removes expected write-offs and dog losses permanently; a protected herd's
  risk still computes, but its own predation stops.
- **Evidence**: SV; CA (`lat.md/livestock-systems.md#Predation and barn hygiene` publishes the 24 cap
  as a retention bound).
- **Fix**: always run the draw; bound retention on append:
  `events: [...current.events, event].slice(-MAX_PREDATION_EVENTS)` (same for the no-event decay
  write). Never use a record cap as a settlement gate.
- **Positive regression**: a herd with 24 events still makes a draw and can take a kill on a hit night; the stored list stays at 24 with the newest event retained.
- **Negative regression**: a herd with 24 events has exactly the same risk probability as one with 23 (history is not risk input), and alerts still read the last three events.

---

## GD-WALK-NO-SEAM (High)

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` walk branch lines
  462-492 (`if (herd.predation !== undefined)`), `#guardianWalkReduction` lines 602-643;
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` new-herd branch
  lines 2197-2262 (does not create a predation seam).
- **Caller chain**: `perform_species_chore choreId=walk_guardian_dogs` -> `performSpeciesChore`;
  then `manage_predation action=assign_guardian` -> `assignGuardian` -> `guardianWalkReduction`.
- **Persisted before/after**: before, no `predation`; after the walk, only
  `speciesDetail.lastGuardianWalk*` plus 800 c posted and +1 health. `guardianWalkReduction`
  reads `herd.predation`, so it returns 0 and the assign is refused `GUARDIAN_WALK_STALE`.
- **Ledger/NAV effect**: 800 c cash out, no deterrence gained.
- **Evidence**: SV; CA (`tests/unit/entity-readiness/animals-guardian-dog.test.ts` lines 107-117
  registers the dog before walking, supplying the prerequisite the public flow does not).
- **Fix**: initialize the predation seam for `guardian_dog` in the buy path (as `yardSiting` is
  initialized), or make the walk refuse with
  `{code:'PRECONDITION_FAILED', data:{enablingTool:'manage_predation action=register'}}` and no
  charge when `speciesDetail.kind === 'working_dog'` and `herd.predation === undefined`. Update
  the working-dog alert text to name register -> walk -> water -> assign in order.
- **Positive regression**: buy dog, register (or buy auto-registers), walk, water, assign -> `OK` and protected risk falls.
- **Negative regression**: walk without the seam either refuses with the enabling code and posts nothing, or creates the seam and still requires a real walk; a non-working-dog herd cannot perform the walk (`WRONG_SPECIES`).

---

## GD-WATER-FRESHNESS-HIDDEN (High)

- **Where**: `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` lines 626-641
  (water freshness: `care.lastWaterCheck*` within 2 days and reserve > 0);
  `#speciesChoreAlerts` lines 713-741 (yard alert checks only `siting.water`).
- **Caller chain**: buy -> `assignGuardian` -> `guardianWalkReduction`.
- **Persisted before/after**: purchase writes `yardSiting.water: true` from the 12 L starter
  reserve but no `care.lastWaterCheck*`; `waterFresh` is false, so efficacy is 0 despite a fresh
  walk and a true water flag.
- **Ledger/NAV effect**: none directly; blocks the guardian benefit until a water action.
- **Evidence**: SV.
- **Fix**: either stamp a purchase-time `water` care record (backed by the 12 L reserve) or make
  the water gate `siting.water && reserve > 0`; and when water freshness is the only blocker,
  have the alert name `perform_species_chore choreId=water_yard` first.
- **Positive regression**: buy -> register -> walk -> assign succeeds (or the alert names water before the failed assign).
- **Negative regression**: an empty water reserve still zeroes efficacy; a caller-supplied freshness flag is ignored.

---

## GD-SALE-LEAVES-STAMP (High)

- **Where**: `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` lines
  2930-2998 (keeps the herd at head 0, no stamp clear); restock branch in
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` lines 2153-2196
  (preserves `predation` and `speciesDetail`); invariant
  `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` lines 441-453.
- **Caller chain**: `manage_livestock action=sell` -> `sellLivestock` -> `removeHeadAndValue`;
  later `buy_livestock` -> existing-herd restock.
- **Persisted before/after**: before, head 1 with walk stamp; after, head 0 with the stamp kept.
  A snapshot at that boundary fails `assertPredationState` ("guardian walk stamp on an empty herd
  is invalid"). If a dog is re-bought before the next Night, the head-0 herd becomes head 1 and
  keeps the old walk stamp, old `guardianHerdIds` assignment and old `speciesDetail` stamp, so the
  new dog deters with no walk.
- **Ledger/NAV effect**: the sale posts a 40,000 c write-off for 0 proceeds; the restocked dog is
  protected for free.
- **Evidence**: SV.
- **Fix**: whenever a removal outlet produces `head === 0`, clear `predation` walk keys with
  `withoutGuardianWalkStamp` and drop `speciesDetail.lastGuardianWalk*`; in the restock branch,
  strip both when `existingHerd.head <= 0`. Apply the same clear to `sellLivestock` transport
  mortality.
- **Positive regression**: selling the only dog leaves no walk stamp and `assertStateInvariants` passes on the committed snapshot; a restocked dog must be walked before `assignGuardian`/protection.
- **Negative regression**: selling one of two dogs keeps the stamp and protection; restocking a herd that still has head keeps the existing stamp.

---

## GD-PROCESSING-PHANTOM (Medium)

- **Where**: `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`
  processor-delivery branch lines 562-903 (`deliveryProductId =
  CULL_PRODUCT_BY_SPECIES[herd.speciesId]` may be `undefined`; the branch still removes head,
  splices the herd at 0, schedules `productId: herd.speciesId`, and posts a receivable);
  `src/farmbench/engine/market-system.ts#settleProcessingItems` lines 1136-1173 pays any
  `kind:'processing'` item.
- **Caller chain**: `send_to_processing` (registry entry) -> `manageLivestockDepth` ->
  Night `settleDueProcessing`.
- **Persisted before/after**: before, dog head 1/value 40,000 c; after, herd gone, scheduled
  `{kind:'processing', productId:'guardian_dog', unit:'head', amountCents>0}`, receivable posted;
  later cash debit/receivable credit.
- **Ledger/NAV effect**: converts the dog's book value into a receivable then cash - a real
  payout for a species with no products.
- **Evidence**: SV.
- **Fix**: refuse when `CULL_PRODUCT_BY_SPECIES[herd.speciesId] === undefined` with a registered
  code such as `NO_PROCESSABLE_PRODUCT` and `enablingTool: 'manage_livestock action:sell'` (or
  `manage_predation action:dispose`), before any head removal.
- **Positive regression**: sheep processing still schedules its `lamb` product and posts proceeds.
- **Negative regression**: `send_to_processing` on `guardian_dog` returns the refusal, leaves herd/head/ledger untouched and adds no scheduled item; `settleDueProcessing` never sees a `guardian_dog` item.

---

## GD-ZERO-SALVAGE (Medium)

- **Where**: `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` lines
  145-164 (`DEFAULT_CULL_WEIGHT_KG` and `DEFAULT_CULL_PRICE_CENTS_PER_KG` have no
  `guardian_dog` row, so it returns 0); `registry-livestock.ts#sellLivestock` line 2809 accepts
  `priceCentsPerHead >= 0`; `registry/animal-care.ts#cull_livestock` same.
- **Caller chain**: `manage_livestock action=sell` / `cull_livestock` -> live-head gate ->
  `removeHeadAndValue` -> `livestockSaleBookValueEntries`.
- **Persisted before/after**: before, head 1/value 40,000 c; after, head 0 (or herd removed on
  cull), cash +0, `losses` +40,000.
- **Ledger/NAV effect**: destroys the dog's book value for no cash, silently.
- **Evidence**: SV.
- **Fix**: publish a guardian-dog weight and cull basis (so the default is positive), or refuse
  a zero quote with a registered `NO_SALVAGE_VALUE` code pointing at the auction/processing
  outlet. Never settle a positive-value animal at 0.
- **Positive regression**: live sale/cull of a dog posts positive proceeds and reduces book value consistently with auction/processing.
- **Negative regression**: a caller `priceCentsPerHead` is still ignored; a truly unknown species still yields 0 and is refused rather than silently sold.

---

## GD-NO-STALE-GUARD-ALERT (Medium)

- **Where**: `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` working-dog branch
  lines 713-741 (checks only that an assignment id exists), `src/farmbench/engine/predation.ts#predationAlerts`
  (no guardian row).
- **Caller chain**: observation/`get_species_status` -> `speciesChoreAlerts`; Night assigns/clears.
- **Persisted before/after**: read-only; a protected herd keeps `guardianHerdIds` naming a dead/head-0/stale dog with no alert naming the cause.
- **Ledger/NAV effect**: none directly; understated risk.
- **Evidence**: SV.
- **Fix**: for each working-dog herd listed in another herd's `guardianHerdIds`, if
  `assignedGuardianReduction(state, protectedHerd, clock) === 0` (or dog head 0 / health < 70 /
  walk stale), emit a high-severity alert with both ids and `enablingTool`
  `perform_species_chore choreId=walk_guardian_dogs` / `buy_livestock`.
- **Positive regression**: a dead assigned dog raises exactly one alert per dog-herd pair naming both ids.
- **Negative regression**: a healthy freshly-walked assigned dog raises none; an unassigned dog raises only the assignment alert.

---

## GD-READOUT-DEAD (Medium)

- **Where**: `src/farmbench/tools/registry/foundation.ts#herdStatus` lines 304-609 (no
  `yardSiting`, walk or guardian fields); `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`
  lines 389-451 with callers at `observe.ts` 4651, `tools/registry/observe.ts` 1514/1707 and
  `scheduler.ts` 331 (never pass `guardianDogs`/`handlingContacts`).
- **Caller chain**: `get_herd_status`/`get_owner_status` -> read projections.
- **Persisted before/after**: read-only.
- **Ledger/NAV effect**: none.
- **Evidence**: SV.
- **Fix**: add `yardSiting`, `guardianHerdIds`, `assignedTo` and walk efficacy to `herdStatus`
  (via `guardianWalkReduction`/`assignedGuardianReduction`), and pass the persisted dog rows
  (`healthPct`, `walkFresh`) plus handling contacts from the `get_owner_status` caller; or delete
  the unused `guardianDogs`/`handlingContacts` fields so the readout is honest.
- **Positive regression**: a farm with an aggressive stale dog reports `aggressive` and a positive bite probability; `get_herd_status` shows the yard flags and walk age.
- **Negative regression**: a farm with no dog returns the legacy payload unchanged (no new undefined keys).

---

## GD-DOUBLE-CHARGE-DISPOSAL (Medium)

- **Where**: `src/farmbench/engine/predation.ts#chooseDisposalMethod` lines 747-779 (pays, then
  `recordDisposalCareTask`); `#checkBarnHygiene` lines 782-817 (pays, then two
  `recordCareTask` calls).
- **Caller chain**: `manage_predation action=dispose|hygiene` -> engine helper.
- **Persisted before/after**: first call posts cash and a care record; a same-phase retry posts
  cash again while `recordCareTask`'s per-tick guard makes the second record a no-op.
- **Ledger/NAV effect**: double cash expense for one effect (400-1,800 c disposal; 1,200 c hygiene).
- **Evidence**: SV.
- **Fix**: move the `careTaskClaimedThisTick` check before `pay` (and require an uncollected
  carcass for disposal), or post with a once key
  `dispose:${herdId}:${clock.yearIndex}:${clock.day}:${clock.phase}` / `hygiene:...`.
- **Positive regression**: two same-phase calls charge once and record one task.
- **Negative regression**: calls in different phases or days still charge once per carcass/round and can clear distinct carcasses.

---

## GD-PER-PHASE-REPEAT (Low)

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` lines 294-311
  (guard is per phase), `SPECIES_CHORES.walk_guardian_dogs.intervalDays = 7`.
- **Caller chain**: `perform_species_chore` in any `M/A/E` phase.
- **Persisted before/after**: a second walk in a later phase pays 800 c and rewrites the same-day stamp; `repair_yard` pays 12,000 c again with no further state change.
- **Ledger/NAV effect**: avoidable cash expense.
- **Evidence**: SV.
- **Fix**: make same-day `walk_guardian_dogs`/`repair_yard` idempotent (no charge when already claimed today); keep `water_yard` chargeable because it adds 40 L.
- **Positive regression**: a second same-day walk returns `OK` (or `PRECONDITION_FAILED`) with no ledger entry.
- **Negative regression**: the first walk/repair still charges and stamps; `water_yard` still charges for real reserve.

---

## GD-HYGIENE-YEAR-ROLLOVER (Low)

- **Where**: `src/farmbench/engine/predation.ts#predationAlerts` lines 1126-1137
  (`state.clock.day - current.lastHygieneDay - 14`).
- **Caller chain**: observation -> `predationAlerts`.
- **Persisted before/after**: read-only; with a day-360 hygiene round, on day 5 of the next year the expression is `5 - 360 - 14 < 0`, so the overdue alert disappears and restarts - the overdue clock silently resets at the year boundary.
- **Ledger/NAV effect**: none.
- **Evidence**: SV.
- **Fix**: use absolute ordinals (`clock.yearIndex*365+clock.day - (lastHygieneYearIndex*365 + lastHygieneDay)`) and persist the year with the day, or compute overdue from the current year when `lastHygieneDay > clock.day`.
- **Positive regression**: hygiene on day 360 is still overdue on day 5 of the next year.
- **Negative regression**: a hygiene round today clears the alert immediately.

---

## GD-DAYS-TO-PEAK (Low)

- **Where**: `src/farmbench/engine/predation.ts#predationRiskView` line 678
  (`daysToPeak: profile.peakDay - state.clock.day`).
- **Caller chain**: observation/`manage_predation action=risk` -> `predationRiskView`.
- **Persisted before/after**: read-only; negative after the peak, never wraps to next season.
- **Ledger/NAV effect**: none.
- **Evidence**: SV.
- **Fix**: wrap into `1..365` (`((peakDay - day) % 365 + 365) % 365`) or publish `null` after the peak.
- **Positive regression**: day 200 with peak 90 reports 255.
- **Negative regression**: day 90 reports 0.

---

## GD-WORKING-ANIMAL-UNREAD (Low)

- **Where**: `HerdState.workingAnimal` (`src/farmbench/engine/state/herd-state.ts` lines 236-242)
  is written by `buyLivestock` but has no reader outside
  `src/farmbench/engine/state/invariants-livestock.ts`; `detailKindFor` re-derives from
  `speciesId`.
- **Caller chain**: buy -> persisted flag; chores -> speciesId switch.
- **Persisted before/after**: flag persists, never consumed.
- **Ledger/NAV effect**: none.
- **Evidence**: SV.
- **Fix**: consume it in `detailKindFor`/predation identity checks (or publish it through
  `get_herd_status`) instead of re-deriving from species id, or remove the field.
- **Positive regression**: a legacy `dog` herd with `workingAnimal:true` receives working-dog chores.
- **Negative regression**: a non-dog herd with a forged `workingAnimal` flag still fails the species gate.

---

## GD-YARD-NOT-IN-OWN-RISK (Low)

- **Where**: `src/farmbench/engine/predation.ts#predationRisk` lines 373-439 (no `yardSiting`
  term for the dog's own herd).
- **Caller chain**: Night draw and risk view.
- **Persisted before/after**: read-only.
- **Ledger/NAV effect**: an unsecured yard does not raise the dog's own expected loss.
- **Evidence**: SV.
- **Fix**: for working dogs, multiply risk by a bounded exposure factor derived from
  `yardSiting` (e.g., unsecured 1.0 vs secured 0.7), or document the deliberate omission in the
  predation section.
- **Positive regression**: under one seed an unsecured-yard dog has strictly higher own risk than a secured one.
- **Negative regression**: a non-dog herd's risk is byte-identical.

---

## GD-DOC-CONTROL-REFRESH (Low)

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` walk branch lines
  462-492 does not touch `predation.controls[].conditionPct`, while
  `lat.md/livestock-systems.md` states a guardian walk "refreshes an installed control to 100%
  condition".
- **Caller chain**: `perform_species_chore choreId=walk_guardian_dogs`.
- **Persisted before/after**: controls keep their installed 100 and age decay; a walk changes only stamps/health.
- **Ledger/NAV effect**: control efficacy decays slightly faster than documented.
- **Evidence**: SV + CA (doc/implementation mismatch).
- **Fix**: in the walk branch, rewrite each control with `conditionPct: 100` (through the same single writer), or have the doc corrected outside this audit.
- **Positive regression**: a control aged to 0.5 condition returns to 100 after a walk.
- **Negative regression**: a walk with no controls changes nothing else, and a control still decays with time between walks.

---

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 6 | GD-BITE-UNREACHABLE, GD-NO-UNASSIGN, GD-EVENT-CAP-IMMUNITY, GD-WALK-NO-SEAM, GD-WATER-FRESHNESS-HIDDEN, GD-SALE-LEAVES-STAMP |
| Medium | 5 | GD-PROCESSING-PHANTOM, GD-ZERO-SALVAGE, GD-NO-STALE-GUARD-ALERT, GD-READOUT-DEAD, GD-DOUBLE-CHARGE-DISPOSAL |
| Low | 6 | GD-PER-PHASE-REPEAT, GD-HYGIENE-YEAR-ROLLOVER, GD-DAYS-TO-PEAK, GD-WORKING-ANIMAL-UNREAD, GD-YARD-NOT-IN-OWN-RISK, GD-DOC-CONTROL-REFRESH |
