# Findings and fixes — 16-row planter (`planter_16row`)

Ranked Critical / High / Medium / Low. Every finding names the exact current source authority to change and a paired positive and negative regression scenario. All findings are **source-verified** against current `src/`; none was runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| PL16-LEASE-CAL-DEBT | Medium | Open (re-scoped) | A *leased* 16-row planter is calibration-overdue from day 0 |
| PL16-USED-BASIS | Medium | Open | Used purchase mints ~59% less NAV than cash paid |
| PL16-NO-TILL-OPTION | Medium | Open (corrected) | `no_till_coulter` is a weight/price-only option with no live agronomic consumer |
| PL16-SEED-BUFFER | Low | Open | No explicit seed buffer sized from 9 ac/h is disclosed or enforced |

## PL16-LEASE-CAL-DEBT — A leased planter is calibration-overdue from day 0

**Severity:** Medium (material hidden state; the first planted block is penalised across the full swath).

**Claim.** `buy_machine` stamps `calibrationDays` at purchase for every machine with a `plant` capability (`src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays`, called at lines 1238–1248), so a *bought* new or used 16-row planter is calibrated from day 0. The parallel `lease_machine` handler constructs its `machine` record (lines 1858–1895) **without** any `calibrationDays` stamp. `calibrationOverdue('planter', undefined, ordinal)` returns `true` by construction (`src/farmbench/engine/calibration.ts#calibrationOverdue`, lines 293–321), `planterSeedErrorPct(true) = 0.12`, and `applyPlantCompletion` thins `populationFactor` and applies the uneven-emergence penalty to the persisted stand (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion`, lines 929–961, 1133). At 9 ac/h a leased unit's first day can therefore misplant a whole block before the agent sees `PLANTER_UNCALIBRATED` (`src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, lines 1313–1326).

This is a refinement, not a repeat, of the historical `NEW-CAL-DEBT` finding: the purchase path is **resolved** in current source; only the lease path remains open. The prompt note's caveat is preserved in scope.

**Exact fix.** In `src/farmbench/tools/registry/machinery.ts#lease_machine`, when building the `machine` object around lines 1858–1895, add the same ordinal stamp the buy path uses:

```ts
...(deliveredCalibrationDays(equipment.capabilities ?? [], ordinal) === undefined
  ? {}
  : { calibrationDays: deliveredCalibrationDays(equipment.capabilities ?? [], ordinal) }),
```

with `ordinal = dayOrdinal(state.clock.yearIndex, state.clock.day)`. Mirror the buy path's `kitCalibrationDays ?? deliveredCalibrationDays` precedence if a `calibration_kit` option is ever admitted on a lease. Do **not** weaken `calibrationOverdue` — a genuinely uncalibrated planter must still carry the 12% error.

**Regression scenarios.**
- **Positive:** Lease a 16-row planter on day 60, attach it to the 150 hp tractor, and plant field F on day 61. `get_machinery_status` shows `calibrationDays.planter = ordinal(day 60)`, no `PLANTER_UNCALIBRATED` notice, and the persisted stand's population equals the requested rate (12% error absent).
- **Negative:** A planter with no `calibrationDays` stamp (e.g., a fixture or a unit whose stamp was cleared) still plants with `populationFactor × 0.88` and raises `PLANTER_UNCALIBRATED` with enabling tool `calibrate_equipment`; skipping calibration must not become free.

## PL16-USED-BASIS — Used purchase mints far less NAV than cash paid

**Severity:** Medium (materially misleading acquisition economics; source-verified arithmetic).

**Claim.** The used buy path stamps `fullConditionValueCents = equipment.purchase_price_cents` (6,500,000¢) and `resaleValueCents = realisticResaleValueCents({condition: 58, engineHours: 2000, ...})` (`src/farmbench/tools/registry/machinery.ts#buy_machine`, lines 1162–1195). Arithmetic from current source: `6,500,000 × 0.58 = 3,770,000`; `appraisalResaleCents` wears `min(0.6, 2000/5000) = 0.40` and ages `min(0.4, floor(2000/1000) × 0.05) = 0.10` (`src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`, lines 122–137); `× 0.5 × 0.75 = 1,413,750¢` (`USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`, `src/farmbench/engine/machinery.ts`). Cash paid is 3,412,500¢, so about 59% of the acquisition cost is absent from NAV on day 0. Scoring counts `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts#computeNav`, lines 780–784), so the drop is real. Published docs say a flip must lose tax/margin (`transaction-friction.ts` comment), but the size of a *used-basis* write-down is undisclosed to the agent and is not a transaction-friction charge at purchase.

**Exact fix.** In `src/farmbench/tools/registry/machinery.ts#buy_machine` (lines 1162–1195), set the used unit's stable full-condition basis to the price actually paid (`usedPrice`) and disclose the hours/age/haircut reserve explicitly in `data`, OR add a distinct stamped `acquisitionBasisCents`/`usedAcquisition: true` seam consumed by `src/farmbench/engine/machinery.ts#realisticResaleValueCents` so condition/hours depreciation is applied once, not stacked on a new-price basis. Keep `USED_MACHINE_CONDITION = 58` and 2,000 h intact and preserve the intended resale haircut at *sale* time.

**Regression scenarios.**
- **Positive:** Buy used at 3,412,500¢, read `get_nav_breakdown` and `get_machinery_status`; the machinery NAV line reconciles to the disclosed condition/hours basis with no unexplained ~2,000,000¢ gap, and an immediate `sell_machine`/auction realises the published basis net of commission/transport exactly once.
- **Negative:** A used purchase followed by an immediate sale must not mint cash above the published basis, and the opening-to-post-purchase NAV delta must equal (settlement − price) once; no second haircut may appear at a tick/year boundary.

## PL16-NO-TILL-OPTION — `no_till_coulter` has no live agronomic consumer

**Severity:** Medium (advertised capability dead / materially misleading).

**Claim.** `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` defines `no_till_coulter` (250 kg, 45,000¢, `requiresCapability: 'plant'`) and `precision_seed_meter` (40 kg, 85,000¢, same capability). Both are priced and stamped through `factoryOptionsAdjustments` and `configure.installedOptions` (`src/farmbench/tools/registry/machinery.ts#buy_machine`, lines 879–889 / 1211–1221; `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, lines 449–475). The weight reaches planting compaction (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion`, lines 1184–1206). However, `precision_seed_meter` has a live settlement consumer (`crop-completion.ts`, lines 966–984: it supplies a correctly scoped plate and `PRECISION_METER_ESTABLISHMENT_FACTOR`), whereas **`no_till_coulter` has no consumer anywhere in `src/`** beyond its constant, two tool descriptions and the UI picker: grep for `no_till_coulter` finds only those sites. Planting a no-till field is gated by trafficability/soil-condition (`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, lines 886–896: `FIELD_NOT_TRAFFICABLE`), not by the coulter, and `tillage-policy.ts` forbids a *till* pass on no-till ground but does not require the option to plant. So an agent paying 45,000¢ buys weight and a label, not a no-till capability.

**Correction of historical lead.** The prior report's `PL16-OPTION-ONLY` claimed no-till ground could only be planted *with* this option. Current source shows no such gate, so the direction of the finding is inverted; the real defect is a dead advertised effect. The prior claim is retained here as historical and not re-reported as open.

**Exact fix.** Wire a real consequence in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (near the `precisionMeterFitted` block, lines 966–984): read `planterConfigure.installedOptions?.includes('no_till_coulter') === true` from `calibrationSource`, and either (a) remove the crusted/residue seedbed establishment haircut on a no-till field when the coulter is fitted, or (b) stamp a disclosed residue/compaction delta through `compactionAfterPass`, with a once-per-order settlement key. If no such mechanic is intended, delete the option from `MACHINE_FACTORY_OPTIONS`, its tool descriptions and the UI picker rather than charging for a label.

**Regression scenarios.**
- **Positive:** Configure the 16-row with `no_till_coulter`, plant a firm no-till field, and observe a measurable, documented establishment or compaction difference versus the same field planted without the coulter; the option appears in `get_machinery_status`.
- **Negative:** The option must not bypass `FIELD_NOT_TRAFFICABLE`, frost stand-fail or seedbed/trafficability gates, and an unconfigured planter must not gain the benefit for free.

## PL16-SEED-BUFFER — No explicit 9 ac/h seed buffer is disclosed or enforced

**Severity:** Low (partial mechanic / agent friction).

**Claim.** `createOperationWorkOrder` resolves the catalog `acres_per_hour` (9) into the persisted `areaRateAcH` (`src/farmbench/tools/registry-work-orders.ts`, lines 696–707, 1351), and the scheduler consumes seed once when an order first binds, leaving a shortfall queued with `SEED_INVENTORY_SHORTFALL` / `order_input` (`src/farmbench/engine/scheduler/index.ts#runScheduler`, lines 1440–1477). The seed demand itself is the whole order's `seedUnits = acres × seed rate` (`src/farmbench/tools/registry-work-order-planting.ts`, lines 968–986, 1392). There is no explicit "buffer sized for 9 ac/h" — no per-day acreage/seed reserve constant, no `bufferAcres`/seed-reserve field, and no observation of one — so the agent cannot tell whether the seed on hand supports a full high-capacity day before committing.

**Exact fix.** In `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (effectData construction near lines 1560–1611), derive and persist `seedBufferUnits = areaRateAcH × seedRatePerAcre × bufferDays` with a published `SEED_BUFFER_DAYS` constant, and in `src/farmbench/tools/registry/machinery.ts#get_machinery_status` / `buildObservation` disclose `seedBufferUnits` and `seedBufferDaysRemaining` against `seedUnits` on hand. Keep the existing whole-order `SEED_INVENTORY_SHORTFALL` gate authoritative.

**Regression scenarios.**
- **Positive:** With exactly one 9 ac/h day of seed in inventory, the status readout reports `bufferDays = 1` and the first day's planting completes; replenishment via `order_input` restores the buffer.
- **Negative:** With no seed, no stand is created, no cash moves, and the order remains queued with the `order_input` enabling tool; a forged caller buffer number is echoed in `ignoredArgs` and cannot open capacity.

## Resolved since prior audit

Source-verified in this run; **do not re-report as open**:

- **COMMON-06 / `recommendationId`** — admitted by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (line 1371) with snake_case alias normalization; buy handler validates it against a persisted advice read (`machinery.ts#buy_machine`, lines 999–1045).
- **COMMON-08 / lay-up as a silent Night no-op** — `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit `NO_COVERED_STORAGE` / `SHED_FAILED` codes and posts one 8,500¢ ledger line (lines 1520–1738); Night `applyMachineLayUp` persists `laidUp`, `layUpYearIndex` and `layUpThroughYearIndex`.
- **"Invariants only at effect/tick boundaries"** — `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from the dispatcher; `runTick` calls it at line 117 and repair/other handlers call it directly.
- **F-EQ-02 / odometer only in realism** — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional Night pass (lines 2361–2386) and charges the 500 km service seam in every ruleset.
- **Planter stand/options and planter-opt** — `applyPlantCompletion` reads the bound implement's calibration stamp (lines 929–961); the 1 h `CALIBRATION_WORKER_HOURS.planter` accrues as labour pay in `calibrate_equipment` (`machinery-logistics.ts`, lines 248–305).
- **CAP-OBS** — `get_machinery_status` publishes `workingWidthM`, `workingSpeedKph`, `acresPerHour` (`machinery.ts`, lines 685–687).
- **PL16-COLD-CAP (prior Medium)** — `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (`src/farmbench/engine/machinery.ts#...`, line 1609) is now consumed by `applyMachineColdExposure` (machinery-system.ts, lines 2639–2658), which resets the count per year and skips exposure at or above six nights. No longer open.
- **NEW-CAL-DEBT (buy path)** — resolved for purchased units; remains open only for leased units as `PL16-LEASE-CAL-DEBT` above.

Back to the [pack index](README.md).
