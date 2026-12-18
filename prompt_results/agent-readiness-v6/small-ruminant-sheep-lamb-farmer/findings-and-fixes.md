# Findings and fixes — small-ruminant sheep / lamb farmer

Ranked as **Critical** (core-loop blocker, state corruption, harness crash, or money
mint), **High** (advertised capability dead, materially misleading, economically
exploitable, or major compliance gap), **Medium** (partial mechanic, hidden state, or
material agent friction) or **Low** (localized schema/document/helper drift).

No runtime probe was performed. Every finding is **source-verified** unless noted.

## Summary

| ID | Severity | Title | Primary symbol |
|---|---|---|---|
| SRL-01 | Critical | Sheep never age and never grow; lamb wean/processing chain unreachable | `livestock-health.ts#COHORT_DAILY_GAIN_KG`; `registry-livestock-sales.ts#buyLivestock`; `livestock-tick.ts#finalizeHerdTick` |
| SRL-02 | High | `process_livestock` prices `wool` from live weight and bypasses the annual shear gate | `animal-care.ts` `process_livestock`; `animal-enterprises.ts#livestockProductLotAmounts` |
| SRL-03 | High | Flat per-head sheep processor payout with no weight or maturity gate | `markets.ts` `send_to_processing` |
| SRL-04 | High | `housing_check` is an unbounded free health mint | `registry-livestock-parasites.ts#handleParasiteActions` |
| SRL-05 | Medium | Two shear authorities with different costs for one clip | `crop-animal-expansion.ts` `shear_wool`; `care.ts#CARE_TASK_SPECS` |
| SRL-06 | Medium | `husbandry_task shear` pays and stamps when the annual clip is already taken | `animal-care.ts` husbandry handler |
| SRL-07 | Medium | Weigh session defaults unweighed sheep to the 80 kg cull weight | `herd-work.ts#runWeighSession` |
| SRL-08 | Medium | Species-chore intervals are advertised but not enforced | `species-husbandry.ts#performSpeciesChore` |
| SRL-09 | Medium | `mortality_pickup` charges 1,200c and changes nothing | `species-husbandry.ts#SPECIES_CHORES` |
| SRL-10 | Medium | Guardian walk needs the dog herd's own predation seam; nothing names it | `species-husbandry.ts#performSpeciesChore`; `predation.ts#assignGuardian` |
| SRL-11 | Medium | `manage_livestock` hides dispatched actions from its enum/description | `registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` |
| SRL-12 | Medium | Direct `drench` skips product/species rules and hardcodes 48-tick withdrawal | `registry-livestock-parasites.ts#handleParasiteActions` |
| SRL-13 | Medium | No shear-due or sheep heat-window alert | `species-husbandry.ts#SPECIES_CHORES`; `observe-alerts.ts` |
| SRL-14 | Medium | `perform_species_chore` silently ignores caller `skill` on success | `registry/species-husbandry.ts#speciesHusbandryToolEntries` |
| SRL-15 | Low | Published wool yield disagrees with the live clip | `animal-enterprises.ts#WOOL_KG_PER_HEAD` vs `livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING` |
| SRL-16 | Low | `manage_livestock action=shear` scope handling has no handler | `registry-livestock.ts#manageLivestock` |
| SRL-17 | Low | Paid barn hygiene can raise pest count | `predation.ts#checkBarnHygiene` |
| SRL-18 | Low | Routine procedures omit goat/doe while species chores admit them | `routine-husbandry.ts#ROUTINE_PROCEDURES` |
| SRL-19 | Low | Night missed-chore notices never fire for a never-performed chore | `species-husbandry.ts#advanceSpeciesChoresNight` |

---

## SRL-01 (Critical) — Sheep never age and never grow; lamb wean/processing chain unreachable

**What.** A sheep herd bought through `buy_livestock` carries no `daysSinceBirth` and no
`avgWeightKg`, and the two species tables that drive aggregate gain omit sheep, so the
flock is pinned at the 25 kg wean weight forever.

**Evidence (source-verified).**
- `src/farmbench/engine/livestock-health.ts:279-284` `COHORT_DAILY_GAIN_KG` has no sheep;
  `:287-292` `COHORT_MARKET_WEIGHT_KG` has no sheep; `:325-338`
  `cohortGrowthPotentialKg` returns 0 when either is missing.
- `src/farmbench/engine/livestock-tick.ts:553-563` `finalizeHerdTick` multiplies gain by
  `cohortGrowthPotentialKg`, so sheep gain is 0.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:1949-1983` seeds an age only
  from catalog `purchase_age_days`/`adult`/layer/broiler curve/feedlot weight; sheep has
  none. `:2201-2250` writes the new herd without `daysSinceBirth` or `avgWeightKg`.
- `src/farmbench/engine/livestock-tick.ts:1037-1040` increments `daysSinceBirth` only when
  it already exists.
- Consequence chain: `weanEligibility` needs age ≥ 90 days
  (`src/farmbench/engine/livestock-growth.ts:287-346`), so `process_livestock product=lamb`
  (`tools/registry/animal-care.ts:1218-1257`) and `manage_livestock action=wean`
  (`registry-livestock-followups.ts:1532-1551`) return `WEAN_NOT_READY` permanently; the
  150-day grow-out, aged-cull class, and 2,190-day lifespan are unreachable.

**Why Critical.** The persona's core enterprise is raising lambs; the growth and weaning
authorities that gate it can never advance, so the core loop cannot complete.

**Exact fix.** In `buyLivestock`, seed `daysSinceBirth` for sheep from
`SPECIES_GROWTH_CURVES.sheep.weanWeightKg`'s age (or a new catalog
`purchase_age_days`) and seed `avgWeightKg = weightAtAgeKg('sheep', age)`. In
`livestock-health.ts`, add a sheep row to `COHORT_DAILY_GAIN_KG` (the curve's 0.3 kg/day
peak) and `COHORT_MARKET_WEIGHT_KG` (55 kg), or make `cohortGrowthPotentialKg` fall back
to `dailyGainCeilingKg`. Keep `nextDaysSinceBirth` incrementing every Night.

**Regression.** Positive: buy 8 sheep, feed a complete sheep ration for 150 days,
`avgWeightKg` rises toward the 55 kg market weight, `weanEligibility` passes, and
`process_livestock product=lamb` mints a lamb lot. Negative: a flock with no age stamp
must not be silently treated as mature by breeding, cull-age or wean rules; an ageless
herd is refused with `WEAN_NOT_READY` rather than priced at mature weight.

---

## SRL-02 (High) — `process_livestock` prices `wool` from live weight and bypasses the annual shear gate

**What.** `process_livestock` accepts any catalog livestock product the species lists.
For sheep that includes `wool` (and `manure`). The lot quantity/value is computed by
`livestockProductLotAmounts` from **live weight** for lb-priced products, so one 80 kg
sheep yields 176 lb of wool at 113c = 19,888c instead of the 8 lb fleece, and no
`woolLastShearYearIndex`/`applyWoolClip` gate runs.

**Evidence (source-verified).** `src/farmbench/tools/registry/animal-care.ts:1188-1209`
(product must be in `animal.products`), `:1332-1340` (`livestockProductLotAmounts` with
`defaultWeightKg: DEFAULT_CULL_WEIGHT_KG[herd.speciesId]` = 80 for sheep);
`src/farmbench/catalog/data/animals/animals.json` sheep `products` includes `wool`;
`src/farmbench/engine/animal-enterprises.ts:160-195` (quantity = head × weightKg / lb);
`src/farmbench/engine/livestock-husbandry.ts:2007-2032` (the annual gate lives only in
`applyWoolClip`).

**Impact.** A second wool authority 22× the real fleece per head that ignores the shared
annual gate; `manure` can likewise be "processed" from sheep.

**Exact fix.** Restrict `process_livestock` to carcass/meat products
(`CULL_PRODUCT_BY_SPECIES[species]` plus `weanedSaleProductId(species)`) or route
`wool` through `applyWoolClip` with `shearingYield` and the annual gate (and refuse
`manure` with an enabling tool). Add the allowlist to the tool's rejection payload.

**Regression.** Positive: `process_livestock product=lamb` mints a lamb lot at catalog
weight; `product=wool` mints at most one 8 lb/head lot per year with the shear stamp.
Negative: a second `wool` call in the same year returns `ALREADY_SHEARED`, and
`product=manure` is rejected without removing head.

---

## SRL-03 (High) — Flat per-head sheep processor payout with no weight or maturity gate

**What.** `send_to_processing` pays sheep `round(20_000 × gradeMultiplier(sheepGrade))`
per head, ignoring carcass weight, and no sheep readiness gate exists. A newborn lamb
carries nearly the same value as a mature ewe. The weight-unknown refusal covers only
swine/feedlot/broiler, so a sheep load with no recorded weight is priced on the grade
alone rather than being refused with an enabling tool.

**Evidence (source-verified).** `src/farmbench/tools/registry/markets.ts:1712-1714`
(sheep payout), `:1633-1649` (weight-unknown refusal only for swine/feedlot/broiler);
`src/farmbench/engine/livestock-processing.ts:402-436` (`sheepCarcassGrade`,
`weight <= 0` demerit); `src/farmbench/engine/livestock-sale-gate.ts:699-738` (only
broiler maturity). Historical lead: `prompt_results/entity-readiness/animals/sheep/findings-and-fixes.md#SHEEP-02`
(re-checked in current source).

**Exact fix.** In the sheep branch, price `weightLb × dressingShare × lambCatalogPrice ×
gradeMultiplier(sheepGrade)` (reuse `sheepCarcassGradeForHerd`), and add a sheep refusal
using `cullClassForHerd` plus `SPECIES_GROWTH_CURVES.sheep.marketWeightKg` with
`enablingTool: manage_herd_work action=weigh`.

**Regression.** Positive: a 55 kg finished lamb pays more than a 4 kg newborn, and the
newborn is refused `NOT_READY`. Negative: a lame ewe still settles below a prime lamb and
a caller `avgWeightKg`/`grade` is echoed, never priced.

---

## SRL-04 (High) — `housing_check` is an unbounded free health mint

**What.** `manage_livestock action=housing_check` adds +0.5 health with no cash cost, no
cooldown beyond writing a date stamp, no care-ledger entry, and no count toward the
8-chore phase cap. It can be called repeatedly in one phase to drive any herd to 100
health.

**Evidence (source-verified).** `src/farmbench/tools/livestock/registry-livestock-parasites.ts:313-334`
(`healthPct: Math.min(100, (herd.healthPct ?? 100) + 0.5)`, only stamps
`housingCheckYearIndex/Day`); `:26-34` dispatched with no cap;
`src/farmbench/tools/livestock/registry-livestock.ts:219-246`
(`housing_check` is not a direct chore, so no cap or overtime).

**Exact fix.** Charge a published fee, record a care task with `careTaskClaimedThisTick`,
and refuse a repeat inside the published housing-check interval (180 days for sheep per
`programmePenalties`), or make the action read-only.

**Regression.** Positive: one paid housing check per interval raises the lice/mange stamp and health once. Negative: a second call in the same phase/day returns
`PRECONDITION_FAILED` with no health change.

---

## SRL-05 (Medium) — Two shear authorities with different costs for one clip

**What.** `shear_wool` creates the annual wool lot with no labour charge and no crew
binding; `husbandry_task task=shear` charges 2,000c and 1.5 crew hours for the same lot.

**Evidence (source-verified).** `src/farmbench/tools/registry/crop-animal-expansion.ts:445-470`
→ `src/farmbench/engine/animal-enterprises.ts:268-297` (no ledger); vs
`src/farmbench/tools/registry/animal-care.ts:649-662` and
`src/farmbench/engine/care.ts:103-109` (2,000c, 1.5 h). Historical lead: SHEEP-09.

**Exact fix.** Make `shear_wool` call the same care task/crew binding as `husbandry_task`
(or delete `shear_wool` and keep one tool), so one clip has one price.

**Regression.** Positive: both paths charge the published shear cost once. Negative: a
second path in the same year cannot shear again or refresh relief.

---

## SRL-06 (Medium) — `husbandry_task shear` pays and stamps when the annual clip is already taken

**What.** The husbandry handler records the shear care task (and pays) before
`applyWoolClip`. If the clip was already taken this year, `applyWoolClip` returns
`ALREADY_SHEARED`, but the handler discards the code and returns `OK` with no wool while
refreshing `care.lastShearYearIndex/Day` (and thus the 120-day heat relief).

**Evidence (source-verified).** `src/farmbench/tools/registry/animal-care.ts:603`
(care recorded), `:654-662` (clip code ignored), `:824-871` (result built without a
shear failure field); `src/farmbench/engine/livestock-husbandry.ts:2026-2032, 1800-1810`.

**Exact fix.** Pre-check `herd.woolLastShearYearIndex === clock.yearIndex` (or the
`WOOL-<year>-<id>` lot) before posting cost/care and return `ALREADY_SHEARED` with
`enablingTool: sell_product`; only stamp care on a successful clip.

**Regression.** Positive: the first shear of the year pays and mints one lot. Negative:
a second shear in the same year returns `ALREADY_SHEARED`, posts no cost, and does not
extend heat relief.

---

## SRL-07 (Medium) — Weigh session falls back to the 80 kg cull weight

**What.** When `avgWeightKg` is absent (the purchase day, before the first Night tick persists a weight), `runWeighSession` starts from `DEFAULT_CULL_WEIGHT_KG[species]` (80 kg for sheep) rather than the age-structured `weightAtAgeKg` curve (25 kg wean weight for a bought flock). Weighing in that window stamps a mature weight the animal never earned. After the first tick the herd carries the 25 kg curve weight, so the window is narrow but real.

**Evidence (source-verified).** `src/farmbench/engine/herd-work.ts:379-384`;
`src/farmbench/engine/livestock-breeding.ts:113-121`;
`src/farmbench/engine/livestock-growth.ts:113-124, 106-121`;
`src/farmbench/engine/livestock-tick.ts:1776-1790` (the tick persists `avgWeightKg`).

**Exact fix.** Use `herd.avgWeightKg ?? weightAtAgeKg(species, herd.daysSinceBirth ?? 0)`,
falling back to the cull default only when the species has no curve.

**Regression.** Positive: weighing a 25 kg flock records a reading near 25 kg ±3%.
Negative: an unknown species still gets a bounded fallback and never zero.

---

## SRL-08 (Medium) — Species-chore intervals are advertised but not enforced

**What.** `performSpeciesChore` enforces only the one-claim-per-chore-per-phase rule.
The published `intervalDays` (hoof 60, parasite 45, guardian walk 7, yard repair 30,
mortality 7) is consulted only by alerts and the Night expiry loop, so the paid chores
can be repeated every phase for their health deltas (+2 hoof, +3 parasite).

**Evidence (source-verified).** `src/farmbench/engine/species-husbandry.ts:296-311`
(phase guard), `:742-771` (alerts use intervals), `:988-1012` (Night uses intervals).

**Exact fix.** In `performSpeciesChore`, refuse when `now - lastChoreOrdinal <
profile.intervalDays` with `PRECONDITION_FAILED` and `dueDay`/`enablingTool`, or price
early repeats as a reduced/no-health service.

**Regression.** Positive: one hoof check per 60 days heals +2. Negative: a second check at day 10 is refused with the due date and posts no cash or health.

---

## SRL-09 (Medium) — `mortality_pickup` charges 1,200c and changes nothing

**What.** The chore advertises "Collect and dispose of mortalities", charges labour/cash
and stamps a date, but removes no carcass, records no `dispose` care task and clears no
deadstock or attractant gate.

**Evidence (source-verified).** `src/farmbench/engine/species-husbandry.ts:233-239`
(profile), `:531` (`mortality_pickup` branch returns `undefined`), `:536-569` (only
stamps and ledger). Dead-stock gates read death movements and `dispose` care tasks
(`src/farmbench/engine/predation.ts:188-197, 824-865`).

**Exact fix.** Route the chore through the existing disposal settlement (retire dead
individuals, record `dispose`, clear deadstock) or remove the chore from
`SPECIES_CHORES` and point to `husbandry_task dispose` / `manage_predation dispose`.

**Regression.** Positive: a herd with a death row can clear it with the chore and the deadstock sale gate reopens. Negative: with no death row the chore is refused instead of charging.

---

## SRL-10 (Medium) — Guardian walk needs the dog herd's own predation seam; nothing names it

**What.** `walk_guardian_dogs` writes the deterrence stamp only when the dog herd has
`predation` registered. `guardianWalkReduction` reads only `predation`, and
`assign_guardian` fails `GUARDIAN_WALK_STALE` if the stamp is absent. The yard-siting
alert tells the agent to repair/water the yard and assign the guardian, but never to run
`manage_predation action=register` on the dog herd.

**Evidence (source-verified).** `src/farmbench/engine/species-husbandry.ts:474-490`
(conditional predation write), `:602-643` (reads `herd.predation`),
`:713-741` (alert text); `src/farmbench/engine/predation.ts:301-350` (assignment gates).

**Exact fix.** Either register the dog's predation seam automatically when it is bought
or first walked, or publish `manage_predation action=register` in the yard/walk alert and
in the `GUARDIAN_WALK_STALE` rejection's `enablingTool`.

**Regression.** Positive: buy dog, walk, register protected herd, assign guardian succeeds. Negative: an unwalked dog is refused with a code that names the walk tool, not a generic precondition.

---

## SRL-11 (Medium) — `manage_livestock` hides dispatched actions from its enum/description

**What.** `MANAGE_LIVESTOCK_ACTIONS` (31 strings) and the tool description omit actions
that the handler chain dispatches: `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`,
`fec_test`, `drench`, `housing_check`, `programme_status`. No observation or guide
publishes `ROUTINE_PROCEDURES` either.

**Evidence (source-verified).** `src/farmbench/tools/livestock/registry-livestock.ts:3595-3630`;
`src/farmbench/tools/livestock/livestock.ts:92-101`;
`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1586-1608`;
`grep -rn ROUTINE_PROCEDURES src/farmbench/tools` returns only the handler.

**Exact fix.** Generate the action enum from the union of the handler tables (or list
every dispatched action in the description), and publish procedures through a read tool.

**Regression.** Positive: an agent reading only the tool description can discover `hoof_trim` and `drench`. Negative: an unknown action still returns `VALIDATION_ERROR` with the allowed list.

---

## SRL-12 (Medium) — Direct `drench` skips product/species rules and hardcodes 48-tick withdrawal

**What.** `handleParasiteActions` accepts any non-empty product string, does not check
`TREATMENT_PRODUCT_RULES` species compatibility, and always records a 48-tick
withdrawal, even for products whose label default is different (e.g. `antibiotic-la`
72).

**Evidence (source-verified).** `src/farmbench/tools/livestock/registry-livestock-parasites.ts:106-188`;
`src/farmbench/engine/livestock-husbandry.ts:1038-1069`;
`src/farmbench/engine/herd-work.ts:496-547` (the mustered path does both checks).

**Exact fix.** Resolve the product through `TREATMENT_PRODUCT_RULES` in the direct path,
refuse unknown products and `PRODUCT_SPECIES_MISMATCH`, and use
`rule.defaultWithdrawalTicks`.

**Regression.** Positive: drenching sheep with `wormer` records 48 ticks. Negative: `antibiotic-la` on a layer is refused rather than booked at 48.

---

## SRL-13 (Medium) — No shear-due or sheep heat-window alert

**What.** Sheep carry the highest fly-strike band and gain heat/fly relief from shearing,
but there is no alert or next action for the annual clip or a hot forecast; the only sheep
readout is `wool.daysSinceShear` inside herd detail.

**Evidence (source-verified).** `src/farmbench/engine/species-husbandry.ts:176-240`
(no shear chore), `:742-771` (alerts iterate that table);
`src/farmbench/engine/observe-alerts.ts:4263-4274` (wool read only);
`src/farmbench/engine/livestock-husbandry.ts:1780-1810, 885-891` (relief and fly penalty).
Historical lead: SHEEP-05.

**Exact fix.** Add a shear-due alert (annual, from `daysSinceShear`) with
`enablingTool: shear_wool`, and a sheep heat-window branch pointing to shelter/shear.

**Regression.** Positive: an unshorn flock past 365 days raises a shear alert naming the tool. Negative: a freshly shorn flock raises nothing.

---

## SRL-14 (Medium) — `perform_species_chore` silently ignores caller `skill` on success

**What.** The handler builds `ignoredArgs` for a supplied `skill`, but returns them only
in the `OPERATOR_NOT_QUALIFIED` branch; a successful chore drops the echo.

**Evidence (source-verified).** `src/farmbench/tools/registry/species-husbandry.ts:54, 55-67, 71-74`;
policy in `lat.md/tool-domains.md#Ignored argument policy`.

**Exact fix.** Spread `ignoredArgs` into the success payload too (or reject `skill` at the boundary).

**Regression.** Positive: success data includes `ignoredArgs: ['skill']`. Negative: omitting skill adds no field (byte-identical payload).

---

## SRL-15 (Low) — Published wool yield disagrees with the live clip

**What.** `WOOL_KG_PER_HEAD` is 3.5 kg while the live clip is `WOOL_LB_PER_SHEEP_SHEARING` = 8 lb = 3.63 kg.

**Evidence (source-verified).** `src/farmbench/engine/animal-enterprises.ts:33-35`;
`src/farmbench/engine/livestock-husbandry.ts:1775`. Historical lead: SHEEP-10.

**Exact fix.** Derive one constant from the other (`WOOL_LB_PER_SHEEP_SHEARING = round(3.5 / 0.45359237, …)`) and publish a single authority.

**Regression.** Positive: the published kg/head matches the lot lb/head. Negative: a non-sheep clip path is unchanged.

---

## SRL-16 (Low) — `manage_livestock action=shear` scope handling has no handler

**What.** The handler parses cohort/animal scope for `action === 'shear'`, but no action table dispatches `shear`, so the call ends in `VALIDATION_ERROR`. The docs describe feed/water/shear as scope-aware actions.

**Evidence (source-verified).** `src/farmbench/tools/livestock/registry-livestock.ts:384-397`
vs `LIVESTOCK_ACTION_HANDLERS` (`:3641-3649`) and the husbandry table
(`registry-livestock-husbandry.ts:1586-1608`).

**Exact fix.** Remove the dead scope branch or wire `shear` to `applyWoolClip` with the annual gate.

**Regression.** Positive: `action=shear` either works with scope or is absent from all docs. Negative: other actions keep their scope behavior.

---

## SRL-17 (Low) — Paid barn hygiene can raise pest count

**What.** `checkBarnHygiene` sets `pestCount` from a seeded 0..5 draw rather than reducing the prior count, so a paid round can worsen pests (e.g. 0 → 5).

**Evidence (source-verified).** `src/farmbench/engine/predation.ts:806-813`.

**Exact fix.** Use `Math.min(current.pestCount, floor(draw * 6))` or subtract a bounded amount.

**Regression.** Positive: hygiene never raises pest count. Negative: an already-zero count stays zero.

---

## SRL-18 (Low) — Routine procedures omit goat/doe while species chores admit them

**What.** `detailKindFor` treats `doe`/`goat` as small ruminants, but `ROUTINE_PROCEDURES.*.allowedSpecies` lists only `sheep` (and cattle/swine), so a goat herd gets `SPECIES_NOT_ALLOWED` for hoof trimming and dental work.

**Evidence (source-verified).** `src/farmbench/engine/species-husbandry.ts:264-271`;
`src/farmbench/engine/routine-husbandry.ts:46-109`.

**Exact fix.** Add `goat`/`doe` where the small-ruminant procedure is real (hoof_trim, dental, tag_id, castrate), or document the sheep-only restriction in the rejection.

**Regression.** Positive: a goat herd can hoof-trim. Negative: dehorn stays refused for sheep/goats.

---

## SRL-19 (Low) — Night missed-chore notices never fire for a never-performed chore

**What.** `advanceSpeciesChoresNight` skips any chore with no prior stamp (`last === undefined → continue`), while `speciesChoreAlerts` treats a never-performed chore as due immediately. The two readouts disagree.

**Evidence (source-verified).** `src/farmbench/engine/species-husbandry.ts:988-993`
vs `:744-748`.

**Exact fix.** Treat `last === undefined` as due and emit the missed notice on the first eligible Night (or make the alert use the same "no stamp" rule).

**Regression.** Positive: a registered herd with no chores gets one missed notice. Negative: a herd with no species detail gets none.
