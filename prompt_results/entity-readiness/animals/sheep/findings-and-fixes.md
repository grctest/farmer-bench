# Findings and fixes - sheep

Severity: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), **Medium** (partial mechanic, hidden state, material agent
friction), **Low** (localized schema/document/helper drift).

Totals: 2 High, 5 Medium, 14 Low. Every finding is source-verified; none was
runtime-probed.

---

## High

### SHP-01 - Nightly copper dose re-poisons from a persisted reserve with no vet posting
- **Where:** `src/farmbench/engine/livestock-nutrition.ts#applyNightlyCopperDose` (lines 913-965), called by `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (line 1914).
- **What:** the dose is derived from `herd.minerals.inventoryKg` but attributed to the *active feed lot's* product id. The reserve is not consumed, and the function posts no ledger entry (its comment assumes the minerals handler already billed). Each Night can add `head * severity * 0.2` deaths and a fresh 112-tick withdrawal until the reserve drains at 0.02 kg/head/day. A flock fed a cattle-mineral lot and later supplemented with `sheep-mineral` is still poisoned against `mineral-mix`.
- **Exact fix:** persist the supplemented product id on `HerdMineralState`; in `applyNightlyCopperDose` read that product (fall back to the lot only when absent), consume the assessed kilograms, and post the vet fee through a once-keyed `postOnceKeyedLedgerEntry` per `copperDoseStampKey`.
- **Positive regression:** sheep fed `mineral-mix` once + `sheep-mineral` reserve -> next Night: no new deaths, no withdrawal extension, no vet posting.
- **Negative regression:** reserve actually sourced from `mineral-mix` -> exactly one vet posting per lot/day, withdrawal stamped once, deaths bounded by the 20 % assessment.

### SHP-02 - Per-head copper withdrawal does not block product sales (wool)
- **Where:** `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` (reads `herd.treatments` only), used by `#matchingWithdrawalActive` and `lotWithdrawalProbe`; `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` (individuals branch stamps `withdrawalUntilYearIndex/Day`, no group record).
- **What:** in individual detail (the default for sheep) a copper dose stamps per-animal withdrawal but writes no herd treatment, so the wool-lot residue probe sees no active withdrawal and the lot can sell during the 28-day window. Live-head outlets are blocked by `saleGateForHerd`, so the two doors disagree.
- **Exact fix:** in `herdWithdrawalActive`, also scan `herd.individuals` for `withdrawalUntilYearIndex/Day` later than the current tick (or write one aggregate treatment record with the same clock in `applyCopperPoisoning`).
- **Positive regression:** shear wool from a copper-dosed flock -> `sell_product` refuses with `WITHDRAWAL_ACTIVE` until day 28.
- **Negative regression:** wool from a clean flock sells at the graded price.

---

## Medium

### SHP-03 - Per-animal withdrawal tick conversion is one day late
- **Where:** `src/farmbench/engine/livestock-cohorts.ts#checkAnimalSaleAllowed` and the `headRemaining` arithmetic in `#saleGateForHerd`.
- **What:** `yearIndex*1460 + withdrawalUntilDay*4` treats day N as starting at tick `N*4`; `clockAtTick` makes day N start at `(N-1)*4`. Withdrawal over-blocks four ticks.
- **Exact fix:** `yearIndex*1460 + (withdrawalUntilDay - 1)*4` in both places.
- **Positive regression:** a withdrawal stamped to end on day 29 clears on day 29 morning.
- **Negative regression:** a withdrawal stamped for a future day still blocks.

### SHP-04 - Copper vet fee posts without a cash check
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` (copper ledger block), `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup`.
- **What:** both post `veterinary` debit / `cash` credit for `vetCostCents` without checking cash, so cash can go negative with no payable. `engine/livestock/call-vet.ts#callVetLivestock` refuses with `INSUFFICIENT_FUNDS`, so the vet paths disagree.
- **Exact fix:** settle through `src/farmbench/engine/ledger.ts#payOrAccrue` (cash + `accounts_payable` remainder).
- **Positive regression:** cashless farm still gets the vet with a payable and no negative cash.
- **Negative regression:** funded farm posts one cash debit and no payable.

### SHP-07 - Mature ewe cannot re-breed at the 40-day voluntary wait
- **Where:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` (age gate from `herd.daysSinceBirth`), `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (resets `daysSinceBirth` to 0), `src/farmbench/engine/dairy-operations.ts#REBREEDING_WAIT_DAYS.ewe` (40).
- **What:** after lambing the herd's age clock resets, so the 240-day ewe window overrides the 40-day wait. The earliest re-breed is 240 days post-lambing and a second lamb crop cannot fit in 365 days.
- **Exact fix:** track a separate mature-age or parity field, or apply `minAgeDays` only when the herd has no prior birth record.
- **Positive regression:** a ewe 45 days post-lambing at BCS 3 breeds.
- **Negative regression:** a nulliparous ewe under 240 days is refused with `BREEDING_NOT_READY`.

### SHP-08 - No pre-purchase sheep siting/heat/ration disclosure
- **Where:** `src/farmbench/tools/livestock/livestock.ts#livestockGuide` (hard-coded `dairy_cow`), `buy_livestock` description.
- **What:** before committing 200,000 c the agent cannot read sheep housing/pasture capacity, heat onset, shear relief or the `mineral-mix` prohibition. Prior-run caveat SH-04 described the same gap.
- **Exact fix:** parameterise `livestockGuide` by `species`; for sheep publish `SUSTAINABLE_AU_PER_HA`, `HEAT_BANDS.intakeOnsetC`, `shearReliefActive`, `SPECIES_RATIONS.sheep` and `mineral-mix` as forbidden.
- **Positive regression:** `get_livestock_guide species:sheep` returns the sheep card.
- **Negative regression:** the dairy guide is unchanged.

### SHP-12 - Inbreeding ceiling is advisory only
- **Where:** `src/farmbench/engine/livestock-genetics.ts#selectMatings`/`#inbreedingCoefficient` reachable only from `src/farmbench/tools/livestock/registry-livestock-depth.ts#matingRecommendations`; `breedLivestock` has no inbreeding gate.
- **What:** the live `breed` action accepts a closely related sire even though `DEFAULT_MAX_INBREEDING_PCT` (6.25) is published and the advisory tool rejects it.
- **Exact fix:** in `breedLivestock`, when the sire resolves in the genetics ledger, compute `pedigreeInbreedingPct(records, sireId, damId)` and refuse at or above the ceiling unless an explicit override is echoed in `ignoredArgs`.
- **Positive regression:** half-sib sire refused, coefficient in the data.
- **Negative regression:** unrelated catalog sire breeds normally.

---

## Low

### SHP-05 - No proactive sheep heat/shear alert
- **Where:** `src/farmbench/engine/observe-alerts.ts` (no sheep heat-window alert; `copperRiskAlerts` is the nearest sibling).
- **What:** a hot spell is only visible as a generic forecast band; nothing names shearing or relief in time. `HEAT_BANDS` and `shearReliefActive` already hold the facts.
- **Exact fix:** add a `sheep:heat-window:<herd>` alert when the 7-day forecast peak exceeds `HEAT_BANDS.intakeOnsetC` and `shearReliefActive` is false, naming `shear_wool`.
- **Positive regression:** alert two days before a 34 C spell on an unshorn flock.
- **Negative regression:** no alert for a shorn flock.

### SHP-06 - Vet visit does not clear per-head copper stamps
- **Where:** `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (`clearHerdDisease`).
- **What:** the aggregate disease clears, but individuals keep `diseaseId: 'copper_toxicity'` and withdrawal. The result does not disclose that the copper event persists.
- **Exact fix:** disclose the remaining per-head withdrawal in the vet result and, if clinically valid, mark the copper records treated; never shorten the withdrawal clock.
- **Positive regression:** the result names remaining withdrawal days.
- **Negative regression:** a non-copper disease is fully cleared as today.

### SHP-10 - Purchased sheep carry no age
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`ageDays` undefined for sheep), `animals.json` sheep row (no `purchase_age_days`).
- **What:** the 240-day breed floor is bypassed by the `?? minAgeDays` fallback; it is an assumption of adult purchase, not a check.
- **Exact fix:** add `purchase_age_days` (adult) to the sheep catalog row so the herd carries a real age.
- **Positive regression:** a purchased flock reports its age in `get_herd_status`.
- **Negative regression:** other species unchanged.

### SHP-11 - Duplicated housing-cap tables are not drift-checked
- **Where:** `src/farmbench/engine/livestock-constants.ts#divergentHerdCapacitySpecies` (no live caller) vs `#HERD_CAPACITY_CAPS`.
- **What:** the two 80-head maps are kept in sync only by convention.
- **Exact fix:** call the detector from the catalog check or a startup assertion and fail closed on mismatch.
- **Positive regression:** an injected mismatch fails the build/check.
- **Negative regression:** equal maps pass silently.

### SHP-13 - No seasonal lambing window
- **Where:** `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS.ewe`, `#advanceHerdGestation`.
- **What:** breeding is accepted year-round, so "too late" has no seasonal consequence beyond the rebreed clock.
- **Exact fix (product decision):** add a ewe breeding season and an out-of-season refusal with an enabling path.
- **Positive regression:** an out-of-season breed is refused with the season dates.
- **Negative regression:** an in-season breed is unchanged.

### SHP-14 - Advisory reproduction curve uses the wrong maturity gate
- **Where:** `src/farmbench/engine/livestock-growth.ts#advanceReproduction` (`ageDays >= curve.gestationDays`).
- **What:** a 150-day ewe is "mature" at 147 days in the advisory curve, contradicting the 240-day live window.
- **Exact fix:** read `BREEDING_WINDOWS` for the age floor.
- **Positive regression:** the advisory gate reports 240 for ewes.
- **Negative regression:** sow/cow advisory gates keep their published values.

### SHP-15 - Two ewe voluntary-wait values
- **Where:** `dairy-operations.ts#REBREEDING_WAIT_DAYS.ewe` (40) vs `livestock-growth.ts#REPRODUCTION_CURVES.ewe.voluntaryWaitDays` (45).
- **What:** the plan and the live gate disagree.
- **Exact fix:** one authority (import one from the other).
- **Positive regression:** the rebreed refusal reports the same number the guide does.
- **Negative regression:** no state change.

### SHP-16 - `manage_livestock action=shear` is dead
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts` (scope branch line 385; no handler in `LIVESTOCK_ACTION_HANDLERS`, followups, husbandry or depth).
- **What:** the call reaches a generic `VALIDATION_ERROR {action:'shear'}` with no enabling tool, while `shear_wool` and `husbandry_task shear` work.
- **Exact fix:** route to `applyWoolClip`, or delete the branch and name the working tools in the rejection.
- **Positive regression:** the error data includes `enablingTool: 'shear_wool'`.
- **Negative regression:** other species still refuse.

### SHP-17 - `collect product:wool` can only yield zero
- **Where:** `registry-livestock.ts#DAILY_COLLECT_PRODUCTS.sheep=['wool']` and `collectLivestock`; nothing accrues wool units (`enterpriseDailyOutput` is a projection and `applyWoolClip` only consumes).
- **What:** an agent following the advertised collect route gets zero units.
- **Exact fix:** remove `wool` from the collect list with a redirect to `shear_wool`, or accrue units and keep the one-clip gate.
- **Positive regression:** asking to collect wool returns a redirect to `shear_wool`.
- **Negative regression:** egg/milk collect unchanged.

### SHP-18 - `famacha_score` is a FEC test, not FAMACHA
- **Where:** `registry-livestock.ts#SHEEP_ACTION_ALIASES` (`famacha_score -> fec_test`); `registry-livestock-parasites.ts#handleParasiteActions`.
- **What:** the sheep compliance alias is a paid EPG lab test; there is no anaemia/eye-score or PCV model, and drench advice keys on `fecEpg >= 200`.
- **Exact fix:** rename the alias or add a persisted FAMACHA score that feeds drench priority beside the EPG.
- **Positive regression:** the result reports both EPG and a FAMACHA band.
- **Negative regression:** non-sheep herds still get `VALIDATION_ERROR`.

### SHP-19 - Dead wool-yield constant disagrees with the live clip
- **Where:** `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD` (3.5, no caller) vs `livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING` (8 lb, ~3.63 kg).
- **What:** the published intent and the code disagree on unit and value.
- **Exact fix:** delete the dead constant or derive the lb value from it (`WOOL_KG_PER_HEAD / KG_PER_LB`).
- **Positive regression:** the lot quantity equals the published clip.
- **Negative regression:** no other product changes.

### SHP-20 - A never-shorn healthy flock cannot grade A
- **Where:** `livestock-husbandry.ts#fleeceConditionGrade` (`days === null -> 'B'`).
- **What:** a first clip at 100 % health is B, though the intent describes A for a normal clip.
- **Exact fix:** treat a never-shorn healthy flock as A, or disclose the first-clip B in the shear result.
- **Positive regression:** a healthy first clip grades A.
- **Negative regression:** a sick flock still grades B/C.

### SHP-21 - Processor helper defaults a missing carcass grade to A
- **Where:** `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (`grade: input.carcassGrade ?? 'A'`).
- **What:** a caller that omits the grade gets A, contradicting the "no A default" intent. The live sheep caller always supplies `sheepCarcassGradeForHerd`, so the effective path is safe.
- **Exact fix:** make `carcassGrade` required (or default to the worst grade/refuse).
- **Positive regression:** omitting the grade is refused.
- **Negative regression:** the state-derived grade path is unchanged.

### SHP-22 - The 2,190-day lifespan never ends an animal
- **Where:** `livestock-cohorts.ts#cullClassForHerd` (aged at 2190) and the herd tick (no senescence mortality).
- **What:** the lifespan is advice only; a flock can outlive it indefinitely.
- **Exact fix (product decision):** add seeded senescence mortality after `lifespanDays` or make the cull advice an actionable alert.
- **Positive regression:** an aged flock is flagged and eventually culled/dies.
- **Negative regression:** a young flock is unchanged.

### SHP-23 - No sheep-specific 365-day reference
- **Where:** `docs/reference/scripted-year-baseline.json` (generic scripted driver; no sheep lens).
- **What:** repeatability and economics for this entity are unproven; this audit makes no runtime claim.
- **Exact fix:** add a fixed-seed sheep careful-vs-neglect lens (wool + lamb + copper) to the reference harness and publish the NAV delta.
- **Positive regression:** a published sheep delta.
- **Negative regression:** the no-op seed is unchanged.
