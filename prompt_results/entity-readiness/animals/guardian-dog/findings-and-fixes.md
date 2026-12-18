# Findings and fixes - guardian dog

Evidence classes: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No source, test, catalog, config or `lat.md/` file was modified. IDs GD-01..GD-09 and GD-F* are inherited from earlier passes; GD-10+ are new in this pass.

## Inherited findings

### GD-01 - Legacy `guardian_dog` control entries are ignored (Medium, still open)

- Evidence (source-verified): `src/farmbench/engine/predation.ts#predationRisk` filters `control.controlId !== 'guardian_dog'`; `#predationProtectionEffect` does the same. `#installPredatorControl` only accepts ids in `#PREDATOR_CONTROLS`, which excludes `guardian_dog`. A herd that paid for the old guardian control loses that protection silently, and no tool can recreate or clear the record. The current path is `buy_livestock` -> `perform_species_chore walk_guardian_dogs` -> `manage_predation action=assign_guardian`.
- Fix: in `src/farmbench/engine/predation.ts`, migrate legacy `guardian_dog` control records to a guardian assignment during state load (or honour them with a deprecation notice and a paid removal), and publish the migration in `lat.md/livestock-systems.md`. Do not silently filter a paid control.
- Regression: positive - a state with one legacy control keeps a non-zero reduction or receives a migration notice and an equivalent assignment; negative - a sheep herd with only electric fence is unchanged.

### GD-02 - `walk_guardian_dogs` is a `SPECIES_CHORES` id, not `CARE_TASK_SPECS` (Medium, still open)

- Evidence (source-verified): `src/farmbench/engine/care.ts#CARE_TASK_SPECS` has no walk entry; `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES.walk_guardian_dogs` is 800c/7d/+1 health. `careStatus`, `herdIsNeglected` and the care-ledger view therefore cannot see the dog's core chore, and no worker hours are recorded (flat `labor` debit).
- Fix: add `walk_guardian_dogs` to `CARE_TASK_SPECS` (or alias it) so `recordCareTask`/`careStatus` and the per-phase allowance see it, and record operator hours through `recordOperatorHoursWorked`; or document the deliberate split. Keep one price authority.
- Regression: positive - a missed walk shows in `get_herd_status` care ages and neglect; negative - a sheep `foot_trim` remains unchanged.

### GD-03 - "No housing cap" premise is refuted (brief correction, not a code finding)

- Evidence (source-verified): `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP` (4), mirrored in `registry-livestock-sales.ts#HERD_CAPACITY_CAPS`. Do not re-report as an open housing-cap defect.

### GD-F3 - No explicit "no saleable product" rejection code (Low, still open)

- Evidence (source-verified): product refusals for a dog are generic (`UNKNOWN_PRODUCT`, `INVALID_SALE`); no working-animal-specific code exists.
- Fix: add a `WORKING_ANIMAL_NOT_SALEABLE` (or `NOT_A_PRODUCT_SPECIES`) code to `src/farmbench/tools/tool-codes.ts` and return it from `livestockSaleGate` (or the product/processing outlets) when the species has no product.
- Regression: positive - a dog product/processor attempt returns the specific code with no state change; negative - a sheep processor delivery still settles.

### GD-F4 - No controlled with/without-dog predation comparison (resolved by committed artifact)

- Evidence (committed-artifact): `tests/unit/entity-readiness/animals-guardian-dog.test.ts` (GD-01 block) asserts an assigned walked dog lowers `predationRisk` and that a dead dog or stale walk returns to baseline. This is committed evidence, **not** a runtime probe in this pass.

## New findings

### GD-10 - Auction outlet pays cash for guardian dogs at book value (Critical, money mint)

- Evidence (source-verified): `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` action `auction` has no species gate. `#auctionBookValueCentsPerHead` falls back to `herd.valueCents / head` when `CULL_PRODUCT_BY_SPECIES[species]` is undefined (it is for `guardian_dog`). A purchased dog books 40,000c/head, condition 5 gives `conditionFactor 1.15`, and `welfarePremiumMultiplier` adds up to 8%, so the auction base is roughly 44,000-48,000c/head. The reserve is 85% of that and the maximum of three spread bids always clears it, so the auction always sells. `livestockSaleBookValueEntries` posts the excess over book to `livestock_sales` income.
- Fix: in `src/farmbench/tools/livestock/registry-livestock-depth.ts`, refuse `guardian_dog`/`dog` (and any species absent from `CULL_PRODUCT_BY_SPECIES` and `DEFAULT_CULL_PRICE_CENTS_PER_KG`) on the `auction` action with a registered `WORKING_ANIMAL_NOT_SALEABLE` code before any price, head or cash write. Also gate `manage_livestock action=sell` and `cull_livestock` the same way. If a genuine transfer is wanted, make it a zero-cash rehome/transfer that removes the asset without proceeds.
- Regression: positive - `manage_livestock action=auction` on a dog returns the new code and leaves cash, head and ledger unchanged; negative - auctioning a sheep still pays its state-derived cull value and a dog bought then disposed never increases cash.

### GD-11 - Guardian refusal codes are unregistered and become harness errors (Critical)

- Evidence (source-verified): `src/farmbench/engine/predation.ts#assignGuardian` returns `NOT_A_GUARDIAN_DOG`, `GUARDIAN_NOT_LIVE`, `GUARDIAN_UNHEALTHY`, `GUARDIAN_WALK_STALE`, `GUARDIAN_ALREADY_ASSIGNED`. None appears in `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODE_LITERALS`, `DOMAIN_REJECTION_CODES`, `ERROR_CODES`). `src/farmbench/runner/dispatcher.ts:1575` converts any unregistered handler code into `HARNESS_ERROR` and `pushHarnessError`, which is a harness fault for the attempt.
- Fix: register each code in `src/farmbench/tools/tool-codes.ts` (result literals plus `DOMAIN_REJECTION_CODES`) so they surface as `rejected`, not `error`.
- Regression: positive - `assign_guardian` on an unwalked dog returns `GUARDIAN_WALK_STALE` with status `rejected` and no harness error; negative - an actually unknown literal still fails `isKnownToolCode`.

### GD-12 - `remove_manure` on a guardian dog throws a harness error (Critical)

- Evidence (source-verified): `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock` calls `manureHandlingEconomics`, which calls `grazing.ts#penManureKgPerDay`; `grazing.ts#DAILY_MANURE_KG_PER_HEAD` has no `guardian_dog` entry, so it throws `TypeError('species guardian_dog has no manure rate')`. `tool-codes.ts#classifyToolError` maps an unexpected `TypeError` to `HARNESS_ERROR` (`harness: true`).
- Fix: add `guardian_dog: 0.5` to `src/farmbench/engine/grazing.ts#DAILY_MANURE_KG_PER_HEAD` (synced with `animals.json` and `SPECIES_LIFECYCLE_BASELINES`), or make `penManureKgPerDay` fall back to the calibrated baseline instead of throwing for a catalog animal.
- Regression: positive - `manage_livestock action=remove_manure` on a dog returns `OK`, reduces `manureKg` and posts the handling cost; negative - a truly unknown species still fails safely with a domain code, not a harness fault.

### GD-13 - Guardian assignment needs the dog itself registered for predation, undocumented (High)

- Evidence (source-verified): `species-husbandry.ts#guardianWalkReduction` reads only `herd.predation.guardianWalk*`; `#performSpeciesChore` writes those fields only when `herd.predation !== undefined` (`species-husbandry.ts:474-490`); `predation.ts#assignGuardian` refuses when `guardianWalkReduction(dog, clock) <= 0`. The committed test hides this by calling `registerPredation` on the dog first (`tests/unit/entity-readiness/animals-guardian-dog.test.ts#guardedSetup`). The tool description and `lat.md` say only buy -> walk -> assign.
- Fix: either persist the walk stamp on the herd (e.g. a `guardianWork` seam or `speciesDetail`) and have `guardianWalkReduction` read that, or make the assign path accept the `speciesDetail` stamp; if the predation seam really is required, have `walk_guardian_dogs` register it (or return a data hint `registerHerdForPredation`) and state the step in the tool description and docs.
- Regression: positive - buy -> walk -> assign succeeds on a fresh dog with no manual registration; negative - an unwalked dog still returns `GUARDIAN_WALK_STALE` and a dead dog still contributes zero.

### GD-14 - Multiple guardian dogs cannot stack; the 0-4 cap is decorative (High)

- Evidence (source-verified): `species-husbandry.ts#guardianWalkReduction` uses `headFactor = max(0, min(1, herd.head))`, so any herd with >= 1 dog contributes at most 0.55. `registry-livestock-sales.ts#buyLivestock` merges every dog purchase into the first `guardian_dog` herd (`existingIndex`), so only one dog herd can exist at a time; `predation.ts#MAX_GUARDIAN_HERDS` (4 herd ids per protected herd) is therefore unreachable. `lat.md` advertises "up to four working dogs" and multiplicative combination.
- Fix: scale a dog herd's contribution by its live head (for example `1 - (1 - perDog)^min(head, WORKING_DOG_CAP)`), or allocate each purchased dog to its own herd record so `MAX_GUARDIAN_HERDS` can be used. Publish the combined curve.
- Regression: positive - 4 walked dogs on one protected herd reduce risk more than 1; negative - 0 dogs, a dead dog and a stale walk all return baseline.

### GD-15 - The guard herd is itself unmitigated prey once registered (High)

- Evidence (source-verified): `predation.ts#advancePredationNight` loops **every** herd with a predation seam and draws `predationRisk` for it; there is no guardian species exclusion. Registering the dog (required by GD-13) gives it a prey herd with no guardian of its own, ~1-2%/night risk and roughly 1-2 kill events/year expected. A one-dog herd empties on its first kill and protection drops to zero. `assignGuardian` also allows a dog to guard itself (GD-25), the only accidental mitigation.
- Fix: exclude `guardian_dog` herds from the prey draw (a guard is not the guarded enterprise), or give the dog herd a species-specific low risk and a self-protection rule, and document the dog's own mortality exposure. Do not require a prey registration just to hold a walk stamp.
- Regression: positive - a registered dog herd takes no predator kill over a seeded year while a sheep herd still does; negative - removing the dog still raises the protected herd's risk.

### GD-16 - Live-head sell/cull accept a dog at 0 cents with `OK` (Medium, destructive)

- Evidence (source-verified): `registry-livestock.ts#sellLivestock` accepts `priceCentsPerHead = 0` and removes the head; `animal-care.ts` `cull_livestock` does the same with a genetics cull record. Neither returns a species-specific refusal. The sell path can additionally collide with the walk-stamp invariant and be rejected after the fact.
- Fix: refuse working-animal species on both outlets with the same `WORKING_ANIMAL_NOT_SALEABLE` code as GD-10, or route them to a zero-cash transfer/disposal that is explicit in the result.
- Regression: positive - a dog sell/cull returns the code and preserves head/value/ledger; negative - a sheep cull still pays its cull value and removes head.

### GD-17 - GD-02 (Medium)

See inherited GD-02.

### GD-18 - GD-01 (Medium)

See inherited GD-01.

### GD-19 - Yard water readiness is sticky and hidden from alerts (Medium)

- Evidence (source-verified): `buy_livestock` sets `yardSiting.water` true from the starter reserve and nothing ever sets it false; `guardianWalkReduction` additionally requires a `care.lastWaterCheck` within `GUARDIAN_WATER_FRESH_DAYS` (2) and `waterReserveL > 0`. `speciesChoreAlerts` reports the yard siting from the sticky flags only, so an agent can be told the yard is fine while deterrence is zero.
- Fix: derive `yardSiting.water` from live reserve plus the care stamp (or publish a separate `waterFresh` field), and make the yard-siting alert include stale water with `water_yard` as the enabling tool.
- Regression: positive - a dog watered > 2 days ago shows the alert and zero efficacy; negative - a freshly watered dog shows full efficacy and no alert.

### GD-20 - `workingAnimal` is persisted but never read (Medium)

- Evidence (source-verified): written in `registry-livestock-sales.ts#buyLivestock`, validated in `invariants-livestock.ts`, read nowhere else. Deterrence uses `speciesId` and `yardSiting`.
- Fix: either read the flag in `predation.ts`/`livestock-welfare.ts`/sale gating (one identity), or remove it and rely on `speciesId` with a documented mapping. Do not keep two identities.
- Regression: positive - a herd with `workingAnimal: false` is not treated as a guard; negative - a `guardian_dog` herd with the flag behaves exactly as today.

### GD-21 - Dog manure cannot re-enter the nutrient cycle and is not documented as excluded (Medium)

- Evidence (source-verified): `manure-application.ts#MANURE_PROFILE_BY_SPECIES` has no dog entry, so `apply_manure` returns `UNSUPPORTED`; `manure-storage.ts#applyFinishedCompost` returns `UNSUPPORTED` for dog feedstock. Manure can only accumulate, fill storage, or (currently crash on) removal.
- Fix: add a guardian_dog manure profile (or an explicit "companion animal, no agronomic nutrient credit" documented exclusion) and make `apply_manure`/compost return a clear domain code with the disposal route. Keep the mass ledger reconciled.
- Regression: positive - dog manure can be applied (or is explicitly refused with a documented code) and the mass ledger balances; negative - sheep manure keeps its existing profile.

### GD-22 - No licensed treatment product for guardian dogs (Medium)

- Evidence (source-verified): `livestock-husbandry.ts#TREATMENT_PRODUCT_RULES` lists species for each product; `guardian_dog` appears in none, so `antibiotic`, `wormer`, `antibiotic-la` etc. return `PRODUCT_SPECIES_MISMATCH`. Only an unlisted product name is accepted.
- Fix: add a dog-appropriate rule (or an explicit veterinary-only path with `call_vet`/`issue_vet_script`) and publish it in the treat action data.
- Regression: positive - a labelled dog treatment records and gates withdrawal; negative - a sheep-only product still refuses on a dog.

### GD-23 - Predation risk readout depends on the phase (Medium)

- Evidence (source-verified): `predation.ts#predationRisk` keys the pressure draw on `rngPhaseCoordinate(clock.yearIndex, clock.phase, ...)`; the Night draw uses phase `night` while `predationRiskView` is read in the current phase. The absolute probability (and band) can differ between the readout and settlement, though `predationProtectionEffect` compares within one phase.
- Fix: use a fixed phase identity (or no phase) for the predation pressure coordinate so one day has one risk, and add a test that the Morning read equals the Night probability.
- Regression: positive - `predationRisk` is identical across phases for the same day/seed; negative - a different day or herd still changes it.

### GD-24 - Ordinary fox-raid path ignores guardian dogs (Medium)

- Evidence (source-verified): `livestock-tick-helpers.ts#applyFoxRaid` reduces ranging poultry only on `predatorProofed`; it never consults `guardianHerdIds`/`guardianWalkReduction`. A guardian dog protects only the separate opt-in predation seam.
- Fix: feed assigned guardian reduction into the fox-raid take (or route the fox raid through `predationRisk`), and document the two paths.
- Regression: positive - a walked assigned dog reduces a ranging poultry fox raid; negative - no dog leaves the raid unchanged.

### GD-25 - A guardian dog can guard its own herd (Low)

- Evidence (source-verified): `predation.ts#assignGuardian` has no `herdId !== guardianHerdId` check; with the dog's own predation seam registered and a fresh walk, it assigns itself and `assignedGuardianReduction` then reduces its own risk.
- Fix: reject `herdId === guardianHerdId` with a registered code.
- Regression: positive - self-assignment is refused with no mutation; negative - dog A can still guard sheep B.

### GD-26 - `get_predation_risk` is in the fallback vocabulary but no tool exists (Low)

- Evidence (source-verified): `src/farmbench/tools/input-schema-fallbacks.json` contains `get_predation_risk`; no registry entry or handler exists. Risk is only available through `manage_predation action=risk` and observation.
- Fix: either register the read tool or remove the fallback entry so the vocabulary matches the registry.
- Regression: positive - the advertised name resolves to a registered tool or is absent; negative - `manage_predation action=risk` is unchanged.

### GD-27 - `MANAGE_LIVESTOCK_ACTIONS` is unused and `auction` is unadvertised (Low)

- Evidence (source-verified): the exported list in `registry-livestock.ts` has no consumer, and it omits `auction`, which `manageLivestockDepth` still dispatches.
- Fix: use the list to build the tool schema/description, or delete it; include `auction` if it stays supported (or remove the auction path per GD-10).
- Regression: positive - every dispatchable action is advertised and vice versa; negative - an unknown action still returns `VALIDATION_ERROR`.

### GD-28 - `buy_livestock` description omits the guardian dog (Low)

- Evidence (source-verified): the description lists layer/broiler/beef/feedlot/sheep/swine/dairy, while `ANIMAL_IDS` in the schema includes `guardian_dog`.
- Fix: add the species (and the 0-4 cap note) to the description.
- Regression: positive - the description enumerates every schema species; negative - the schema is unchanged.

### GD-29 - Breeding a guardian dog returns a generic poultry-flavoured rejection (Low)

- Evidence (source-verified): `breedLivestock` returns `VALIDATION_ERROR` with `reason: 'species does not breed via gestation (layers/broilers use hatchery)'` for a dog.
- Fix: return a `WORKING_ANIMAL_NOT_BREEDABLE` code with a dog-appropriate reason.
- Regression: positive - the dog gets the specific code; negative - layers still route to the hatchery guidance.

### GD-30 - `SPECIES_HEAT_RECOVERY_SHARE` has no guardian-dog value (Low)

- Evidence (source-verified): the table omits the dog; `heatRecoveryShareFor` silently uses `DEFAULT_HEAT_RECOVERY_SHARE`.
- Fix: publish a dog value (or document the default as deliberate).
- Regression: positive - the dog's heat recovery is a named value; negative - other species are unchanged.
