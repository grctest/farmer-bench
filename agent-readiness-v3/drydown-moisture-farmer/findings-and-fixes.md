# Consolidated findings and fixes (v3, fresh)

Actionable index across the seven stage documents. **Probe** = reproduced with a seed-1 dispatcher run through `createRun` → `createSession` → `invokeTool`; **code-read** = confirmed by direct source inspection. All line numbers are from the current tree. This scenario has no v1/v2 folder, so every open finding is NEW; items verified working are marked FIXED after prior cross-persona remediation. A short cross-persona note appears at the end.

## Summary table

| ID | Severity | Status | Stage | Finding |
|---|---|---|---|---|
| D-01 | Critical | NEW (open) | 1, 2 | No predicted field-harvest moisture or drydown exposed before cutting. |
| D-11 | High | NEW (open, probe) | 6 | `settle_elevator` lot path throws on the next tick (missing `elevator` structure). |
| D-02 | High | NEW (open, code-read) | 2 | Calibrated drydown, soybean EMC, 0.5 bu/ac shatter helpers are dead. |
| D-03 | High | NEW (open, probe) | 4 | No aeration/equilibrium tool; EMC helpers unwired; bin prep inert on standard. |
| D-04 | High | NEW (open, probe) | 3 | Dryer fuel reported but never consumed; no fuel budget. |
| D-05 | High | still-open (code-read) | 7 | No profitable fixed-seed year and no moisture driver/persona/band. |
| D-06 | Medium | NEW (open, probe) | 2 | `harvest_field` leaves a `proposed` order needing manual combine/operator activation. |
| D-07 | Medium | NEW (open, probe) | 5 | Wet-holding clocks only start in `store_grain`; yard-cured lots have no clock. |
| D-08 | Medium | NEW (open, code-read) | 5 | Mycotoxin uses fixed 20 C and a slow 50-index threshold; no pre-sale alert. |
| D-09 | Medium | NEW (open, code-read) | 3 | `dry_batch` defaults to 15%, ignoring crop-specific safe storage. |
| D-10 | Medium | NEW (open, probe) | 3, 5 | Starter 1,000 bu bin cannot hold a 40-acre harvest; `move` → `UNSAFE_STORAGE`. |
| F-01 | — | FIXED (verified) | 3 | Capacity-limited drying mutates the lot, regrades it, posts cost; schemas expose args. |
| F-02 | — | FIXED (verified) | 5, 6 | Wet grain rejected at sale with `dry_batch` hint; moisture dockage settles to cash. |
| F-03 | — | FIXED (verified) | 2, 5 | Humidity/VPD drydown live at harvest; wet-holding clocks and silo notices shrink inventory. |

## Critical

### D-01 — No field moisture estimate before cutting (NEW, open, probe + code-read)

- **Where:** `src/farmbench/tools/registry/observability.ts:158-193` (`getFieldStatus.invoke` returns soil water/temp/GDD/stage, no moisture); `observability.ts:1052-1104` (`get_crop_guide` generic bulletin, moisture line at `:1095`); `src/farmbench/engine/observe.ts#buildObservation:436-500` (no inventory/moisture view; zero `moisture` references in the file); `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` (no drying lever).
- **Symptom:** seed-1 probe `get_field_status {field_id:'F-001'}` returned only soil/stage fields; `get_crop_guide {crop:'corn'}` gave `safe storage ≤ 15%` and no predicted harvest moisture; `get_profit_levers` listed no moisture lever. The only real estimate is computed inside harvest completion at `src/farmbench/engine/crop-completion.ts:322-352`, after the cut.
- **Fix:** export a read-only cut-window estimate from `crop-completion.ts#estimateHarvestMoisture` (reusing the same weather/VPD model and `weatherForRunDay`), add `predictedHarvestMoisturePct`, `drydownRatePctPerDay`, `safeStorageMoisturePct`, and `daysToTargetMoisture` to `getFieldStatus`, add a `moisture` view to `buildObservation` with `dry_batch`/`aerate` enabling hints, and register a `dry_wet_grain` profit lever.

## High

### D-02 — Calibrated drydown and soybean shatter are dead (NEW, open, code-read)

- **Where:** `src/farmbench/engine/calibrated-weather.ts:345-424` (`CALIBRATED_DRYDOWN`, `calibratedDrydownRatePctPerDay:369`, `soybeanEmcMoisturePct:396`, `soybeanShatterBushelsPerAcre:414`); re-exported only at `src/farmbench/engine/harvest-moisture.ts:4-8`. Live path uses catalog midpoint bands at `src/farmbench/engine/crop-completion.ts:337-352` and a generic shatter penalty at `crop-completion.ts:92-96,741-749` (`DRY_SHATTER_MOISTURE_PCT = 12`, `dryPenalty = (12 - moisture) * 0.5`).
- **Symptom:** source-wide grep finds no engine/tool caller for any calibrated helper. Soybeans and corn share the same 12% shatter curve; the published 0.5 bu/ac below-11% rule never reaches a lot or observation.
- **Fix:** for corn, call `calibratedDrydownRatePctPerDay('corn', meanTempC, vpdKpa)` inside `estimateHarvestMoisture`; for soybean, accumulate `soybeanEmcMoisturePct` over low-RH runs and replace the generic dry penalty with `soybeanShatterBushelsPerAcre(moisturePct)` converted to yield loss. Keep catalog bands as a comparability-controlled fallback and review golden hashes.

### D-03 — No aeration or equilibrium mechanic (NEW, open, probe + code-read)

- **Where:** `src/farmbench/tools/registry/storage.ts:779-786` (`allowedActions` omits `aerate`); `src/farmbench/engine/drying.ts:367-405` (`aerationEquilibriumMoisturePct`, `aeratedMoisturePct`); `src/farmbench/engine/harvest-moisture.ts:176-210` (`resolveAerationHumidity`); `src/farmbench/engine/market-system.ts:196-219` (`prepGated = rulesetId === 'realism_v1'`).
- **Symptom:** probe `manage_storage {action:'aerate'}` → `VALIDATION_ERROR` with allowed list; `get_storage_status`, `aerate_grain`, `get_moisture_status`, `get_dryer_status` all `UNKNOWN_TOOL` in the 401-tool registry. EMC helpers appear only in definitions and public barrels. `prep_bin` costs 2,500c on standard seed 1 but changes no spoilage rate.
- **Fix:** add `aerate` to `allowedActions` and implement it via `resolveAerationHumidity` → `aerationEquilibriumMoisturePct` → `aeratedMoisturePct`, regrade with `grainGradeAfterDrying`, and post fan energy; add `get_storage_status`; either apply `binPrepSpoilageMultiplier` on standard runs or have `prep_bin` return an explicit `ruleset: 'standard'` no-benefit note.

### D-04 — Dryer fuel is cosmetic (NEW, open, probe + code-read)

- **Where:** `src/farmbench/tools/registry/storage.ts:422-628` (`dry_batch` posts only `dried.costCents` from `rateCentsPerBu`); `src/farmbench/engine/drying.ts:277-296` (`dryerBatchFuelGallons` has no caller); `storage.ts:116-117,875-889` (provisional fuel rates and advisory `cropFuelGallonsRange`).
- **Symptom:** probe reported `fuelGallons: 537.2` from `dry_batch` while the `diesel` lot stayed at 1,000 L before and after the call. No fuel ledger posting or budget gate exists.
- **Fix:** call `dryerBatchFuelGallons` with the profile rate in `dry_batch`, debit diesel inventory or post a fuel ledger pair, and return `INSUFFICIENT_FUEL` with `requiredGallons`/`availableLitres` before mutation.

### D-05 — No profitable fixed-seed year or moisture driver (still-open, code-read)

- **Where:** `docs/reference/scripted-year-baseline.json:14-44` (seed 1 −5,634,594c; seeds 2/3 −5,100,325c / −4,928,778c); `src/farmbench/runner/personas.ts#PERSONA_IDS`, `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS` (no moisture entry); `scripts/check-reference-year.ts` (no profitability floor, `lat.md/validity-evidence#Baselines`).
- **Fix:** add a `moisture_manager_year` driver/band with a `driedLotNetCash > wetLotNetCash` seed-1 assertion; rebalance fixed costs/yields from external data before adding a floor. This is the cross-persona external-data item in `lat.md/agent-readiness#Agent readiness audits`.

### D-11 — `settle_elevator` lot path crashes the run (NEW, open, probe)

- **Where:** `src/farmbench/tools/registry/logistics.ts#settle_elevator:528-576` requires a lot with `storageStructureId:'elevator'`; `src/farmbench/engine/state/invariants.ts#assertStorageAssignments` rejects a lot whose structure id is absent from `state.structures`; canonical opening structures are `barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence`.
- **Symptom:** probe with an injected 800 bu lot @20% and `storageStructureId:'elevator'`: `settle_elevator` OK (net 270,130c), then the next `end_phase` threw `inventory lot L-WET-1 references missing storage elevator`.
- **Fix:** add a canonical `elevator` receiving structure (or an `atElevator` lot flag exempt from the invariant and checked by settlement), plus a dry→haul→activate→advance→settle regression test asserting no throw and a cash increase.

## Medium

### D-06 — Harvest work order is not auto-bound (NEW, open, probe)

- **Where:** `src/farmbench/tools/registry/field-work.ts#harvestField` creates the order without `maybeActivateCropWorkOrder`, unlike planting (`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder:728,1017` → `registry-work-orders.ts#maybeActivateCropWorkOrder:1376`).
- **Symptom:** two probes returned `harvest_field OK` with `status:'proposed'`, `machineId:null`, `operatorId:null`; no lot appeared until `activate_work_order {id, machineId:'combine_class7', operator:'W-owner'}` was called. The result did carry `enablingTool:'activate_work_order'`.
- **Fix:** call `maybeActivateCropWorkOrder` with `requireRunnable: true` in the harvest tool; if binding fails, return `workOrderId` and `enablingTool` as planting does.

### D-07 — Wet-holding clocks start only in `store_grain` (NEW, open, probe)

- **Where:** `src/farmbench/tools/registry/storage.ts:1213-1246` sets `wetHoldingHours:0` and `wetHoldingLimitHours:holdingHours.min`; `src/farmbench/engine/market-system.ts:161-182` advances clocks only for lots carrying those fields; harvest lot creation `crop-completion.ts:962-989` sets neither.
- **Symptom:** the seed-1 harvest lot showed `wetH: undefined, limit: undefined`; yard-cured grain decayed by 1 bu/day generic open-air loss with no `WET_HOLDING_LIMIT` notice. An injected binned wet lot correctly advanced 0→24→48→72 h and posted notices.
- **Fix:** stamp both fields on wet harvest lots from `handlingProfile.short_term_holding_hours.max` at `crop-completion.ts:962-989`; include remaining hours in `get_inventory`/observation.

### D-08 — Mycotoxin risk is slow, fixed-temperature, and invisible pre-sale (NEW, open, code-read)

- **Where:** `src/farmbench/tools/registry/markets.ts:427-438` (fixed 20 C, suspect at index ≥ 50); `src/farmbench/engine/drying.ts:407-428` (index = `(m-14)*(t-10)*hours*0.002`); `src/farmbench/engine/storage-logistics.ts:305-321` (silo heating at m>20, t>20, hours>24).
- **Symptom:** at the maximum non-rejected corn moisture (22%) and 20 C, the index accumulates 0.16/h, so the 50 threshold takes ~313 holding hours; silo-heating shrink and elevator rejection bind first. No tool exposes the index before a sale attempt.
- **Fix:** publish a per-lot risk in `get_storage_status`/observation, source grain temperature from the proposed bin-air seam, and use a published two-band suspect/sample rule instead of a single 50 cutoff.

### D-09 — `dry_batch` default target ignores crop safe storage (NEW, open, code-read)

- **Where:** `src/farmbench/tools/registry/storage.ts:434` (`targetMoisturePct = 15`); `storage.ts:803-812` (the `estimate` action uses `profileSafeMoisture?.min`); `src/farmbench/catalog/data/grain-handling.json` (corn 13-15%, soybean 11-13%).
- **Symptom:** a soybean lot dried with default args stops at 15%, still above the 13% safe ceiling, while `manage_storage estimate` would have targeted 11%. The two actions disagree on the same lot.
- **Fix:** resolve the lot's crop to a grain-handling profile and default `targetMoisturePct` to `safe_storage_moisture_pct.min` in both actions; keep 15% only as a documented last-resort fallback.

### D-10 — Starter bin cannot hold a harvest (NEW, open, probe)

- **Where:** opening structure `grain_bin_hopper` capacity 1,000 bu (`src/farmbench/engine/scenario.ts#buildStartingState`); `src/farmbench/tools/registry/storage.ts:691-703` (`move` computes `availableBu` and returns `UNSAFE_STORAGE` on shortfall).
- **Symptom:** seed-1 corn harvest of 1,343 bu; `move` returned `UNSAFE_STORAGE` with `capacityShortfallBu: 392` and an overflow-haul preview. The agent cannot bin the whole wet lot to start clocks.
- **Fix:** return the overflow preview as an explicit `enablingTool` hint (bin purchase is out of this persona's scope), or allow partial moves that fill the bin and start clocks for the stored portion.

## Verified working after prior remediation (do not break)

- **F-01 / drying:** `planDryerBatch` capacity gate (`drying.ts:327-365`), `dryGrainLot` shrink + `grainGradeAfterDrying` regrade (`drying.ts:218-251`), ledger cost posting (`storage.ts:485-517`), and fallback schema keys for `manage_storage` (`input-schema-fallbacks.json#tools.manage_storage`) all reached through seed-1 `dry_batch` (probe).
- **F-02 / moisture rejection and dockage:** `ELEVATOR_REJECTED` with `enablingTool`/`action`/`targetMoisturePct` (`markets.ts:354-376`), `mycotoxinSuspect` downgrade (`:427-438`), and `settle_elevator` ticket lines (`elevator.ts:716-759`) verified by probe and code-read.
- **F-03 / humidity drydown and wet holding:** `estimateFieldHarvestMoistureWithHumidityPct` wired at `crop-completion.ts:331-352`, `advanceWetHoldingClocks` at `market-system.ts:161-182`, `siloHeatingRisk` notices at `:250-266`, and Night shrink at `:188-244` verified by probe.
- Shared dispatcher guarantees (envelopes, phase gating, idempotency, work orders, RNG streams, NAV, persistence) behave as documented in `lat.md/tools` and `lat.md/simulation`.

## Cross-persona findings (reference only, not copied)

- The closest prior folder is v3 `agent-readiness-v3/elevator-matrix-farmer`. Its F-01 (missing `elevator` structure kills the run) is re-verified here as D-11 by an independent seed-1 probe; its F-08 (dead elevator helpers) and F-07 (no ranked-destination preview) remain relevant but are outside this persona's grain-optimization lens. No v1/v2 folder exists for this scenario.
- v3 `agent-readiness-v3/crops-only-farmer` re-derived the same profitability gap (D-05) and the missing early harvest-moisture guidance (D-01 residual); its fixed items (drying regrade, `dry_run` gating, water-date invariant) were confirmed current by source/probe and are not re-reported.

## Suggested verification after fixes

```sh
bun run check
bun run reference:check
bun run farmbench run --driver scripted_farm_year --seed 1
```

Add a seed-1 moisture probe that plants corn, uses a cut-window forecast, harvests, dries to the profile safe moisture with a fuel budget, aerates with a forecast RH, advances past the wet-holding limit, and asserts: no dispatcher throw, `aerate` mutates `lot.moisturePct`, a wet lot is rejected while the dried lot settles to cash, and the dried-lot net exceeds an otherwise identical never-dried control.
