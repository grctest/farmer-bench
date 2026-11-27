# Findings and fixes — sheep flock

All findings are **source-verified** (current `src/` read in this audit). No finding claims runtime success; no dispatcher probe was authorized. Severity taxonomy follows prompt §6: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## High

### SH-01 — `evaluateRation` ignores sheep's forbidden feed; cattle mineral-mix scores as a complete ration
- **Where:** `src/farmbench/engine/livestock-ration.ts:78-83` (`SPECIES_RATIONS.sheep.forbidden = ['mineral-mix']`) and `:179-231` (`evaluateRation` only inspects `required`/`substitutes` at `:218-230`). The feed handler at `src/farmbench/tools/livestock/registry-livestock.ts:400` uses that result; the separate `assessFeedHazard` (`:422-430`) flags the mineral but the ration still reports `rationComplete: true` (`:617`).
- **Impact:** The advertised defining sheep trap is split across two helpers. An agent reading `rationComplete`/`outputMultiplier` after feeding hay + cattle mineral-mix sees an adequate ration and only a flat hazard note, while the full copper outcome (withdrawal, vet, mortality) requires the *different* `minerals` action.
- **Fix:** In `evaluateRation` (`livestock-ration.ts:179`), compute `forbidden = ration.forbidden?.filter(f => fed.has(f)) ?? []`; when non-empty return `{complete:false, forbidden, outputMultiplier:<reduced>, code:'FORBIDDEN_COMPONENT'}` and include `missing`/`forbidden` in `RationCompleteness`. Have `feedLivestock` (`registry-livestock.ts:400`) surface the new field in `data` and name `manage_livestock action=minerals` as the enabling tool.
- **Positive regression:** `evaluateRation('sheep',['hay','sheep-mineral']).complete === true`, multiplier 1; `evaluateRation('sheep',['hay','mineral-mix']).complete === false` and forbidden includes `mineral-mix`.
- **Negative regression:** `evaluateRation('beef_cow_calf',['hay','mineral-mix']).complete === true` (cattle may eat cattle mineral); no output change for a sheep fed hay-only.

### SH-03 — 80-head species cap bypassed when a housing structure is supplied
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:1156-1191`. The `if (housingStruct !== undefined)` branch (`:1167`) calls `checkHousingCapacity` and returns, so the `else if (currentHead + head > cap)` branch (`:1185`) never runs. `HERD_CAPACITY_CAPS.sheep = 80` (`:1044`).
- **Impact:** A caller who supplies any `housingId` with a large `capacityHead` can buy an arbitrarily large flock limited only by housing capacity and cash, contradicting the stocking cap and inflating herd NAV.
- **Fix:** In `buyLivestock` (`:1156-1191`), compute both gates and reject if either fails: check `currentHead + head > cap` unconditionally, then (if a structure is supplied) `checkHousingCapacity`. Return `HOUSING_CAP_EXCEEDED` with `{cap, currentHead, requested}` when the species cap is the binding constraint.
- **Positive regression:** `buy_livestock species=sheep head=80` with no structure succeeds; `head=81` returns `HOUSING_CAP_EXCEEDED`.
- **Negative regression:** `buy_livestock head=81 housingId=<capacity 500>` is rejected with `HOUSING_CAP_EXCEEDED`; a legitimate `head=40 housingId=<capacity 100>` still succeeds.

### SH-04 — Wool grade is constant A; strike/health never downgrade a clip
- **Where:** `src/farmbench/engine/animal-enterprises.ts:230` (`grade:'A'` hardcoded in `shearWool`), `:211` (quantity), `src/farmbench/tools/registry/animal-care.ts:331-346` (second path mints ungraded `productUnits`), `src/farmbench/engine/market-sale-paths.ts:22-40`, `:208-212` (only grade table), `src/farmbench/engine/livestock-processing.ts:623-665` (`processorDeliveryAcceptance` gates but never assigns lamb/wool grade).
- **Impact:** "A higher-grade clip earns more cash" is unreachable: every clip is A (or null→multiplier 1), strike/health/fleece state cannot lower grade, and unshorn fleece creates no lot at all.
- **Fix:** Add `woolGradeForHerd(herd, clock)` in `animal-enterprises.ts` returning `A` when `healthPct>=85` and `shearReliefActive`/no flystrike flag, `B` when 70–85 or strike-exposed, `C` below 70; store on the lot at `:230` and on the collect path in `registry-livestock.ts:951-965` from `productUnitsByProductId` provenance. Extend `processorDeliveryAcceptance` (`livestock-processing.ts:623`) to return a grade derived from persisted weight/health and expose it to `sellLivestockProduct` (`registry-livestock-sales.ts:407-430`) instead of trusting the lot label.
- **Positive regression:** a healthy shorn flock at 95¢ health gets grade A and full 113¢/lb; a low-health or strike-exposed flock gets B/C and measurably less cash at `sell_product`.
- **Negative regression:** non-sheep products are unaffected; an unshorn flock still produces no wool lot and cannot sell one.

### SH-05 — Copper dose outcome is not computed at the tick from persisted mineral choice
- **Where:** `src/farmbench/engine/livestock-nutrition.ts:500-571` (`assessCopperPoisoning`) and `:678-781` (`applyCopperPoisoning`) are called only from `mineralsFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:624-637`). The tick's copper handling is just a feed-lot hazard factor at `src/farmbench/engine/livestock-tick.ts:917-928` (`copperMismatch`).
- **Impact:** The prompt's "copper math computed at the tick from persisted mineral choice" is not true; a flock already carrying a cattle-mineral feed lot does not accrue dose-dependent toxicity overnight unless a separate minerals action is invoked.
- **Fix:** In `advanceHerdForTick` (`livestock-tick.ts:536`), after resolving the persisted feed/mineral lot at `:896-920`, call `assessCopperPoisoning` once per distinct dose stamp and `applyCopperPoisoning` with a dedupe key (e.g. lot id + year/day) so a single dose is applied exactly once; remove the parallel `copperMismatch` factor or make it read the same assessment.
- **Positive regression:** feeding a sheep lot with `mineral-mix` and advancing one night produces one copper treatment, 112 withdrawal ticks and the 5000+750/head vet posting without any further tool call.
- **Negative regression:** feeding `sheep-mineral` produces no copper state; a second tick with the same persisted dose does not double-charge vet cost or double-apply mortality.

### SH-11 — Daily chores bypass scheduler/contractor capacity
- **Where:** `src/farmbench/tools/registry/animal-care.ts:219` (`husbandry_task`), `src/farmbench/tools/livestock/livestock.ts:17` (feed/water), `src/farmbench/tools/registry/species-husbandry.ts:38` (`perform_species_chore`). None creates a work order; `lat.md/scheduler.md:3`, `:11` documents the bypass.
- **Impact:** Stage 7's "scheduler/Night caller binds qualified worker or contractor capacity" gate fails: a lone owner can perform unbounded same-tick chores with no hours, qualification or contractor fallback, and skipped chores do not queue an activation path.
- **Fix:** Route `husbandry_task`, feed/water and `perform_species_chore` through the existing `createWorkOrder`/`maybeActivateCropWorkOrder` pattern (`src/farmbench/tools/registry-work-orders.ts`) with a herd/livestock operation kind, operator/contractor binding and `enablingTool:'activate_work_order'` when capacity is unavailable; charge hours from `CARE_TASK_SPECS` (`care.ts:48-117`).
- **Positive regression:** with an employed qualified worker, `husbandry_task shear` binds/executes and posts the 2000¢ cost once.
- **Negative regression:** with no crew, the chore is `QUEUED` with `activate_work_order` (or `NO_CREW` naming `hire_worker`) and does not apply the shear benefit until activated.

## Medium

### SH-02 — Advertised 8-head minimum not enforced
- **Where:** `src/farmbench/catalog/data/animals/animals.json:79` (`units: "8-80"`) vs `src/farmbench/tools/livestock/registry-livestock-sales.ts:1137` (only `head <= 0` rejected) and `:1156` (upper cap).
- **Fix:** Add `HERD_MIN_CAPACITY_CAPS.sheep = 8` (or parse the catalog `units` string in `buyLivestock`); reject `head < 8` for sheep with `VALIDATION_ERROR` carrying `minHead`.
- **Positive regression:** `head=8` succeeds; `head=80` succeeds.
- **Negative regression:** `head=1 species=sheep` is rejected and no herd/ledger entry is created.

### SH-06 — Observation copper warning keyed to herd mineral inventory, not the available cattle-mineral lot
- **Where:** `src/farmbench/engine/observe-alerts.ts:1291-1308` and `:1440-1472` call `assessCopperRisk` with `productId:'mineral-mix'`, `quantityKg: herd.minerals?.inventoryKg`. A newly bought farm with a `mineral-mix` lot in `state.inventory` but no herd mineral reserve produces band `none`.
- **Fix:** In `livestockHerdAlerts`/`herdStatus` (`observe-alerts.ts:1275`, `:1425`), scan `state.inventory` for `productId==='mineral-mix'` when a sheep herd is present and the sheep ration forbids it; emit a high-severity alert naming `manage_livestock action=minerals` and `sheep-mineral` before the agent doses.
- **Positive regression:** with a sheep herd and a cattle-mineral lot in inventory, observation contains a copper-risk alert even before any dose.
- **Negative regression:** a sheep-only `sheep-mineral` inventory produces no copper alert; a cattle-only herd with mineral-mix produces none.

### SH-08 — 1.5 litter rounded to 2 in herd-level lambing
- **Where:** `src/farmbench/engine/livestock-growth.ts:371` (`litterSize: 1.5`) vs `src/farmbench/engine/livestock-breeding.ts:276-283` (`Math.max(1, Math.round(1.5))` → 2 head per lambing).
- **Fix:** In `advanceHerdGestation` (`livestock-breeding.ts:276`), carry a fractional `litterAccumulator` on `herd.breeding` and add `floor(accumulator)` head, carrying the remainder, so the long-run average is 1.5; or scale to `Math.round(head * expectedLitter)` at cohort resolution.
- **Positive regression:** over many ewe-gestations the added lambs average 1.5 per ewe rather than 2.
- **Negative regression:** cow gestation (litterSize 1) still adds exactly 1; no fractional head appears in `assertStateInvariants` safe-integer sweeps.

### SH-09 — Genetics duplicate-id invariant is a no-op
- **Where:** `src/farmbench/engine/state/invariants-advanced-systems.ts:854-860` creates `const ids = new Set<string>()`, passes it to `assertGeneticsRecord` (`:869-889`), which checks `ids.has(record.id)` but never inserts; duplicate genetics ids pass validation.
- **Impact:** Repeat sheep purchases on the same day into the same herd mint ids of the form `${herdId}-P${year}-${day}-${index}` (`registry-livestock-sales.ts:1349`), so a second purchase that day can duplicate rows without detection.
- **Fix:** Inside `assertGeneticsRecord` (`:869`), add `ids.add(record.id)` after the validity checks (or track duplicates in `assertGenetics` directly). Also include a purchase sequence suffix in the id at `registry-livestock-sales.ts:1349`.
- **Positive regression:** two genetics records with the same id cause `assertStateInvariants` to throw.
- **Negative regression:** a normal multi-head purchase generates unique ids and passes invariants.

### SH-10 — Flystrike/shear relief discipline is gated behind an opt-in parasite programme
- **Where:** `src/farmbench/engine/livestock-husbandry.ts:250-284` — `programmePenalties` (including strike 0.15/0.4 at `:658-672`) only runs when `herd.parasiteProgramme !== undefined` (`:251-252`).
- **Impact:** An unmanaged flock in a hot humid spell gets no strike health/mortality penalty, so "worst practice = ignored parasites" is not automatically consequential; there is no advisory alert naming the enabling tool at the point of risk.
- **Fix:** Run `programmePenalties` for sheep whenever `flySeason` is true even with no programme (treat missing FEC/fly control as the worst case), gated by the same night `dHealth` application at `livestock-tick.ts:607`; emit an alert naming `manage_livestock action=fly_control`.
- **Positive regression:** an unshorn flock with no fly control in a ≥27 °C spell accrues the 0.4 strike penalty and a recoverable alert.
- **Negative regression:** a shorn flock with fresh fly control accrues only 0.15 (or zero); non-sheep species keep byte-identical penalties.

### SH-14 — Tick manure and the storage seam are two uncoordinated books
- **Where:** `src/farmbench/engine/livestock.ts:294` accumulates `herd.manureKg`; `src/farmbench/engine/manure-storage.ts` (`dailyManureKg`, mapped in `lat.md/environmental-systems.md:39`) generates volume independently from calibrated per-head baselines; `apply_manure` (`registry/manure.ts:215`) draws only from `herd.manureKg`.
- **Fix:** Have `advanceManureStorageNight` consume `herd.manureKg` deltas (or have `advanceHerdForTick` post into the storage seam) so one quantity is authoritative; keep `herd.manureKg` as the live store and make `dailyManureKg` a read of it.
- **Positive regression:** after N ticks, storage volume equals summed tick manure minus applications; `apply_manure` and `haulManure` cannot both sell the same kilograms.
- **Negative regression:** farms without the storage seam keep the existing `herd.manureKg` behaviour unchanged.

### SH-15 — Ram genetics are not consequential under the default `standard` detail
- **Where:** `src/farmbench/engine/livestock-genetics.ts:137`, `:158`, `:197` are live only through `manage_livestock_depth`/selectMatings (`src/farmbench/tools/livestock/registry-livestock-depth.ts:762-774`) and cohort/individual expression (`src/farmbench/engine/livestock-cohorts.ts:1167`). `advanceHerdDetail` (`livestock-detail-tick.ts:107`) is skipped when `livestockDetail==='herd'` (`livestock-tick.ts:1226`).
- **Fix:** In `advanceHerdForTick` (`livestock-tick.ts:1221-1226`), apply a bounded sire-EPD growth multiplier to herd-level `daysToMarket`/`valueCents` when `herd.breedingInputs.sireId` resolves to a genetics record, so the chosen ram changes production in `standard` runs.
- **Positive regression:** two flocks differing only in sire EPD show different market weight/NAV after one cycle.
- **Negative regression:** flocks with no sire record are bit-identical to current standard runs.

## Low

### SH-07 — Catalog/engine gestation drift (150 vs 147 days)
- **Where:** `src/farmbench/catalog/data/animals/animals.json:82` says `150 d gestation`; `src/farmbench/engine/livestock-breeding.ts:38` and `src/farmbench/engine/livestock-growth.ts:368` use 147.
- **Fix:** Update the catalog string to `147 d gestation` (or drive `BREEDING_WINDOWS.ewe.gestationDays` from a catalog field).
- **Positive regression:** observation/catalog readouts report 147 days and match `advanceHerdGestation` due date.
- **Negative regression:** ewe gestation due date remains 147 ticks after breeding; doe stays 150.

### SH-12 — FAMACHA scoring and scrapie ID tagging exist only as generic analogs
- **Where:** `src/farmbench/engine/species-husbandry.ts:121-127` (`parasite_check`), `src/farmbench/tools/livestock/registry-livestock-parasites.ts:35-160` (`fec_test`/`drench`), `src/farmbench/engine/routine-husbandry.ts:45-57` (`tag_id`). No `famacha` or `scrapie` symbol exists in source.
- **Fix:** Add action aliases `famacha_score` (delegating to `fec_test`/parasite check) and `scrapie_tag` (delegating to `tag_id`) with an `animalTag` persisted on the sheep herd/genetics record; document them in the tool description at `src/farmbench/tools/livestock/livestock.ts:17`.
- **Positive regression:** `manage_livestock action=famacha_score` writes the same parasite seam as `fec_test`; `scrapie_tag` persists a tag id visible in `get_herd_status`.
- **Negative regression:** non-sheep species reject both actions with `VALIDATION_ERROR`.

### SH-13 — Humidity/THI never reaches `heatIntakeFactor`
- **Where:** `src/farmbench/engine/livestock-ration.ts:727-731` takes only `tMaxC`; `src/farmbench/engine/livestock-husbandry.ts:410-426` passes `weather.tMaxC`. Humidity is used only in observation (`src/farmbench/engine/observe-views.ts:1613-1630`).
- **Fix:** Extend `heatIntakeFactor(tMaxC, relativeHumidityPct?)` to apply the published humidity threshold curve and pass `weather.relativeHumidityPct` from `herdDiscipline` (`livestock-husbandry.ts:411`), keeping the no-humidity default bit-identical.
- **Positive regression:** a hot humid day cuts intake more than the same temperature at low humidity.
- **Negative regression:** a dry hot day at the old curve is unchanged; seedless tests without humidity keep current values.
