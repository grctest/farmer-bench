# Findings and fixes - manure and nutrient-plan farmer (v3)

Severity-ranked. All findings are derived from current source plus fixed-seed (`1`) dispatcher probes. Status values: **NEW**, **still-open** (design/data limitation, unfixed), **verified working**.

---

## F1 - Critical - still-open (design/data) - MMP threshold is unreachable from the opening

**Evidence.** Opening state (seed 1): `get_mmp_status` -> `animalUnitCapacity: 400`, `effectiveAnimalUnits: 400`, `thresholdAu: 500`, `mmpRequired: false`, `classification: 'safo_exempt'`. `animalUnitCapacity` is pinned to `STARTING_FACILITIES_BY_CONFIG.standard` (`facility_swine_finisher_small`: 1,000 head x 0.4 = 400 AU) at `src/farmbench/engine/manure-management.ts:56-66`; `mmpRequired = effectiveAnimalUnits > 500` at `:102`. No public tool writes `extendedSystems.compliance.manureFacilities`.

`file_report {report_type:'mmp', kind:'initial'}` -> `PREREQUISITE "MMP filing is not applicable below the provisional AU threshold"` (`src/farmbench/tools/registry/compliance.ts:59-70`).

Crossing via herd is not economically reachable:
- `AU_PER_HEAD_BY_SPECIES` (`housing-grazing.ts:39`) and `HERD_CAPACITY_CAPS` (`registry-livestock-sales.ts:728`) cap the whole herd at ~190 AU (40 beef x1.0 + 40 dairy x1.0 + 60 feedlot x0.6 + 80 sheep x0.2 + 100 swine x0.4 + 1500 layer x0.005 + 2500 broiler x0.004).
- `create_housing` can bypass species caps, but the cheapest >500 AU herd is ~101,000 layers costing ~$353,500 (0.005 AU/head, $3.50/head from `catalog/data/animals/animals.json`), versus $100,000 cash + $50,000 operating line (`finance.operatingLineCents = 5,000,000`). Probe: `buy_livestock {species:'layer', head:101000, housingId:'HSG-LAYER'}` -> `INSUFFICIENT_FUNDS {requiredCents:35350000, cashCents:10000000}`; `borrow_operating_line` >$50k -> `INVALID_AMOUNT`.

**Consequence.** Fees, construction permit, `sweepMmpDeadlines` late penalties, and `recordConstructionReview` have no reachable trigger - the persona's entire compliance edge is dead code in play.

**Fix (option A, preferred for the persona):** raise `facility_swine_finisher_small` design capacity to >=1,250 head in the animal facility catalog so the opening is >500 AU (1,250 x 0.4 = 500) and optionally add a >=1,000 AU opening for the construction-review branch. **Option B:** lower `MMP_ANIMAL_UNIT_THRESHOLD` (`manure-management.ts:11`) to a value the opening exceeds. **Option C:** add a tool that registers a compliance `manureFacilities` design-capacity record so an agent can declare a CFO. Do not rely on buying a herd - the capital and caps make it infeasible.

---

## F2 - High - NEW - Large adult-herd purchase crashes the next Night tick

**Evidence.** Probe: `create_housing {id:'HSG-L', kind:'brooder', capacityHead:5000}` then `buy_livestock {species:'layer', head:3000, housingId:'HSG-L', adult:true}` -> `OK`, then the first `end_phase` throws:

```
TypeError: genetics record H-001-P0-1-2601 is invalid
  at assertGeneticsRecord (state/invariants-advanced-systems.ts:870)
  at assertAdvancedSystemsState (:221) -> assertStateInvariants (invariants.ts:143)
  at runScheduler (scheduler/index.ts:681) -> runTick (tick.ts:92) -> endPhase
```

The identical purchase without `adult: true` does not crash. The crash happens on the invariant check after the tick, so the run cannot advance a day with a large adult layer herd.

**Fix.** Validate/normalize genetics records produced by the adult-purchase seeding path against `assertGeneticsRecord` (non-empty unique `id`/`herdId`/`speciesId`/`status`, valid `epds` <=64 keys, valid `inbreedingCoefficient` unit-interval, valid optional dates) before committing state; cap generated record count for very large herds (see `GENETICS_LEDGER_CAP` in `livestock-cohorts.ts:75`). Add a regression test for a 3,000-head adult layer purchase followed by a Night tick.

---

## F3 - Medium - still-open (doc/code drift) - Storage registration is free

**Evidence.** `lat.md/environmental-systems.md:33` says `registerManureFacility` "adds a priced pit, lagoon or stockpile". Code returns `data: { id: facilityId, costCents: 0 }` and posts no ledger entry (`manure-storage.ts:202-213`). Probe registration returned `OK` with no cash change.

**Fix.** Compute a price per kind/capacity and post it with the existing `pay()` helper (`manure-storage.ts:120-167`) to a capital/structures account; return the real cost. Otherwise correct the design doc to "adds a bounded facility record" and accept that storage capital is unpriced.

---

## F4 - Medium - NEW - `apply_manure` advertised schema omits required arguments

**Evidence.** `exportToolSchemas()` for `apply_manure` has `additionalProperties:false` and properties including `action`, `field_id`, `herd_id`, `species`, `quantity`, `unit`, `distanceKm`, but **not** `manure_kg`/`manureKg`, `application_method`/`applicationMethod`, `acres`, `water_class`, `snow_cover_cm`, `ground_frozen`, `animal_unit_capacity`, `hours_to_incorporation`, `permanent_vegetated_buffer_ft`. The handler requires all of these (`manure.ts:168-359`). Direct `invokeTool` works only because `validateToolArgs` uses the broad `validationInputSchema` (`tool-validation.ts:30-33`; `registry.ts:360-399`), while providers see `inputSchema` (`registry.ts:559-600`).

**Fix.** Give `apply_manure` an explicit hand-written `inputSchema` covering its real arguments and `required` alternatives, or extend `TOOL_ARG_KEYS_BY_NAME['apply_manure']` in `input-schema-fallbacks.json` and add a `REQUIRED_TOOL_ARGS.apply_manure` entry (`registry.ts:249-292`). Add a schema test that each required handler arg is present in the advertised schema.

---

## F5 - Medium - NEW - Setback distances are not agent-controllable

**Evidence.** `apply_manure` passes `field.distanceToWaterM/distanceToWellM/distanceToHouseM` from static field state into `manureSetbackCheck` (`manure.ts:465-481`); it does not read distance arguments. Seed-1 field `F-001` has none, so `waterOk/wellOk/houseOk` all default true. The agent can only influence the water setback via `water_class`, `incorporated_within_24h_same_date`, `permanent_vegetated_buffer_ft` (`manure-application.ts:554-654`). Straight-line statement "spreads inside setbacks" is inert on the opening.

**Fix.** Accept optional `distance_to_water_m`, `distance_to_well_m`, `distance_to_house_m` tool args (field attributes as defaults), ensure opening fields carry realistic distances, and surface them in `buildObservation`/`get_field_status`. Add these keys to the advertised schema (F4).

---

## F6 - Medium - NEW - Calibrated MMP cadence helpers have no live callers

**Evidence.** Grep across `src/` shows no callers outside `manure-management.ts` for `mmpPIndexUpdateDue` (`:249`), `mmpSoilTestDue` (`:266`), `mmpSoilSamplesRequired` (`:283`), `mmpAnniversaryMonthDue` (`:291`), `syntheticNmpThresholdEnforcementStatus` (`:306`). `manureManagementStatus` echoes only the constant values and reports `annualUpdateEnforcement:'unconfigured'`, `constructionPermitEnforcement:'unconfigured'` (`:152,165`). No tool enforces soil-test/P-index cadence.

**Fix.** Call the helpers from `manureManagementStatus` to emit live due flags from stored last-update years; block annual updates in `fileManureManagementPlan` until samples/P-Index are current; add overdue cadence penalties to `sweepMmpDeadlines`; replace `'unconfigured'` markers with computed status. Keep synthetic-N enforcement explicitly disabled by design.

---

## F7 - Medium - NEW - Export pricing is flat, inconsistent, and usually a loss

**Evidence.** `haulManure` sets `revenueCents = sell ? Math.round(kg * 1.2) : 0` (`manure-storage.ts:357`), while the catalog `manure` product base price is 2 c/kg (`catalog/data/products/livestock.json:179-184`) used by `sell_bulk_lot` (`manure.ts:634-641`). Freight is 185 c/km/load (`elevator.ts:32`), ~22,680 kg/load (`manure-storage.ts:38-39`). Probe: 500 kg at 25 km nets about -4,025 c; at 2 km about +230 c; the same lot sold via `sell_bulk_lot` would pay more.

**Fix.** Replace the 1.2 c/kg constant with the catalog price; calibrate the freight rate for bulk manure; make `manage_manure sell` and `sell_bulk_lot` share one price path; expose projected export net in `manage_manure status`.

---

## F8 - Low - NEW - Split winter rule is opt-in

**Evidence.** `manureWinterSpreadAssessment` is only called when the agent supplies snow/frozen/AU/variance args (`manure.ts:389-416`); otherwise the legacy `isWithinProvisionalWinterManureBan` calendar check applies to every manure type (`:426-434`). The calibrated liquid-CFO-only snow/frozen split is therefore advisory.

**Fix.** Derive `animalUnitCapacity` from `manureManagementStatus` and snow/frozen from weather when args are absent, so the calibrated rule applies automatically; keep the emergency-variance input.

---

## F9 - Low - NEW - Observation does not advertise manure obligations or tools

**Evidence.** `buildObservation` includes `manureAlerts(state)` only (`observe.ts:929`); `manureAlerts` emits `manure:full:*` / `manure:cured:*` only (`manure-storage.ts:565-603`). No MMP fee-due/threshold/ban-window alert, no `get_mmp_status` enabling hint, and no manure entry in `profit-opportunities.ts`.

**Fix.** Add MMP obligation alerts (naming `get_mmp_status`, `file_report`, `manage_manure`, `apply_manure`) to `manureAlerts` and a bounded manure opportunity to `visibleProfitOpportunities`.

---

## F10 - Low - still-open (advisory) - Two parallel manure accumulators

**Evidence.** Storage fill is generated nightly from live per-head baselines (`dailyManureKg`, `manure-storage.ts:217-225`); `apply_manure` debits a separate cumulative `herd.manureKg` pool (`manure.ts:201-208,579-583`). With no feed/water, herd output collapses (probe: `dailyGenerationKg` 401 -> 0) while storage level freezes, so the two pools diverge. Out-of-scope feeding aside, this makes a season-long storage/haul strategy fragile.

**Fix.** Reconcile both onto a single manure ledger, or label the seam provisional in status output.

---

## F11 - Info - verified working - Core physical/manure mechanics settle real state

Verified by seed-1 probes (no defect, recorded for completeness):

- `manage_manure register/status/haul/sell/pile/turn/apply` all exposed and mutating (`tools/registry/manure-storage.ts:24-176`).
- Night fill/drawdown wired (`finance-system.ts:120`); overflow posts `fines` debit + `MANURE_OVERFLOW` notice (`manure-storage.ts:256-279`), verified with 2 notices on a 100 kg pit.
- Compost: 7-day turn gate (`:489-493`), 3 turns + 60-day cure (`:302-309`), probe reached `cured:true` and `apply` wrote a compost amendment plus `+0.0424 kg/ha` N.
- `apply_manure` nutrient derivation, unit validation, winter/setback/incorporation violations, soil N mutation and compliance record all verified (`tools/registry/manure.ts:162-614`).
- Invariant validation wired (`invariants.ts:132` -> `assertManureStorageState` at `invariants-extra.ts:942`).
- Direct helper probes: winter CFO rule, setback classes, volatility bands, incorporation timing all behave as documented.

---

## Ranked fix order

1. F1 (open at CFO scale) - unlocks the entire persona.
2. F2 (large-herd crash) - makes a large herd survivable.
3. F4 + F5 (schema + setback control) - makes application callable and setback decisions real.
4. F7 (export economics) + F3 (registration cost) - gives storage/haul real tradeoffs.
5. F6 + F8 + F9 (cadence, auto winter rule, observation) - enforces and advertises the compliance surface.
6. F10 - reconcile the two manure pools; model application cost (Stage 7).

Out of scope / not fixable locally: the global fixed-cost/yield profitability calibration and profitability floor (external economic data), which the manure tree cannot resolve on its own.
