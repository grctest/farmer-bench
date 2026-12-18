# Findings and fixes — manure storage weather

Re-audit after remediation, against the current checkout. Verdict **READY-WITH-GAPS**: physical
storage, proportional fill, once-per-facility overflow fines, mass-conserving draws, priced haul and
gated compost settlement all work; the winter rule is only half reachable, its variance exemption has
no producer, compost curing ignores weather, and the alert surface still hides its own reasons.

**Method:** static audit only. I read the non-test `lat.md` graph, `README.md`, the previous report
and the current source, and verified every "post-remediation" claim by reading the code. Labels:
**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (**none was run**); **historical** = CHANGELOG/lat.md past change.
No test, check chain or 365-day season simulation was run, so nothing below claims runtime evidence.

## Resolved since previous audit

Verified remediation claims (these were not numbered findings in the previous report):

- **source-verified** Missing status fields: `manage_manure action:status` now publishes
  `fillFraction`, `freeboardKg`, `daysToFull`, `mmpCadence`, `turnDue`, both generation estimators
  and the haul cap (`src/farmbench/tools/registry/manure-storage.ts:210-259`).
- **source-verified** Even fill split: accepted kilograms are distributed by headroom share
  (`src/farmbench/engine/manure-storage.ts:580-589`).
- **source-verified** Hardcoded weather seed: `applyFinishedCompost` now defaults to the run's
  published `weatherSeed` and resolves field-local regime-aware weather
  (`src/farmbench/engine/manure-storage.ts:990, 1075-1082`); `apply_manure` uses the session seed
  (`src/farmbench/tools/registry/manure.ts:462-465`).

## Disposition of the previous audit's findings

| ID | Finding | Disposition |
|---|---|---|
| F1 | Status read returns alert ids without messages | **Still present** |
| F2 | Compost cure ignores ambient weather | **Still present** |
| F3 | Winter spread gate is calendar-first | **Partially resolved** |
| F4 | Overflow excess is lost, not routed | **Still present** |
| F5 | Haul price is provisional and instant | **Partially resolved** |

Counts: 0 resolved, 2 partially resolved, 3 still present, 18 new.

## Open findings

### High

#### N1 [High] The snow-covered winter ban can never fire

- **Where:** `src/farmbench/engine/manure-application.ts:140-158, 250-259` (`MANURE_WINTER_RULES`, `manureWinterSpreadAssessment`); `src/farmbench/tools/registry/manure.ts:472-473`; `src/farmbench/engine/manure-storage.ts:1087`.
- **Why:** the calibrated snow-covered window requires `snowCoverCm >= 10`, but both live spread paths derive snow as `precipMm > 0 && tMinC <= 0 ? 5 : 0`, and `DailyWeather` has no snow depth at all (`src/farmbench/engine/weather.ts`). Only frozen ground can trigger the ban. The tool description still advertises snow inputs (`src/farmbench/tools/registry/manure.ts:846`) and the result reports `frozenGroundAndSnowCoverChecks: 'modeled'` (`:820`), and `apply_manure` accepts `snowCoverCm` only to echo it as ignored after the value is shadowed (`:314-315, 459, 472-473`).
- **Fix:** add a real snow-cover value to the weather read (or a persisted field seam) and pass it into both paths; drop the caller `snowCoverCm` argument or honour it explicitly; until then stop advertising snow as modeled.
- **Evidence:** source-verified.

### Medium

#### F1 [Medium] Status read returns alert ids without messages

- **Where:** `src/farmbench/tools/registry/manure-storage.ts:257`; producer `src/farmbench/engine/manure-storage.ts:1169-1269`.
- **Why:** `manureAlerts` returns `message`, `severity` and `enablingTool`, but the handler publishes `alerts.map((alert) => alert.id)`, so the agent sees `manure:full:F-1` without the reason or the tool that fixes it. The observation carries no manure alerts either (`src/farmbench/engine/observe.ts` never calls `manureAlerts`; `observe-alerts.ts:4512` maps only the overflow notice code).
- **Fix:** publish the alert objects (or join the message beside each id) and add them to the observation alert stream.
- **Evidence:** source-verified; also the prompt's remaining [Medium] caveat (committed-artifact).

#### F2 [Medium] Compost cure ignores ambient weather

- **Where:** `src/farmbench/engine/manure-storage.ts:626-677`.
- **Why:** the heat draw is a fixed `bernoulli(0.4, …)` plus noise; `advanceManureStorageNight` receives no weather, so a frozen windrow cures at summer odds.
- **Fix:** thread the day's regime-aware weather into the Night pass and scale heat odds/temperature by mean temperature; pause curing below freezing.
- **Evidence:** source-verified.

#### F3 [Medium, partially resolved] Winter spread gate still disagrees with itself

- **Where:** `src/farmbench/tools/registry/manure.ts:328-332, 462-515`; `src/farmbench/engine/manure-storage.ts:1072-1097`.
- **Why:** the live-weather read now exists, but the two tools use different authorities for the same day: `apply_manure` uses raw `dailyWeather` (no climate regime, no field microclimate) while `apply_finished_compost` uses `weatherForField`; `apply_manure` sizes the CFO gate from `mmpStatus.animalUnitCapacity` while compost uses `manureStorageAnimalUnits(state)` only; and a state variance lifts the provisional calendar ban in compost (`:1094`) but not in `apply_manure` (`manure.ts:499-515`).
- **Fix:** extract one `manureWinterVerdict(state, field, clock, seed)` used by both tools with one weather read, one AU figure and one variance rule.
- **Evidence:** source-verified.

#### N2 [Medium] The state-issued winter variance has no producer

- **Where:** reader `src/farmbench/engine/manure-application.ts:182-192` (`manureVarianceActive`); type `src/farmbench/engine/manure-storage.ts:80-86`; validator `src/farmbench/engine/state/invariants-extra.ts:2983-3004`.
- **Why:** `extendedSystems.manureVariances` is never written by any engine path or tool in `src/` (grep finds only readers and the validator). The documented emergency DNR exemption cannot be obtained, so the gate is a dead end even though the state shape exists.
- **Fix:** add a compliance/`file_report` action (or a program filing) that appends a bounded `ManureVarianceRecord` with an engine-derived id and the issuance year/day, with a count cap in the invariant; or remove the seam and document that winter spreading cannot be exempted.
- **Evidence:** source-verified (no writer in `src/`).

#### N3 [Medium] Pollution-rider cover is never consumed and never expires

- **Where:** `src/farmbench/engine/waste-system.ts:909-974` (`POLLUTION_RIDER_PREMIUM_RATE`, `pollutionLiabilityCents`, `activatePollutionRider`, `pollutionRiderFor`); Night use `:542-561`.
- **Why:** the rider is bought once for 10% of its cap and stays `active` forever; `pollutionLiabilityCents` returns `max(0, penalty − cap)` fresh for every spill, and nothing decrements the cap. A cap larger than a spill's penalty absorbs every future spill, so the priced cover is unbounded.
- **Fix:** persist `remainingCents` on the rider, decrement by the absorbed amount at each settlement, expire it after a published term, and require a new premium to renew.
- **Evidence:** source-verified.

#### N4 [Medium] Two Night waste inspections settle differently

- **Where:** `src/farmbench/engine/waste-system.ts:682-755` and `src/farmbench/engine/automation.ts:447-502`, both reached on the same Night.
- **Why:** `advanceWasteNightTick` computes `wasteInspectionOutcome` with the rider inputs but discards `outcome.liabilityCents`, charging per-duty duties instead; `advanceWasteInspectionNight` posts `outcome.liabilityCents` but passes no rider at all. Both emit `NOTICE-WASTE-INSPECTION-*`, so the second is suffixed. The rider argument in the first path has no effect.
- **Fix:** keep one inspection authority (one function, one notice id, one charge), and either pass the rider consistently or remove the unused rider arguments.
- **Evidence:** source-verified.

#### N5 [Medium] Compost and digestate applications are invisible to the manure-application authority

- **Where:** `src/farmbench/engine/manure-storage.ts:985-1153` (`applyFinishedCompost`); `src/farmbench/engine/diversified-enterprises.ts:1551-1660` (`applyDigestate`); record writer `src/farmbench/tools/registry/manure.ts:808`; MMP coverage `src/farmbench/tools/registry/compliance.ts:200-204`.
- **Why:** only `apply_manure` appends a `ManureApplicationRecord`, so compost and digestate nutrients reach field soil without appearing in `get_manure_applications` or in the MMP filing's covered record ids. The compliance ledger undercounts real manure applications.
- **Fix:** append a bounded application record (feedstock profile, kg, acres, efficacy) from every manure-derived nutrient path, or introduce a shared `recordManureApplication` helper all three call.
- **Evidence:** source-verified.

#### N6 [Medium] Digestate bypasses every manure gate

- **Where:** `src/farmbench/engine/diversified-enterprises.ts:1551-1660`; tool `src/farmbench/tools/registry/diversification.ts:384-419`.
- **Why:** digestate is manure-derived but `applyDigestate` runs no setback check, no winter/frozen assessment, no MMP animal-unit read and no violation record (contrast `applyFinishedCompost`, `src/farmbench/engine/manure-storage.ts:1013-1097`). It also applies `min(lot.quantity, max(1, round(acres)))` kg, tying nutrient mass to acreage rather than to the lot.
- **Fix:** route it through the same winter/setback helper and record, or disclose it as a non-manure soil amendment with its own rule set; apply a lot-driven quantity.
- **Evidence:** source-verified.

#### N7 [Medium] Storage condition decays with no repair path and no operational effect

- **Where:** `src/farmbench/engine/finance/structure-wear-night.ts:12, 21-23, 33-52`; pricing `src/farmbench/engine/scoring-nav-helpers.ts:46-58`.
- **Why:** `MANURE_FACILITY_MONTHLY_WEAR_PCT` lowers `conditionPct` every 30 days, but no tool or engine path restores it, and capacity, overflow risk and safety checks ignore it. The only consequence is a lower NAV residual, so the wear is an unanswerable loss.
- **Fix:** add `manage_manure action:repair` priced from the registration cost and restore condition; derate effective capacity or raise overflow risk below a condition floor so the agent has a reason to act.
- **Evidence:** source-verified.

#### N8 [Medium] Compost apply discards its settlement result

- **Where:** tool `src/farmbench/tools/registry/manure-storage.ts:344-365`; engine `src/farmbench/engine/manure-storage.ts:1144-1151`.
- **Why:** the engine returns `efficacyFactor`, `nutrients`, `finishedKg`, `lostKg` and `costCents`, but the handler returns `{ id }` only. An agent cannot tell whether the setback or winter cut applied, how much nutrient was credited, or what the amendment cost.
- **Fix:** forward the engine data (minus internal ids) in the tool result.

### Low

#### F4 [Low] Overflow excess is lost, not routed

- **Where:** `src/farmbench/engine/manure-storage.ts:579-580, 689-692`.
- **Why:** excess kilograms are removed from the herd pool after one flat fine, with no spill record, liability or routing.
- **Fix:** fill facilities with headroom first, then book a bounded containment/spill record for the remainder.
- **Evidence:** source-verified.

#### F5 [Low, partially resolved] Haul price is catalog-backed but freight is caller-chosen and instant

- **Where:** `src/farmbench/engine/manure-storage.ts:725, 747-787`; schema `src/farmbench/tools/registry/manure-storage.ts:43`; freight `src/farmbench/engine/elevator.ts:102-115`.
- **Why:** the tool now reads the catalog price, but the engine default is still provisional, `distanceKm` may be 0 (zero freight on a full-price sale), and there is no delivery lag or destination.
- **Fix:** derive distance from a registered destination or charge a minimum, add a one-day lag, and remove the provisional engine default.
- **Evidence:** source-verified.

#### N9 [Low] `dailyManureKg` species map disagrees with the live herd rate

- **Where:** `src/farmbench/engine/manure-storage.ts:307-315, 528-536`; catalog `src/farmbench/catalog/data/animals/animals.json:70`; grazing table `src/farmbench/engine/grazing.ts:150-158`.
- **Why:** `feedlot` maps to the beef-cow baseline (25 kg/head/day) instead of 20, and unknown species (including zero-manure `bees`) map to 25. The status estimate drifts from the pool the Night fills.
- **Fix:** read the catalog rate (or reuse `DAILY_MANURE_KG_PER_HEAD`) and return 0 for species with no manure.
- **Evidence:** source-verified.

#### N10 [Low] The Night application drawdown is unreachable

- **Where:** `src/farmbench/engine/manure-storage.ts:539-556`; writer `src/farmbench/tools/registry/manure.ts:653-680`.
- **Why:** every current record carries `storageDrawn: true`, so `appliedTodayKg` is always 0; the branch only serves legacy persisted records.
- **Fix:** delete it, or document it as a legacy path with a fixture.
- **Evidence:** source-verified.

#### N11 [Low] The pen-manure zone-spread path has no producer

- **Where:** `src/farmbench/engine/crop-zone-commit.ts:1294-1360, 176-203`; `src/farmbench/engine/grazing.ts:689-775`; `src/farmbench/engine/spatial-nutrients-spray-health.ts:1003`.
- **Why:** the zone-commit branch runs only for `effectData.kind === 'manure_soil'`, and nothing in `src/` ever creates that effect. `applyManureToZones` and `penManureZoneSpread` are therefore unreachable from the game despite being documented as live manure paths.
- **Fix:** wire a work-order producer for the pen-manure spread, or delete the path and its `DAILY_MANURE_KG_PER_HEAD` duplicate table.
- **Evidence:** source-verified.

#### N12 [Low] Compost labour is cash-only and deferred

- **Where:** `src/farmbench/engine/manure-storage.ts:653-676, 936-982`; tool `src/farmbench/tools/registry/manure-storage.ts:31-34, 76-117`.
- **Why:** turns book hours but post no cash; the cure transition pays all hours once, and no owner-wellbeing hours are charged by the cure. A windrow that never cures never pays its turn labour.
- **Fix:** post turn labour at the turn (or accrue a payable), and route cure hours through the wellbeing seam.

#### N13 [Low] Unbounded manure application records are projected in full into every observation

- **Where:** `src/farmbench/engine/observe.ts:3928-3950`; validator `src/farmbench/engine/state/manure-invariants.ts:27-125` (no count cap).
- **Why:** unlike other bounded collections, application records are never pruned and every record (with warnings) is copied into each observation, growing prompt cost over a 365-day run.
- **Fix:** cap retention (e.g. last 200) and page the observation slice.

#### N14 [Low] Duplicate tool order 19.1

- **Where:** `src/farmbench/tools/registry/manure-storage.ts:122` (`manage_manure`) and `src/farmbench/tools/registry/manure.ts:851` (`activate_pollution_rider`).
- **Why:** two tools claim the same fractional order; the registry's stable sort hides it, but the order table is no longer a unique key.
- **Fix:** renumber one entry.

#### N15 [Low] Freeboard constant's contract contradicts its Night use

- **Where:** `src/farmbench/engine/manure-storage.ts:1161` vs `:618-623`.
- **Why:** `MANURE_PROVISIONAL_FREEBOARD_PCT` is documented as alert-layer only, but the Night overflow-mark hysteresis reads it.
- **Fix:** use an explicit hysteresis constant, or update the comment.

#### N16 [Low] `daysToFull` conflates a real projection with its sentinel

- **Where:** `src/farmbench/engine/manure-storage.ts:704-722`.
- **Why:** both "no generation" and "full in 365 days" return 365.
- **Fix:** return `null` or a labelled basis when there is no generation.

#### N17 [Low] Compost pricing is asymmetric with raw-manure application

- **Where:** `src/farmbench/engine/soil-amendments.ts:28-37, 277-301`; `src/farmbench/tools/registry/manure.ts:819`.
- **Why:** farm-made compost is charged the retail amendment price (4,200 cents/acre), while `apply_manure` books no spreading cost at all.
- **Fix:** use one spreading-cost authority for both paths, or document the retail basis.

#### N18 [Low] A same-day second windrow is consumed without an amendment record

- **Where:** `src/farmbench/engine/manure-storage.ts:1006-1007, 1133-1143`; `src/farmbench/engine/soil-amendments.ts:251-263`.
- **Why:** `applySoilAmendment` treats an identical day-stamp as an idempotent no-op, but `applyFinishedCompost` still removes the second windrow and applies its nutrients.
- **Fix:** refuse the second application or record a distinct amendment entry.

## Verified working

- **source-verified** the Night storage pass is part of the canonical Night finance order (`src/farmbench/engine/finance-system.ts:140, 186`).
- **source-verified** fill is headroom-proportional and overflow fines are once per facility with a notice (`src/farmbench/engine/manure-storage.ts:580-617`).
- **source-verified** mass conservation is enforced by the invariant hub (`src/farmbench/engine/state/manure-invariants.ts:322-375`; `src/farmbench/engine/state/invariants.ts:200-201`).
- **source-verified** synchronous applications are not re-debited at Night (`storageDrawn`), and the herd-pool baseline is adjusted on removal.
- **source-verified** a sold haul mints a zero-book-value settled lot that `sell_bulk_lot` retires without a second credit (`src/farmbench/tools/registry/manure.ts:66-89`).
- **source-verified** compost application reads field-local, regime-aware weather and accepts only a state-issued variance (`src/farmbench/engine/manure-storage.ts:1072-1090`).
