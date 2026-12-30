# Findings and fixes

Re-derived on 2026-12-29 from the current tree and fixed-seed dispatcher probes for
`prompts/environmental-prompts/59-manure-storage-weather-farmer.md`.

Evidence classes: `source-verified` for all findings; every finding marked
`runtime-probed` cites a stored probe under `probes/`.

Post-remediation status confirmed: the even fill split, the missing status fields and
the hardcoded weather seed are resolved in the current tree. The one remaining caveat
named in the prompt notes (status alert ids without messages) is still live (F-03).

## F-01 [High] Snow-covered winter-spread branch is unreachable

- **Evidence:** `runtime-probed` + `source-verified`.
- **Where:** `src/farmbench/engine/manure-storage.ts` (`applyFinishedCompost`, line
  ~1080) and `src/farmbench/tools/registry/manure.ts` (`applyManure`, line ~463) both
  build `snowCoverCm = precipMm > 0 && tMinC <= 0 ? 5 : 0`; the rule requires
  `MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm = 10`
  (`src/farmbench/engine/manure-application.ts:145`).
- **Effect:** `manureWinterSpreadAssessment` never appends `snow_covered_ground`. A
  365-day seed-1 scan for a 520 AU liquid CFO shows **0 snow-prohibited days** (52
  frozen-prohibited days). A liquid CFO can spread on snow-covered ground through
  Dec 21–Jan 31 with no calibrated ban, and the `snowCovered` band published in
  `applicationRules.winterSpread` is decorative.
- **Fix:** derive the snow proxy from the calibrated minimum in one shared helper
  (e.g. `snowCoverCm = precipitMm > 0 && tMinC <= 0 ? MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm : 0`,
  or compute snow depth from precipitation/temperature). Use the helper in both
  `applyManure` and `applyFinishedCompost`. Add a band test asserting a cold precip day
  yields `snow_covered_ground`.

## F-02 [Medium] Compost windrow feedstock species falls back to beef after pool drain

- **Evidence:** `runtime-probed` (direct engine check: pool zeroed → `feedstockSpeciesId: beef_cow_calf`).
- **Where:** `src/farmbench/engine/manure-storage.ts#buildCompostPile` calls
  `dominantManureSpecies(state)` (`manure-storage.ts:511`), which picks the herd with
  the largest `manureKg`; with every pool at 0 it returns `'beef_cow_calf'`.
- **Effect:** on a layer or swine farm whose herd pool has been drawn down (while the
  facility still holds mass), a windrow silently gets the beef solid-feedlot nutrient
  profile (15 lb N/ton vs 60) **and** `nutrientBasis: short_ton` makes the calibrated
  liquid-CFO winter rule inapplicable (observed in `applyFinishedCompost`), falling back
  to the provisional calendar ban.
- **Fix:** persist the producing species on the facility at fill time (or record it on
  the herd-pool delta) and pass that into `buildCompostPile`; when no herd has mass,
  prefer the last dominant species rather than the beef fallback.

## F-03 [Medium] `manage_manure action=status` returns alert ids without messages

- **Evidence:** `runtime-probed` (`probes/probe-orientation-status.seed1.out`).
- **Where:** `src/farmbench/tools/registry/manure-storage.ts` — `case 'status'` has
  `alerts: alerts.map((alert) => alert.id)`.
- **Effect:** `manage_manure status` returns `["manure:full:MF-ORIENT",
  "manure:unsafe_freeboard:MF-ORIENT"]` while the engine `manureAlerts` carries the
  message, severity and `enablingTool`; `get_observation` publishes the full objects.
  A text-only agent reading only status cannot act on the ids.
- **Fix:** return the full alert objects (or add `alertDetails`) in the status payload:
  `alerts: alerts.map((a) => ({ id: a.id, message: a.message, severity: a.severity, enablingTool: a.enablingTool }))`.

## F-04 [Medium] `manage_manure action=apply` returns only `{id}`

- **Evidence:** `runtime-probed` (`probes/probe-compost-gates.seed1.out`: `dataKeys: ["id"]`).
- **Where:** `src/farmbench/tools/registry/manure-storage.ts` — `case 'apply'` returns
  `data: { id: result.data.id }`, discarding the engine result
  (`costCents`, `efficacyFactor`, `nutrients`, `finishedKg`, `lostKg`).
- **Effect:** the agent cannot see the 168,000 c application cost, the winter/setback
  efficacy cut, or the applied nutrients. `apply_manure` returns all of these, so the
  two manure paths differ in observability.
- **Fix:** return the full result data:
  `data: { id, costCents, efficacyFactor, nutrients, finishedKg, lostKg }`.

## F-05 [Medium] Opening field is permanently in house-setback breach

- **Evidence:** `runtime-probed` (`probes/probe-accrual-single-debit.seed1.out` shows
  `setback_breach:house`; `probes/probe-compost-gates.seed1.out` shows the same
  `manure_runoff` with and without a winter variance).
- **Where:** `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`
  returns `distanceToHouseM: 25` for `home_yard`; `MANURE_SETBACK_M.houseM = 90`
  (`src/farmbench/engine/manure-application.ts:637`). `set_field_setbacks` ignores
  caller-supplied distances and always reads the parcel catalog.
- **Effect:** every `apply_manure` / `applyFinishedCompost` on the sole opening field
  F-001 records a `manure_runoff` violation and halves efficacy. The agent has no tool
  to make the field compliant, so a clean year is unreachable.
- **Fix:** align the opening scenario with the rule (e.g. raise the home-yard house
  distance to >= 90 m in `scenario.ts` / `fieldSetbackDistancesFromFeatures`), or lower
  the calibrated house setback; or exclude the operator's own house from the manure
  house setback. At minimum, surface `setbackBreach` in `manage_manure status`.

## F-06 [Medium] Manure-facility condition decays with no repair path

- **Evidence:** `source-verified` (`src/farmbench/engine/finance/structure-wear-night.ts`
  applies `MANURE_FACILITY_MONTHLY_WEAR_PCT = 0.5` every 30 days;
  `src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents` prices
  `registrationCost × conditionPct / 100`).
- **Effect:** a registered facility loses ~6% of its NAV per year and there is no
  `manage_manure`/`repair_*` action that restores `conditionPct`.
- **Fix:** add `manage_manure action=repair` (or extend `repair_structure` to accept a
  `facilityId`) that prices the restore from `manureFacilityRegistrationCostCents` and
  the missing condition and posts a balanced ledger entry.

## F-07 [Low] `dailyManureKg` maps feedlot / swine_nursery / swine_sow onto the wrong baseline

- **Evidence:** `runtime-probed` (100 feedlot → 2500 vs expected 2000; 100 swine_sow → 2500 vs expected 220).
- **Where:** `src/farmbench/engine/manure-storage.ts#calibratedSpecies` (line 305)
  only special-cases layer/broiler/sheep/swine/dog and falls back to `beef_cow_calf`.
- **Effect:** the labelled `dailyGenerationKg` estimate and `daysToFull` are wrong for
  those species. The Night fill is unaffected because it uses the herd-pool delta.
- **Fix:** map `feedlot → beef_feedlot`, `swine_nursery → swine_nursery`,
  `swine_sow → swine_sow`, `dairy_cow → dairy_cow`, sharing one mapping with the
  livestock accrual.

## F-08 [Low] Flat compost application charge dwarfs the windrow's nutrient value

- **Evidence:** `runtime-probed` (`probes/probe-profit.seed1.out`: -168,000 c per
  application of 55 kg finished compost; ~0.05 kg/ha N at efficacy 0.25).
- **Where:** `AMENDMENT_PROFILES.compost.costCentsPerAcre = 4200`
  (`src/farmbench/engine/soil-amendments.ts`) charged by `applySoilAmendment`.
- **Effect:** on a bare field the compost path loses ~$1,700 per application; it only
  becomes defensible when a growing crop realises the amendment's uptake / N credit.
- **Fix:** price the application from the applied mass (or cap the charge by the
  amendment's credited nutrient value) and disclose `costCents` in the apply result.

## F-09 [Low] `apply_manure` winter weather ignores the climate regime

- **Evidence:** `source-verified` — `applyManure` calls
  `dailyWeather(context?.seed ?? 'farmbench', state.clock.day)` (no `state.climate`,
  no `yearIndex`), while `applyFinishedCompost` calls `weatherForField` with the climate
  and year index.
- **Effect:** the same winter gate can disagree between the two application paths in a
  multi-year run under a non-neutral regime.
- **Fix:** route `applyManure` through `weatherForField` with the session seed.

## F-10 [Info] `manage_manure` is absent from the `lat.md` tool catalog docs

- **Evidence:** `source-verified`: `lat.md/environmental-systems.md` names
  `manage_manure`, but `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` and
  `lat.md/tool-plumbing.md` list only `manureToolEntries` (`apply_manure`,
  `issue_dnr_variance`, `activate_pollution_rider`, `sell_bulk_lot`).
- **Fix:** add `[[src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries]]`
  and the `manage_manure` actions to the tool catalog and plumbing sections.

## F-11 [Info] Export loop is roughly breakeven at the opening layer scale

- **Evidence:** `runtime-probed` (`probes/probe-profit.seed1.out`: 500 kg sold once in
  365 days, +75 c net vs 2,400 c registration; NAV -69 vs control).
- **Fix:** no code defect — report for calibration. Consider a freight-viability quote
  in `manage_manure status` so an agent can decide whether to register a store at all.

## Resolved items from the prompt notes (verified)

| Note | Status |
|---|---|
| Even fill split | Resolved: `advanceManureStorageNight` fills `acceptedKg * headroomKg / capacityHeadroomKg` |
| Missing status fields | Resolved: capacity, level, fillFraction, freeboardKg, daysToFull, mmpCadence, turnDue, alerts all returned |
| Hardcoded weather seed | Resolved: `apply_manure` uses `context?.seed`, `applyFinishedCompost` uses the session seed |
| Alert ids without messages | Still live — F-03 |

## Verification notes

- `probes/` holds the six seed-1 probe sources and their `.out` files.
- Every symbol-level fix above names a file and symbol in current `src/`.
- No files outside this report directory were modified.

## Implementation status

Implemented and verified against the current tree on 2026-12-30. Targeted test file:
`tests/unit/manure-weather-readiness.test.ts` (7 pass), plus the existing manure
regression suites listed in `verification.md`.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/manure-application.ts#manureSnowCoverCm`; `src/farmbench/tools/registry/manure.ts` (`applyManure`); `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` | cold precip → `snowCoverCm = 10` and `snow_covered_ground` reason; `apply_manure` warning `winter_rule:snow_covered_ground+frozen_ground` on day 1 seed `calibrated-winter-manure-test` |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/manure-storage.ts#ManureFacilityRecord.feedstockSpeciesId`, `advanceManureStorageNight`, `buildCompostPile`, `dominantManureSpecies` | drained herd pool → windrow `feedstockSpeciesId: layer` |
| F-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/manure-storage.ts` (`status`) | `alerts` are full `{id,kind,message,severity,enablingTool}` objects; `alertIds` preserves ids |
| F-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/manure-storage.ts` (`apply`); `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` | apply result exposes `id, costCents, efficacyFactor, nutrients, finishedKg, lostKg, warnings, setbackBreach` |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`; `src/farmbench/engine/scenario.ts#parcelSetbackDistances`; `manage_manure status` fields block | home-yard house distance 90 m, non-home 120 m; `manureSetbackCheck` no longer breaches; status publishes `setbackBreach` and `setbackWarnings` per field |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/manure-storage.ts#repairManureFacility`, `registerManureFacility`, `ManureFacilityRecord.registrationCostCents`; `src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents`; `manage_manure action=repair`; `manage_manure status` `conditionPct` | repair restores 60 → 100, debits cash and raises `manureFacilityNavValueCents`; status exposes condition and registration basis |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/manure-storage.ts#calibratedSpecies` via `normalizeCalibratedSpeciesId` | `dailyManureKg` matches feedlot 2,000, swine_nursery 80, swine_sow 220, dairy_cow 2,500 per 100 head |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/manure-storage.ts#COMPOST_APPLICATION_CENTS_PER_KG`, `applyFinishedCompost`; `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` cost override | windrow application cost is mass-priced (55 kg → 275 c instead of 168,000 c) and returned as `costCents` |
| F-09 | Low | Implemented and verified | `src/farmbench/tools/registry/manure.ts` (`applyManure`) routes `weatherForField` with session seed, climate, year index, field and microclimate | winter/rain gates now use the same field-local weather authority as `applyFinishedCompost` |
| F-10 | Info | Implemented | `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/environmental-systems.md` | `manage_manure` / `manureStorageToolEntries` and actions documented |
| F-11 | Info | Implemented (observability) | `manage_manure status` publishes `freight.freightCentsPerKm`, `kgPerLoad`, `maxHaulsPerYear`; `sell` returns `lotId` + `saleSettled` | status/sell assertions in targeted test; economics remain a calibration fact (no constant changed) |
| Stage 01 proposal | — | Implemented | `manage_manure status` `winterRules` + per-field `winterGate` derived from `MANURE_WINTER_RULES`, `weatherForField` and `manureWinterSpreadAssessment` | status test asserts day/rule/gate payload |

### Pre-existing unrelated test note

`tests/unit/manure-fixes-settlement.test.ts` still fails two pre-existing cases (`haul-sold lot retires` and `flagged application not debited again`) with an invariant `manure storage mass is not conserved` because those tests inject `levelKg` without a reconciled `massLedger`; the failure exists on the untouched draw/ledger path and was not changed by this implementation.
