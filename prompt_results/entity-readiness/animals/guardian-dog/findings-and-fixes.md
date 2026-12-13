# Findings and fixes - guardian dog

Severity: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), **Medium** (partial mechanic, hidden state, material agent
friction), **Low** (localized schema/document/helper drift).

Totals: 1 Critical, 0 High, 1 Medium, 7 Low. All are source-verified; none was
runtime-probed.

---

## Critical

### GD-04 - The auction outlet pays cash for a guardian dog
- **Where:** `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (auction branch) with `#auctionBookValueCentsPerHead`; `predation`/product paths are not consulted.
- **What:** the no-product identity is enforced on the product and processor paths, but the live auction path prices any herd from `herd.valueCents/head`. For a dog there is no cull product, so the base is the 40,000 c purchase basis times welfare, less 200 bps commission, yardage, 2.5 % shrink and transport - a real cash payment and a `sale` movement for an animal that should have no sale outlet. With a welfare premium above 1 the net can approach or slightly exceed the purchase price. Economically it is a bounded book-value recovery rather than an unbounded mint, but the brief classifies any cash-for-dog path as Critical and the identity is breached.
- **Exact fix:** in the auction branch (and `sell`/`cull` if they ever price a dog), refuse `guardian_dog` and any species without a `CULL_PRODUCT_BY_SPECIES` entry with a specific `NO_SALE_OUTLET` code pointing to `euthanize_livestock`/disposal or a transfer action.
- **Positive regression:** `auction` on a dog returns `NO_SALE_OUTLET`, cash and head unchanged.
- **Negative regression:** a swine auction still settles at its graded price.

---

## Medium

### GD-05 - `workingAnimal` is persisted but never read
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:2261` (writer); `src/farmbench/engine/state/herd-state.ts#HerdState.workingAnimal` (type); no reader anywhere.
- **What:** the working-animal classification is a stored flag with no consumer; all behaviour keys on `speciesId === 'guardian_dog'`.
- **Exact fix:** consume it in `species-husbandry.ts#guardianWalkReduction` / `predation.ts#assignGuardian`, or remove the field.
- **Positive regression:** the guardian gate names the persisted flag and still refuses a non-guardian.
- **Negative regression:** non-working species are unaffected.

---

## Low

### GD-01 - The brief's guardian registration path is stale
- **Where:** `predation.ts#installPredatorControl` (`PREDATOR_CONTROLS` has no guardian_dog; the risk function filters legacy guardian controls) vs `predation.ts#assignGuardian`.
- **What:** the brief says the dog is registered through `installPredatorControl`; current source uses `assign_guardian` and ignores legacy controls.
- **Exact fix:** correct the brief/`lat.md` text; no code change.
- **Positive regression:** docs name `assign_guardian`.
- **Negative regression:** installing a fence still works.

### GD-02 - `walk_guardian_dogs` is not a `CARE_TASK_SPECS` id
- **Where:** `species-husbandry.ts#SPECIES_CHORES.walk_guardian_dogs` vs `care.ts#CARE_TASK_SPECS`.
- **What:** the walk chore is real but lives in the species-chore table, not the care-task table named by the brief.
- **Exact fix:** correct the brief/`lat.md`; no code change.
- **Positive regression:** docs name the species chore.
- **Negative regression:** `husbandry_task` unchanged.

### GD-03 - The "no housing cap entry" premise is stale
- **Where:** `livestock-constants.ts#HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP`.
- **What:** the species has a housing cap entry (4); the absence is handled safely everywhere anyway (`?? 100` fallbacks).
- **Exact fix:** correct the brief/`lat.md` text; no code change.
- **Positive regression:** docs match source.
- **Negative regression:** the cap still refuses a fifth dog.

### GD-06 - A `yard` herd is scored as confined
- **Where:** `livestock-welfare.ts#herdWelfare` (housing kind undefined -> `(herd.housing ?? 'confined') === 'range' ? 20 : 12`).
- **What:** an outdoor working dog gets the confined housing score and a `confined` issue, even with a secured, sheltered yard.
- **Exact fix:** map `housing === 'yard'` to the outdoor points and read `yardSiting` for facilities.
- **Positive regression:** a secured yard scores as outdoor housing.
- **Negative regression:** indoor species unchanged.

### GD-07 - No dog-specific thermal alert
- **Where:** `src/farmbench/engine/observe-alerts.ts`.
- **What:** heat/cold reaches health, but no alert names `shelter`, `repair_yard` or `water_yard` before loss.
- **Exact fix:** add a `dog:thermal:<herd>` alert on heat onset or dangerous wind chill when the yard is unsheltered.
- **Positive regression:** the alert appears before health loss.
- **Negative regression:** a sheltered yard gets no alert.

### GD-08 - A dead dog's id remains in `guardianHerdIds`
- **Where:** `predation.ts#assignedGuardianReduction` (contribution 0 but id kept).
- **What:** the risk math is correct; the persisted list is stale and can mislead a status read.
- **Exact fix:** prune dead ids on the death settlement or in the reduction loop and report them.
- **Positive regression:** the list no longer names a dead dog.
- **Negative regression:** a live dog stays listed.

### GD-09 - No fixed-seed paired proof of the deterrence magnitude
- **Where:** `docs/reference/scripted-year-baseline.json` (no guardian-dog lens).
- **What:** the direction of the effect is source-verified; the economic magnitude is unproven.
- **Exact fix:** add a zero-dog vs 1-4-dog counterfactual lens on a fixed seed and publish the avoided-loss delta.
- **Positive regression:** a published delta.
- **Negative regression:** the no-op seed is unchanged.
