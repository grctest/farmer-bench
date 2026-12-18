# Findings and fixes — manure and nutrient-plan farmer

Severity scale (prompt §6): **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction; **Low** = localized schema/document/helper drift.

All findings below are **source-verified** from current files; no runtime probe was executed, so none claims dispatcher success.

## Ranked findings

### MF-08 — High — No public tool issues the emergency DNR variance; the winter exemption is unreachable
- **Evidence class:** source-verified.
- **Claim:** `apply_manure` and `applyFinishedCompost` accept only a state-issued `manureVariances` row of kind `emergency_dnr_variance` with `issuedYearIndex === yearIndex` (`engine/manure-application.ts#manureVarianceActive`, 182–192). A full `src/farmbench` search found **no writer** of `extendedSystems.manureVariances` — only readers (`manure-application.ts#186`, `manure-storage.ts#54/1072`) and an invariant (`state/invariants-extra.ts#2983`). The tool description advertises `emergency_dnr_variance` as an optional argument and `municipal` winter rules call it "the sole exemption", but a caller boolean is only echoed in `ignoredArgs` (`tools/registry/manure.ts#478–482`).
- **Severity rationale:** advertised compliance lever is dead through the entire public tool surface (High).
- **Exact fix:** add an engine writer `issueManureVariance` in `src/farmbench/engine/manure-application.ts` (or `engine/compliance.ts`) that appends `{id, kind:'emergency_dnr_variance', issuedYearIndex, evidence, feeCents}` to `extendedSystems.manureVariances` with a unique id and a bounded cap, and register one `compliance`-domain tool `request_emergency_dnr_variance` (phase M/A/E) in `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` with a closed schema (`year_index`, `evidence`) that charges a published fee. Alternatively, remove `emergency_dnr_variance` from the `apply_manure` description and `src/farmbench/tools/input-schema-fallbacks.json#tools.apply_manure` so it is no longer advertised.
- **Positive regression:** agent calls `request_emergency_dnr_variance(year_index:0, evidence:'...')`, then `apply_manure` on a snow-covered frozen day with liquid CFO ≥500 AU; result has no `manure_window` violation, no 0.5 winter efficacy cut, and the variance id is echoed.
- **Negative regression:** `apply_manure` with `emergencyDnrVariance:true` and no state record still applies the 0.5 cut and records `manure_window`; a second variance request for the same year returns `ALREADY_CONTAINED` with no second fee.

### MF-09 — High — MMP annual-update / late-penalty cadence cannot fall inside the 365-day horizon
- **Evidence class:** source-verified (impossibility derived from source arithmetic, not a runtime observation).
- **Claim:** `fileManureManagementPlan` stamps `anniversaryDayOfCropYear = state.clock.day` in the filing year (`tools/registry/compliance.ts#230–231`). `engine/manure-management.ts#mmpCadenceWindow` (123–134) iterates `yearIndex` from `filedAt.yearIndex + 1` to `clock.yearIndex`. In a 365-day run (`yearIndex = 0`) this range is empty, so `annualFeeDueYearIndices`, `get_nmp_status` `mmp:annual_update` rows, `mmpCadenceView` and `sweepMmpDeadlines` never see a due year. `engine/state/manure-invariants.ts#assertManureManagementPlanState` forbids `initialFiledAt.yearIndex < 0`, so an agent cannot install a prior-year plan either. Consequently `mmp_annual_update`, `MMP_ANNUAL_UPDATE_GRACE_DAYS`, `MMP_LATE_PENALTY_PCT/CAP` and the annual fee are unreachable in the scored season.
- **Severity rationale:** advertised annual compliance capability is dead (High), though the initial-filing/construction-review path remains live.
- **Exact fix:** either (a) create a persona scenario with a pre-filed prior-year plan (`initialFiledAt.yearIndex = -1`) and relax the `>= 0` guard in `assertManureManagementPlanState` (lines 148–158) and `mmpCadenceWindow` to admit negative prior years, so the first annual due day lands in year 0; or (b) stop advertising the annual path inside a one-season horizon: add `annualUpdateBeyondHorizon: true` to `manureManagementStatus`, have `get_mmp_status` return `annualUpdateStatus: 'not_due_within_horizon'` while `clock.yearIndex === filedAt.yearIndex`, and reduce the `file_report` description accordingly.
- **Positive regression:** with a year −1 plan filed on day 10, a year-0 run reports `annualUpdateStatus:'due'` at day 10, `'overdue'` at day 41, and Night posts exactly one `MMP_ANNUAL_UPDATE_LATE` penalty.
- **Negative regression:** with the default opening and an initial filing in year 0, no `mmp:annual_update` requirement row, no annual fee charge and no late penalty appears on any day 1–365.

### MF-15 — High — Opening "large herd" is paper design capacity; manure volume is decoupled from the MMP AU basis
- **Evidence class:** source-verified (arithmetic from catalog/scenario constants), economic viability not runtime-probed.
- **Claim:** MMP applicability uses `max(animalUnitCapacity, herdAnimalUnits)` where `animalUnitCapacity` includes the scenario-installed `facility_swine_finisher_small` (1,000 head × 0.4 = 400 AU; `catalog/data/animals/animals.json#171`) plus registered storage AU. The only live herd at opening is 60 layers with `manureKg: 0` (`engine/scenario.ts#LIVESTOCK`), producing `60 × 0.025 = 1.5 kg/day` (`engine/livestock-tick.ts#1650`, `catalog/data/animals/animals.json#16`). Thus the compliance trigger (400 AU design) carries no manure output, and storage fill, overflow, surplus haul and compost feedstock are inert at opening. Exercising them requires buying livestock (an expansion the persona disclaims).
- **Severity rationale:** the persona's entire economic edge is materially unsupported by the opening state (High).
- **Exact fix:** add a persona opening scenario (or scenario flag) with a live herd whose `head × auPerHeadForSpecies` exceeds 500 and whose `daily_manure_kg_per_head` fills a modest lagoon within 365 days; or add a stocking/occupancy tool that binds live head to a registered `ManureFacilityInstanceState` so design AU and manure generation share one source. If neither is adopted, mark persona economic support "not verifiable" in the prompt docs rather than implying the standard opening supports it.
- **Positive regression:** in the persona scenario `get_mmp_status.effectiveAnimalUnits > 500` comes from live herds and `manage_manure status.dailyGenerationKg` is large enough that a 2,500 kg lagoon reaches freeboard within the season, producing one overflow fine and a haulable surplus.
- **Negative regression:** the current opening remains 1.5 kg/day; no overflow fine and no surplus haul are possible without a `buy_livestock` call.

### MF-01 — Medium — `get_mmp_status` reads the cadence window with zero grace while Night/observation allow 30 days
- **Evidence class:** source-verified; carried forward from the prior audit (historical ID) and re-confirmed current.
- **Claim:** `engine/manure-management.ts#manureManagementStatus` line 252 calls `mmpCadenceWindow(mmpState, state.clock, 0, mmpRequired)`, and `#manureManagementAnnualFeeDueYears` line 349 uses the default grace 0. `engine/compliance.ts#sweepMmpDeadlines` line 640, `#complianceRequirements` line 997 and `engine/manure-storage.ts#mmpCadenceView` line 1295 use `MMP_ANNUAL_UPDATE_GRACE_DAYS = 30`. Status therefore says `annualUpdateStatus:'due'` at the anniversary, 30 days before Night enforcement calls it late. (Latent in a 365-day run because of MF-09.)
- **Severity rationale:** disagreement between status and enforcement is material agent friction (Medium).
- **Exact fix:** in `src/farmbench/engine/manure-management.ts`, import/expose the single grace constant (move `MMP_ANNUAL_UPDATE_GRACE_DAYS` into this module or a dependency-free leaf shared with `compliance.ts`) and pass it at line 252; align `manureManagementAnnualFeeDueYears` (line 349) to the same constant. Keep the early-payment branch in `fileManureManagementPlan` if grace-0 due years are desired for voluntary payment, but label it distinctly from the late threshold.
- **Positive regression:** a prior-year plan with anniversary day 10 reports `current` on day 20 and `due`/`overdue` only after day 40, matching `get_nmp_status` requirement status and the Night penalty.
- **Negative regression:** no `MMP_ANNUAL_UPDATE_LATE` notice posts between day 10 and day 40; exactly one posts after day 40.

### MF-10 — Medium — `apply_manure` winter and rain gates use regional weather, not the field-local single basis
- **Evidence class:** source-verified.
- **Claim:** `tools/registry/manure.ts#applyManure` computes snow/frozen and heavy-rain runoff from `dailyWeather(context?.seed ?? 'farmbench', state.clock.day)` (lines 462–465, 525–526). `applyFinishedCompost` (`engine/manure-storage.ts#1075–1082`) uses `weatherForField({seed, climate, yearIndex, day, fieldId, profile: fieldWeatherProfileForField(field)})` precisely because "the regional series alone ignores a frost pocket". `lat.md/environmental-systems.md#Weather, physics and reachability` states `weatherForField` is "the single basis for both forecasts and settlement". The two manure paths therefore apply the same winter authority to different weather truths.
- **Severity rationale:** state-derived gate fed the wrong weather source; partial mechanic / material friction (Medium).
- **Exact fix:** in `src/farmbench/tools/registry/manure.ts#applyManure`, replace both `dailyWeather(...)` calls with `weatherForField({ seed: context?.seed ?? 'farmbench', ...(state.climate === undefined ? {} : { climate: state.climate }), yearIndex: state.clock.yearIndex, day: state.clock.day, fieldId, profile: fieldWeatherProfileForField(field) })`, mirroring `manure-storage.ts#1075`. Keep caller `snowCoverCm`/`groundFrozen` echoed in `ignoredArgs`.
- **Positive regression:** a field with a seeded frost pocket below 0 °C on a day whose regional `tMinC > 0` triggers `frozen_ground`/`manure_window` and the 0.5 efficacy cut in `apply_manure`.
- **Negative regression:** a field without a frost pocket produces the same verdict as today's regional series; caller-supplied `snowCoverCm` still cannot lift the cut.

### MF-11 — Medium — Manure haul `distanceKm` is caller-controlled; zero-freight export lever
- **Evidence class:** source-verified.
- **Claim:** `tools/registry/manure-storage.ts#manureStorageToolEntries` haul/sell branch reads `distanceKm` from args and passes it to `haulManure` (lines 265–281); `engine/manure-storage.ts#haulManure` feeds it directly to `freightCostCents(distanceKm, loads)` (783) at 185c/km/load (`elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM`). Setting `distanceKm: 0` zeroes freight, and a full 22,680 kg load sold at the catalog 2c/kg yields ~45,175c net. By contrast `logistics.ts#haulDistanceKm(dest, state)` derives haul distance from state. The 24-hauls/year cap bounds but does not remove the lever.
- **Severity rationale:** economically exploitable caller-controlled cost input (Medium).
- **Exact fix:** in `src/farmbench/tools/registry/manure-storage.ts`, stop forwarding caller `distanceKm` to `haulManure`; derive a published lane distance from state/catalog (reuse `logistics.ts#haulDistanceKm` or a new `MANURE_EXPORT_DISTANCE_KM` constant), and echo any caller `distanceKm` in `ignoredArgs`. Optionally enforce a positive minimum distance in `engine/manure-storage.ts#haulManure`.
- **Positive regression:** `manage_manure action=sell distanceKm=0` still charges the published freight; `netProceedsCents === revenueCents − publishedFreight`.
- **Negative regression:** repeating with `distanceKm=999`, `priceCentsPerKg` or other price aliases cannot change revenue beyond the catalog-derived 2c/kg.

### MF-12 — Medium — Finished compost stacks a second 18 kg/ha N credit on top of efficacy-scaled manure N
- **Evidence class:** source-verified.
- **Claim:** `applyFinishedCompost` (`engine/manure-storage.ts#1006`) calls `applySoilAmendment(state, fieldId, 'compost', clock)` and separately applies `calculateManureNutrients(...).soilApplication × efficacyFactor` to `field.soil` (1098–1130). `AMENDMENT_PROFILES.compost.nitrogenCreditKgHa = 18` (`engine/soil-amendments.ts#35`) is amortized by `amendmentNitrogenCreditPerTick` (`engine/crop-nutrients.ts#42–57`) and added to soil by the agronomy pass (`agronomy.ts#1419`). The design note says the storage seam reuses authorities "without a second nutrient ledger" (`lat.md/environmental-systems.md#Manure storage and valorization`), so on-farm compost receives two N inputs.
- **Severity rationale:** partial mechanic with materially misleading fertility / double N credit (Medium).
- **Exact fix:** add an option to `applySoilAmendment` (e.g. `options.skipNitrogenCredit`) honored by `amendmentNitrogenCreditPerTick`/`amendmentNitrogenCredit` for records flagged windrow-sourced, and pass it from `applyFinishedCompost`; or register a distinct `compost_onfarm` profile with `nitrogenCreditKgHa: 0` while keeping purchased bagged compost at 18. Preserve the 4,200c/acre charge and uptake/water factors.
- **Positive regression:** applying a finished windrow raises field soil N by exactly `calculateManureNutrients(...).soilApplication.nitrogenKgHa × efficacyFactor`; `get_amendment_status.nitrogenCreditKgHa` reports 0 for the windrow-sourced record.
- **Negative regression:** a standalone `apply_soil_amendment amendmentId=compost` still publishes the 18 kg/ha slow credit.

### MF-03 — Low — Dead generic `file_report` fallback still trusts caller `daysLate` (prior rating Medium)
- **Evidence class:** source-verified; historical ID carried forward.
- **Claim:** `tools/registry/compliance.ts#complianceToolEntries.file_report` lines 629–645 price a penalty with `filingPenaltyCents(numberArg(input,'daysLate',0), requirement.dailyPenaltyCents, requirement.penaltyCapCents)`. However, the earlier branch at line 554 uses the identical predicate `.find(candidate => candidate.id === reportType)` and returns unconditionally for every matched requirement, so `penaltyRequirement` at line 629 is always `undefined` and `penalty` is always 0. `daysLate`/`dailyPenaltyCents`/`capCents` are also filtered out of the provider schema by `mutationToolArgKeys` (they are absent from the description). The caller-controlled branch is therefore **unreachable**, not exploitable today.
- **Severity rationale:** latent/dead-code drift (Low); the prior Medium rating is not supported by current reachability.
- **Exact fix:** delete the unreachable fallback (lines 629–691) and its three ignored-arg keys from `input-schema-fallbacks.json#tools.file_report`; or, if a generic penalty report is intended, give it a distinct `report_type` and compute `daysLate` from `state.clock` against the requirement's due day rather than from args.
- **Positive regression:** `file_report report_type=unknown daysLate=999` returns `penaltyCents:0` and posts no ledger entry.
- **Negative regression:** a late `acreage_report` filing posts exactly the clock-derived penalty once, unaffected by any caller `daysLate` argument.

### MF-13 — Low — Same notice id used for CONSTRUCTION_REVIEW_REQUIRED and CONSTRUCTION_REVIEW_OVERDUE
- **Evidence class:** source-verified.
- **Claim:** `engine/compliance.ts#sweepMmpDeadlines` emits `NOTICE-CONSTRUCTION-REVIEW-${clock.yearIndex}` with code `CONSTRUCTION_REVIEW_REQUIRED` (line 767) and the identical id with code `CONSTRUCTION_REVIEW_OVERDUE` (line 750). Both can persist in `notices`; prompt notice truncation keeps the newest 25 (`src/farmbench/providers/prompt.ts#selectPromptAlerts`), so one may hide the other. `noticeEnablingTool` maps both to `file_report`, so recovery is unaffected.
- **Severity rationale:** localized observability collision (Low).
- **Exact fix:** in `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`, use `NOTICE-CONSTRUCTION-REVIEW-REQUIRED-${clock.yearIndex}` for the required notice and `NOTICE-CONSTRUCTION-REVIEW-OVERDUE-${clock.yearIndex}` (or `uniqueNoticeId(...)`) for the overdue notice.
- **Positive regression:** after the overdue threshold, notices contain two distinct ids with codes REQUIRED and OVERDUE; both survive truncation.
- **Negative regression:** before the threshold only REQUIRED exists; after a passed review neither is re-emitted.

### MF-14 — Low — Default immediate-incorporation volatilization 0.05 contradicts the documented <5% / 0.02 band
- **Evidence class:** source-verified.
- **Claim:** `engine/manure-application.ts#NITROGEN_VOLATILIZATION_FRACTION.immediate_incorporation = 0.05` (282–288) is used by `calculateManureNutrients` when `hoursToIncorporation` is omitted (493–499), while `MANURE_INCORPORATION_LOSS.underFiveHours.fraction = 0.02` (297–309) is returned by `manureVolatilizationLossFraction` when hours are supplied under five. `lat.md/environmental-systems.md#Manure application` describes "<5% under five hours". 5% is not <5%, so default and documented band disagree.
- **Severity rationale:** localized constant/document drift (Low).
- **Exact fix:** align the default to `MANURE_INCORPORATION_LOSS.underFiveHours.fraction` (0.02) in `src/farmbench/engine/manure-application.ts`, or update the doc/comment to declare 0.05 a conservative default distinct from the under-five-hour band.
- **Positive regression:** `calculateManureNutrients(applicationMethod:'immediate_incorporation', no hours)` volatilizes 2% of year-one N; band validation passes.
- **Negative regression:** with `hoursToIncorporation = 6`, the 10% within-24h band still applies; `validateManureProfile` remains green.

## Resolved since prior audit (source-verified)

| ID | Prior status | Current evidence | Current status |
|---|---|---|---|
| MF-04 | Overflow fines re-charged each Night | `engine/manure-storage.ts#advanceManureStorageNight` (590–623) uses `manureOverflowMarks` to charge once per episode and deletes the mark when `levelKg ≤ capacityKg × (1 − MANURE_PROVISIONAL_FREEBOARD_PCT)`; `state/invariants-extra.ts#assertManureStorageState` (1419–1426) requires marks name live facilities | **Resolved** (source-verified) |
| MF-06 | MMP AU threshold unreachable via storage | `engine/manure-management.ts#manureStorageAnimalUnits` (45–56) feeds `animalUnitCapacity` (238–240); `mmpApplicable` uses `effectiveAnimalUnits = max(capacity, herd)` (249–250). A ~2,500 kg lagoon adds 100 AU to the opening 400 AU | **Resolved** (source-verified) |
| MF-07 | `applyFinishedCompost` did not route through the soil path | `engine/manure-storage.ts#applyFinishedCompost` line 1006 calls `applySoilAmendment(state, fieldId, 'compost', clock)` before applying efficacy-scaled nutrients | **Resolved** (source-verified) |

## Non-findings deliberately not raised
- **No duplicate registrations:** a source scan of all `tools/**/*.ts` found zero duplicate `name:` declarations; `TOOL_BY_NAME` throws on duplicates at module load.
- **No caller-forged setback/winter/nutrient values in `apply_manure`:** water class, incorporation stamp, distances, buffer, AU and variance are state-derived; caller variants are validated and echoed in `ignoredArgs`.
- **No partial mutation on rejection:** `apply_manure` returns the original `state` when the pool draw fails after violation flagging.
- **No double cash credit on settled manure lot:** `sell_bulk_lot` mints zero revenue for `saleSettled` lots and returns `ALREADY_SETTLED` on repeat.
- **Night mutation gating works:** dispatcher rejects non-read mutations with `PHASE_NOT_ALLOWED` outside interactive phases.
- **Unit conversions are canonical:** `MANURE_NUTRIENT_UNITS` + kg→ton/gal conversions + lb/ac→kg/ha + P₂O₅/K₂O→elemental; record-unit validation and invariants enforce mass balance.
