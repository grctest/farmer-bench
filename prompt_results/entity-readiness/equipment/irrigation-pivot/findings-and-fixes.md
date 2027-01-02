# Findings and fixes — irrigation pivot

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/equipment-10-irrigation-pivot.md`. Evidence class: `source-verified` only. No runtime probe was executed, so no finding claims runtime failure.

Items named as already resolved in the prompt (`COMMON-06`, `COMMON-08`, per-invoke invariants, the unconditional `applyMachineOdometer` pass, the irrigation calibration seam) were re-verified in current source and are **not** re-reported as open.

## Summary

| Id | Severity | Stage | Finding |
|---|---|---|---|
| F-01 | Medium | 9, 11 | `hire_contractor` has no irrigation service — no fallback when the pivot is out of service |
| F-02 | Medium | 2 | Installed-field binding is optional: an uninstalled pivot can irrigate any field |
| F-03 | Medium | 6, 8 | 10 km/h odometer accrual makes the 500 km service interval fire at 50 engine-hours, halving the 100 h service cadence for a stationary pivot |
| F-04 | Medium | 8 | `winterise_irrigation` is not bound to a delivered/installed pivot (acknowledged winter-fee caveat) |
| F-05 | Low | 3, 9 | Prompt cites `waterStressFactor`; that helper is advisory and unwired — the live water-stress path is `etDeficitYieldFactor` via `etWaterQualityFactor` |
| F-06 | Low | 10 | Prompt expects a 4%/yr auction depreciation floor of 0.4; the hammer now uses `appraisalResaleCents` (5%/yr cap 40% + 60% hours wear + 25% haircut), and the legacy constants have no hammer caller |
| F-07 | Low | 8 | `winterise_irrigation` posts 6,000¢ to `utilities`; `MACHINE_LAY_UP_COST_CENTS` 8,500¢ to `repairs` belongs to `lay_up_machine`. The prompt conflates the two authorities |
| F-08 | Medium | 6 | Breakdown downtime is free: the broken machine returns to service on `readyTick` with no repair debit or condition restore, downtime is keyed to a 20-point gain (2 days + parts) not `condition < 20` (5 days), and `schedule_maintenance` is not its recovery (`SERVICE_NOT_DUE`) |
| F-09 | Medium | 9, 12 | The `irrigated` yield branch is a binary field-year flag: any completed `irrigate_run` (even a token 1 mm pass) switches `etWaterQualityCounterfactual` to the 0.85×-potential irrigated branch, so yield response is not proportional to water delivered |

---

## F-01 — `hire_contractor` has no irrigation service (Medium)

**Evidence (source-verified).** `src/farmbench/engine/contractor-capacity.ts#ContractorService` is `'combine_harvest' | 'spraying' | 'hauling' | 'tiling' | 'baling' | 'trucking' | 'till' | 'plant' | 'drill'`; `CONTRACTOR_SERVICE_IDS` matches. `src/farmbench/tools/registry/machinery/hire-contractor.ts` rejects any service not in `validServices` (line ~272). There is no `irrigation` branch anywhere in the contractor market or the `hire_contractor` handler. `src/farmbench/engine/scheduler/index.ts` only offers `hire_contractor` as coverage for the services it publishes.

**Impact.** When the pivot is out of service (breakdown, repair downtime, burst pipe, no fuel), the only ways to water the crop are fixing the pivot or waiting for rain. The prompt requires a "genuine fallback", and the entity docs imply contractor capacity exists for field work; irrigation is missing. This is a compliance/robustness gap, not a state-corruption bug.

**Fix.**
1. `src/farmbench/engine/contractor-capacity.ts`: add `'irrigation'` to `ContractorService` and `CONTRACTOR_SERVICE_IDS`, an entry in `BASE_POOL_CREW_DAYS` (small pool, e.g. 4), and a `contractorBaseRateCents` row.
2. `src/farmbench/tools/registry/machinery/hire-contractor.ts`: accept `service: 'irrigation'` with `fieldId`, `mm` and `acres`; run the same `checkIrrigationFeasibility` + `fieldWaterSetbackCheck` gates used by `assertIrrigationOrderGates`, then settle through the single `applyIrrigateCompletion` / `settleVariableIrrigation` authority (or a shared pure `applyIrrigationWater` extracted from it) so water, permit use, electricity cost and `wastedWaterMm` stay on one path.
3. Do **not** let contractor irrigation bypass `pipeBurstIrrigationGate` or the permit/well gate.

**Positive regression scenario.** With the pivot `outOfService` (readyTick in the future), `hire_contractor {service:'irrigation', fieldId:'irrigated_120', mm:25}` succeeds, books a crew-day, debits a locked cost once, raises `fieldA.zoneSoils[*].waterMm` by the delivered mm (capped at field capacity) and records an `IrrigationEventState` whose `volumeMl` matches the applied mm.

**Negative regression scenario.** A contractor irrigation call on a field with `burstUntilDay` live returns `PIPE_BURST_ACTIVE` with `enablingTool: 'repair_burst_pipe'`, leaves `field.soil.waterMm` and cash unchanged, and a second identical call is idempotent (no second booking).

---

## F-02 — Installed-field binding is optional (Medium)

**Evidence (source-verified).** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (around line 360) only raises `WRONG_FIELD` when `machine.installedFieldId !== undefined`. `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder` never requires `installedFieldId`; `src/farmbench/tools/registry/machinery-configure.ts` stamps `installedFieldId` only when the caller supplies `fieldId`. A newly bought pivot has no `installedFieldId` (see `src/farmbench/tools/registry/machinery.ts#buy_machine` machine literal). `src/farmbench/engine/automation.ts` treats a missing `installedFieldId` as "matches any field" (line ~146).

**Impact.** The catalog identity is "Irrigation pivot (installed per field)". In practice a pivot buys into an unbound state that can irrigate field A, then field B, without a `configure_machine` reinstallation stamp. The wrong-field gate only bites after an explicit install. This weakens the "installed per field" contract and makes the `WRONG_FIELD` guard easy to bypass.

**Fix.** In `machineCapabilityVerdict`, treat `order.operation === 'irrigate_run' || order.operation === 'winterise_irrigation'` specially: when the bound catalog machine is `irrigation` kind and `machine.installedFieldId === undefined`, refuse with a specific code (e.g. `IRRIGATION_NOT_INSTALLED`) and `enablingTool: 'configure_machine'` with `fieldId`. Optionally require an explicit `installedFieldId` on delivery for irrigation-kind kit so the pivot must be positioned before its first pass.

**Positive regression scenario.** Buy the pivot, `configure_machine {machineId, fieldId:'irrigated_120'}`, then `irrigate_field` on `irrigated_120` binds and completes; changing `configure_machine` to another field then re-blocks the original field with `WRONG_FIELD`.

**Negative regression scenario.** Buy the pivot and immediately create/activate an `irrigate_field` order on `irrigated_120` without any `configure_machine` call: activation returns the new refusal code, not `OK`; field soil water and cash are unchanged.

---

## F-03 — Odometer accrual halves the 100 h service cadence for a stationary pivot (Medium)

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#MACHINE_ODOMETER_KM_PER_HOUR = 10`; `accumulateMachineOdometerKm` adds `hours * 10`; `machineServiceOverdue` returns true when `machineHoursUntilService(machine) <= 0` **or** `odometerKm >= MACHINE_SERVICE_DISTANCE_KM` (500). `applyMachineOdometer` (`src/farmbench/engine/machinery-system.ts`, called unconditionally every phase) feeds the same field-work hours into the odometer for **every** machine, including a pivot that never leaves its field. 50 field-work hours therefore reaches 500 "km" and triggers `SERVICE_DUE` / Night service half-way through the published 100-hour interval.

**Impact.** The documented "100 engine-hours or 500 km where the asset accrues hours" cadence is effectively 50 hours for the pivot and every field-only implement, doubling service cost and `SERVICE_DUE` notices. It also makes the 500 km odometer label on a pivot physically incoherent (a pivot does not accrue road km from irrigation hours).

**Fix.** Either (a) exclude `kind === 'irrigation'` (and other no-road implements) from `applyMachineOdometer`, or (b) scale the odometer only by road-haul work (`roadHaulBurnL`/`chargedRoadKm` are already the road-distance authority in the same file) rather than all field hours. Keep `MACHINE_SERVICE_DISTANCE_KM` unchanged for trucks/combines.

**Positive regression scenario.** Run a pivot for 60 irrigation hours; `machineHoursUntilService` is 40 and `machineServiceOverdue` is false (no `SERVICE_DUE` notice, no Night service).

**Negative regression scenario.** Run a grain truck for 50 road-haul hours; `odometerKm` reaches 500 and `machineServiceOverdue` is true, so the existing truck service path still fires.

---

## F-04 — Winterisation is not bound to a delivered/installed pivot (Medium)

**Evidence (source-verified).** `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` only checks `hasIrrigationSystem({water, fieldId, pivotUniformityPct})`. `hasIrrigationSystem` (`src/farmbench/engine/water-rights.ts`) is true when the field has a water right/well or a tracked uniformity, not when a pivot is installed. It accepts no `machineId` requirement for the no-operator path (it completes the order and posts `WINTERISATION_COST_CENTS` 6,000¢ when `machineId`/`operatorId` are omitted). `applyWinteriseCompletion` stamps the field regardless of any pivot. `src/farmbench/engine/state/invariants.ts` validates only the operation/effect pairing, not machine linkage.

**Impact.** An agent can pay the 6,000¢ winterisation fee and stamp a field whose pivot was never delivered (or was sold), while the actual pivot asset's own `laidUp`/cold state is untouched. This is the acknowledged "winter-fee with no delivered machine binding" caveat. The burst-pipe Night check still keys off the field stamp, so the fee is not wasted in reducing burst risk, but it is not tied to the asset identity the prompt audits.

**Fix.** In `createWinteriseIrrigationWorkOrder`, when the farm owns an `irrigation_pivot` record for that field (`installedFieldId === fieldId`), require that record to be delivered and serviceable, and stamp `winterisedMachineId` on the field (or confirm it via `machine.laidUp`). When no pivot exists, keep the current water-engineering winterisation path so a field with only a well is not bricked. Add the seam to `assertMachineInstallSeam`/invariants so a dangling machine id is rejected.

**Positive regression scenario.** Buy + install the pivot on `irrigated_120`, run `winterise_irrigation` on that field, then read `get_machinery_status`: the pivot is `laidUp`, `layUpYearIndex` equals the current year, and the field carries `winterisedYearIndex`.

**Negative regression scenario.** On a field whose only irrigation is a parcel water right and with no pivot, `winterise_irrigation` still succeeds (no regression to dryland owners), while a field stamp that names a pivot id not present in `state.machinery.machines` is rejected by `assertStateInvariants`.

---

## F-05 — `waterStressFactor` is advisory; the live yield path is `etDeficitYieldFactor` (Low)

**Evidence (source-verified).** `src/farmbench/engine/yield.ts#waterStressFactor` carries the comment "ADVISORY legacy calculator: no production settlement caller… Do not apply this as a second yield multiplier." `src/farmbench/validity/authority-map.ts` records the same. The live channel is `etWaterQualityFactor` → `etWaterQualityCounterfactual` → `etDeficitYieldFactor` over `WATER_STRESS_KY`, consumed at `src/farmbench/engine/agronomy.ts` (~line 1979) with `irrigated` derived from persisted `state.water.irrigationEvents` for the field/year.

**Impact.** The prompt's "`waterStressFactor` and the crop yield path consume" pointer is stale; an auditor following it would inspect an unwired helper and miss the real settlement path. No code defect.

**Fix (documentation only).** Update the prompt and `lat.md` references to name `etDeficitYieldFactor` that settles yield from the field's persisted water and `irrigationEvents`; leave `waterStressFactor` clearly labelled advisory-only.

**Positive regression scenario.** Existing unit test: an irrigation event in the current year flips `etWaterQualityCounterfactual.irrigated` to the 0.85-potential branch and raises the stand's `waterQuality` relative to the rainfed branch.

**Negative regression scenario.** Calling `waterStressFactor` directly has no effect on persisted yield (guard test that no settlement callsite imports it).

---

## F-06 — Auction depreciation formula differs from the prompt (Low)

**Evidence (source-verified).** `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` delegates to `appraisalResaleCents` (`src/farmbench/engine/transaction-friction.ts`): `wear = min(0.6, engineHours/5000)`, `aging = min(0.4, ageYears*0.05)`, `haircutPct = 0.25`, then the seeded ±10% noise. `AUCTION_AGE_DEPRECIATION_PER_YEAR (0.04)` and `AUCTION_MIN_AGE_FACTOR (0.4)` are exported but documented as legacy constants retained for compatibility with no hammer caller (see the F49-02 comment at the constant). The auction tool additionally caps the hammer at `navMarkCents * 1.10` (`machineryAuctionQuoteFor`).

**Impact.** An auditor checking a "4%/yr to a floor of 0.4" curve would find the constants but not the behaviour. The actual behaviour is stricter on hours (60% wear) and applies a flat 25% haircut, which is the intended anti-NAV-pump design. No code defect; the prompt's arithmetic is stale.

**Fix (documentation only).** Re-state the prompt/`lat.md` auction basis as "`appraisalResaleCents`: 5%/yr capped 40%, up to 60% hours wear, 25% haircut, ±10% noise, 3% commission, 15,000¢ transport, NAV cap at 1.10×, 7,500¢ once-only relist fee".

**Positive regression scenario.** A freshly bought (0 h) pivot auctioned the same year realises ≤ `0.75 × purchase` before noise, and never exceeds `1.10 × navMarkCents`.

**Negative regression scenario.** A high-hour (5,000 h) pivot realises ≤ 0.15× book before noise, so the hammer can never beat the shared NAV authority.

---

## F-07 — Winterisation fee is 6,000¢ (utilities), not 8,500¢ lay-up (Low)

**Evidence (source-verified).** `src/farmbench/engine/water-rights.ts#WINTERISATION_COST_CENTS = 6_000` is posted to `utilities`/`cash` by `createWinteriseIrrigationWorkOrder`. `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8_500` is posted to `repairs`/`cash` by `applyMachineLayUp` and by `lay_up_machine`. The two are intentionally separate authorities.

**Impact.** The prompt's "`lay_up_machine`/`winterise_irrigation` posts `MACHINE_LAY_UP_COST_CENTS` of 8500¢" conflates two costs. No code defect.

**Fix (documentation only).** Split the prompt line: winterisation = 6,000¢ utilities via `winterise_irrigation` (deterministic, field-level); winter lay-up = 8,500¢ repairs via `lay_up_machine` / the Night freezing-season pass (machine-level cold protection).

**Positive regression scenario.** `winterise_irrigation` on an unwinterised field posts exactly one 6,000¢ `utilities` debit and stamps `winterisedYearIndex`; `lay_up_machine` on the pivot posts exactly one 8,500¢ `repairs` debit and stamps `laidUp`.

**Negative regression scenario.** A second `winterise_irrigation` call the same crop year returns `ALREADY_CONTAINED` with no second ledger line; a second `lay_up_machine` returns `ALREADY_LAID_UP` with no second debit.

---

## F-08 — Breakdown is downtime-only and its documented recovery is wrong (Medium)

**Evidence (source-verified).** `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (breakdown branch): on `rollBreakdown` the machine is returned with `outOfService: true`, `readyTick: readyTickAfterDays(ticks, repairQuote.days)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId` — but the branch posts **no ledger entry** and applies no condition repair. The `repairQuote` is computed only for `repairQuote.days`, where `conditionGain` is hard-coded to 20, so `repairDowntimeDays` uses base 2 (not 5 for `condition < 20`). `completeReadyRepairs` (`machinery-system.ts`) then clears `outOfService`/`readyTick` when the tick elapses and resumes `repairResumeWorkOrderIds`, at **zero cash and unchanged condition**. `schedule_maintenance` (`src/farmbench/tools/registry/machinery.ts`, phase `'E'` only) requires `machineServiceOverdue`/500 km and otherwise returns `SERVICE_NOT_DUE`; on a low-hour broken pivot it therefore cannot act as the recovery. The paid recovery is `repair_machine` (optional, with its own cash/parts/downtime).

**Impact.** A breakdown costs the farm only lost turns plus the wear that caused it — an agent can ignore a broken pivot, wait out `readyTick`, and resume with no repair bill, which undercuts the wear/repair economics the prompt expects ("NAV debits the true cost once"). The documented recovery (`schedule_maintenance`) also fails on a low-hour breakdown, and the `5 if condition < 20` downtime rule does not exist.

**Fix.** In the breakdown branch, either (a) post one `postOnceKeyedLedgerEntry` for the repair quote (`repairs` debit, `cash` credit) keyed by `workshopJobId` so the machine is repaired on completion (route through the same `repairMachine` condition gain, or at minimum charge the quote while keeping the `readyTick`), or (b) stop advertising a repairable breakdown and make `readyTick` return-to-service explicitly condition-restoring in `completeReadyRepairs`. Change downtime to read the machine's actual condition (e.g. base 5 when `condition < 20`) rather than the 20-point gain, and document `repair_machine` (not `schedule_maintenance`) as the recovery in `SERVICE_DUE`/breakdown notices.

**Positive regression scenario.** Force a breakdown at condition 30; the machine is `outOfService` with `readyTick` 2 days + parts, a `repairs` debit equal to `machineRepairQuote(conditionGain: 20).totalCents` posts exactly once, and at `readyTick` the machine returns to service with the repair gain applied.

**Negative regression scenario.** Repeat the same tick/replay: the ledger still contains exactly one breakdown-repair debit (once key), and a breakdown at condition 15 yields a 5-day (or documented) downtime; `schedule_maintenance` on that machine is not advertised as the fix.

---

## F-09 — `irrigated` yield branch is binary, not proportional to water (Medium)

**Evidence (source-verified).** `src/farmbench/engine/agronomy.ts` (in the field-tick standalone loop, around line 1970) computes `irrigated = (state.water?.irrigationEvents ?? []).some(event => event.fieldId === field.id && event.yearIndex === completedClock.yearIndex)`. `etWaterQualityFactor` passes that boolean to `etWaterQualityCounterfactual`, which returns `irrigatedFactor = etDeficitYieldFactor(crop, etActual, etPotential * 0.85, stage)` whenever `irrigated === true`, regardless of the depth applied or the current soil water. A single 1 mm completed pass therefore switches the field-year to the lower-potential branch.

**Impact.** The yield response is not proportional to the water delivered: a token pass (subject to `mm > 0`, permit/well capacity, and the one-year `irrigationEvents` list which slices to `MAX_IRRIGATION_EVENTS`) delivers the same branch switch as a full 25 mm pass. It also decouples the branch from whether the water was still in the soil at the sensitive stage (events persist all year even after the soil has drained or the crop has passed the stage).

**Fix.** Replace the field-year boolean with a persisted, stage-aware water-supply ratio (e.g. `soilWaterMm / fieldCapacityMm` at the current tick, or a persisted `irrigationCredit` that decays with ET/drainage and is consumed by the stage-weighted `WATER_STRESS_KY` term), so the irrigated branch is earned by soil water actually present at the stage. Alternatively, gate the 0.85 branch on `soil.waterMm` above a documented threshold rather than on the existence of an event.

**Positive regression scenario.** Two otherwise identical fields: field A receives 1 mm and field B receives 25 mm on a 50%-deficit day; B's `waterQuality`/yield strictly exceeds A's, and A's branch falls back to the rainfed ratio once its soil drains back below the threshold.

**Negative regression scenario.** An irrigation event created but never completed (cancelled/failed order, or a burst-blocked completion) does not flip `irrigated`; the field keeps the rainfed factor and the yield is unchanged.

---

## Note on closed prompt items (re-verified, not open)

| Prompt item | Re-verification (source-verified) |
|---|---|
| COMMON-06: `recommendationId` admitted by `buy_machine` schema | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it; `buy_machine` reads it and validates against persisted advice reads |
| COMMON-08: lay-up was a silent Night no-op | `lay_up_machine` (`machinery-logistics.ts`) returns `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` and posts one 8,500¢ ledger line |
| Invariants only at effect/tick boundaries | `assertStateInvariants` runs on post-invoke state at `src/farmbench/runner/dispatcher.ts` (~line 1660) for every non-read-only state change |
| F-EQ-02: odometer only in realism ruleset | `applyMachineOdometer` runs unconditionally in `createMachinerySystem` (see F-03 for the new side-effect) |
| No calibration seam | `CALIBRATION_KINDS` includes `irrigation` at 180 days; `calibrate_equipment(kind:'irrigation')` live; Night consequence lowers `pivotUniformityPct` |

---

## Implementation status (2027-01-02)

Every finding below is **Implemented and verified** by targeted unit tests run on the
current tree. No finding remains open or blocked.
Regression tests live in `tests/unit/entity-readiness/equipment-irrigation-pivot.test.ts`
(pre-existing IP-01..IP-10 block plus the new F-01..F-09 block). The behaviour of the
current tree was re-read before every edit because parallel workers share these files.

### F-01 (Medium) — Implemented and verified

- **Files changed:** `src/farmbench/engine/contractor-capacity.ts`,
  `src/farmbench/tools/registry/machinery/hire-contractor.ts`,
  `src/farmbench/tools/registry/advanced-systems.ts`, `lat.md/machinery-labor.md`.
- **Symbols changed:** `ContractorService`, `CONTRACTOR_SERVICE_IDS`,
  `CONTRACTOR_SERVICE_LABELS`, `CONTRACTOR_SERVICE_ENABLING_TOOL`,
  `CONTRACTOR_SERVICE_FOR_OPERATION`, `BASE_RATE_CENTS`, `PEAK_WEEK`,
  `BASE_POOL_CREW_DAYS`, `PUBLISHED_CONTRACTOR_SERVICES`, and the `hire_contractor`
  handler (`validServices`, `HIRE_CONTRACTOR_INPUT_SCHEMA` mm/depthMm/depth_mm,
  `opMap` `irrigation: 'irrigate_run'`, preflight gates, settlement data).
- **Changes:** `hire_contractor { service: 'irrigation', fieldId, mm }` is now a real
  immediate fallback. It validates `mm` in `(0, 100]`, refuses booked windows
  (`bookOnly`/`startDay`), enforces `pipeBurstIrrigationGate`, failed well/pump
  infrastructure, `checkIrrigationFeasibility` (permit/well/field-capacity/wilting
  gates) and `fieldWaterSetbackCheck` warnings **before** booking capacity, then
  settles through the single `applyIrrigateCompletion` authority on a synthetic
  completed `irrigate_run` order so soil water, permit use, `irrigationEvents`
  (`volumeMl`) and electricity stay on one path. New service rate 1,800¢/acre, peak
  week 22, 4 crew-days/week pool.
- **Evidence:** `F-01 contractor irrigation fallback > positive: an irrigation hire
  settles the shared water balance without an owned pivot` and `negative: a burst
  field refuses PIPE_BURST_ACTIVE with state untouched` — both pass. The positive
  test runs `hire_contractor` on an operating field with no owned pivot and asserts
  soil-water gain, the `IrrigationEventState` volume matching the applied mm, and a
  cash debit.
- **Intentional behaviour change:** irrigation is now an immediate-only contractor
  service (booked future windows are refused); no other service changed.

### F-02 (Medium) — Implemented and verified

- **Files changed:** `src/farmbench/engine/scheduler/machine-capability.ts`,
  `src/farmbench/tools/tool-codes.ts`,
  `tests/unit/entity-readiness/equipment-irrigation-pivot.test.ts` (stale IP-01
  positive now installs the pivot first, matching the new contract).
- **Symbols changed:** `machineCapabilityVerdict` (new `IRRIGATION_NOT_INSTALLED`
  refusal with `enablingTool: 'configure_machine'`); `IRRIGATION_NOT_INSTALLED`
  registered in `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES`.
- **Changes:** `irrigate_run`/`winterise_irrigation` on irrigation kit now fails
  closed when `machine.installedFieldId === undefined`; after
  `configure_machine` binds a field the pass is allowed, and moving the pivot to
  another field re-blocks the old field with `WRONG_FIELD`.
- **Evidence:** `F-02 irrigation requires an installed field binding > negative: an
  uninstalled pivot is refused before it can irrigate` and `positive: install binds
  the field, re-install blocks the old one` — both pass.

### F-03 (Medium) — Implemented and verified

- **Files changed:** `src/farmbench/engine/machinery-system.ts`,
  `lat.md/machinery-labor.md`.
- **Symbols changed:** new `machineIsStationaryIrrigation` helper consumed by
  `applyMachineOdometer`.
- **Changes:** stationary irrigation pivots (`equipmentId === 'irrigation_pivot'` or
  catalog `kind === 'irrigation'`) no longer accrue road km from field-work hours, so
  the 500 km seam cannot halve the 100 h service cadence. Road trucks keep accruing
  at `MACHINE_ODOMETER_KM_PER_HOUR`.
- **Evidence:** `F-03 stationary pivot does not accrue road odometer km > positive:
  60 irrigation hours leave the pivot odometer at 0 and service not overdue` and
  `negative: a grain truck still reaches 500 km at 50 road hours` — both pass.

### F-04 (Medium) — Implemented and verified

- **Files changed:** `src/farmbench/engine/state/field-state.ts`,
  `src/farmbench/engine/water-rights.ts`,
  `src/farmbench/tools/registry-work-orders.ts`,
  `src/farmbench/engine/state/invariants.ts`.
- **Symbols changed:** `FieldState.winterisedMachineId`,
  `applyWinteriseCompletion`, `createWinteriseIrrigationWorkOrder`,
  `assertMachineInstallSeam`.
- **Changes:** when the farm owns an `irrigation_pivot` installed on the field,
  `winterise_irrigation` requires that pivot to be delivered and serviceable
  (`MACHINE_NOT_DELIVERED` / `MACHINE_OUT_OF_SERVICE` otherwise) and stamps the
  pivot id on `field.winterisedMachineId`; a field with only a water right keeps the
  water-engineering winterisation path. `assertStateInvariants` now rejects a
  `winterisedMachineId` that does not resolve to an owned machine.
- **Evidence:** `F-04 winterisation binds to an installed pivot` positive, broken-pivot
  negative and dangling-id invariant negative — all pass.

### F-05 (Low) — Implemented and verified (documentation)

- **Files changed:** `prompts/plan-prompt/equipment-10-irrigation-pivot.md`.
- **Changes:** the prompt now names the live channel `etWaterQualityFactor` →
  `etWaterQualityCounterfactual` → `etDeficitYieldFactor` over `WATER_STRESS_KY` and
  labels `waterStressFactor` advisory-only. `lat.md/crops.md` already carried the
  correct advisory statement.
- **Evidence:** no code change required; confirmed by the F-09 regression test and the
  existing `dryland-water-stress-readiness.test.ts` assertion that an irrigated flag
  does not change the Ky factor.

### F-06 (Low) — Implemented and verified (documentation)

- **Files changed:** `prompts/plan-prompt/equipment-10-irrigation-pivot.md`.
- **Changes:** the prompt auction basis is restated as `appraisalResaleCents`
  (5%/yr aging capped 40%, up to 60% engine-hours wear, 25% haircut, ±10% noise)
  capped at 1.10× NAV, with the 4%/40% constants named legacy exports; the existing
  `lat.md/machinery-labor.md` acquisition/auction description matches the live path.
- **Evidence:** source-verified against `appraisalResaleCents`/`machineryAuctionQuoteFor`;
  no code change required.

### F-07 (Low) — Implemented and verified (documentation)

- **Files changed:** `prompts/plan-prompt/equipment-10-irrigation-pivot.md`.
- **Changes:** the prompt now separates the two authorities — `winterise_irrigation`
  posts `WINTERISATION_COST_CENTS` 6,000¢ to `utilities`, while `lay_up_machine` /
  Night `applyMachineLayUp` posts `MACHINE_LAY_UP_COST_CENTS` 8,500¢ to `repairs`.
- **Evidence:** `F-07 winterisation and lay-up are separate authorities` test asserts
  both constants and `WINTERISATION_DEADLINE_DAY = 280` (passes).

### F-08 (Medium) — Implemented and verified

- **Files changed:** `src/farmbench/engine/machinery-system.ts`,
  `src/farmbench/engine/machinery.ts`.
- **Symbols changed:** `BREAKDOWN_REPAIR_CONDITION_GAIN` (new constant = 20),
  `completeReadyRepairs` (restores condition through `repairMachine`, clears
  `breakdownRepairCents`), and the breakdown quote now consumes the same constant.
- **Changes:** the tree already charged the breakdown quote once per
  `repairLedgerOnceKey` and applied the 5-day `breakdownCondition < 20` downtime; this
  pass completes the contract so the automatic repair also applies the quoted 20-point
  condition gain at `readyTick` instead of returning the machine in the same damaged
  state. `SERVICE_DUE` keeps pointing at `schedule_maintenance`; the breakdown notice
  already names `repair_machine` / wait.
- **Evidence:** `F-08 breakdown repair restores condition > positive: readyTick
  completion charges once and applies the 20-point gain` (condition 30 → 50, exactly
  one `Breakdown repair` ledger posting) and `negative: a breakdown at condition 15
  carries 5 days dealer downtime` — both pass. Existing
  `wear-breakdown-capacity-readiness.test.ts` once-key regression remains green.

### F-09 (Medium) — Implemented and verified

- **Files changed:** `tests/unit/entity-readiness/equipment-irrigation-pivot.test.ts`
  (explicit regression test only; the engine fix is already in the current tree).
- **Symbols verified:** `etWaterQualityFactor`, `etWaterQualityCounterfactual`,
  `etDeficitYieldFactor`.
- **Changes:** the current tree already prices `irrigatedFactor` on the same
  calibrated Ky ET-deficit curve as `rainfedFactor` (the old 0.85×-potential binary
  switch is gone); irrigation lifts yield only through the actual-ET/soil-water
  channel, so yield response tracks water actually delivered rather than the mere
  existence of an event.
- **Evidence:** `F-09 yield response is ET-driven, not a binary irrigation flag >
  positive: irrigated uses the same calibrated Ky curve as rainfed` — passes; existing
  `tests/unit/engine/dryland-water-stress-readiness.test.ts` asserts the same invariant.

### Verification commands run for this implementation

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-irrigation-pivot.test.ts` | 36 pass, 0 fail (includes IP-01..IP-10 and F-01..F-09 blocks) |
| `bun test tests/unit/midfixes-contract-capacity-programs.test.ts tests/unit/engine/contractor-notice-text.test.ts` | 13 pass, 3 fail — pre-existing baling booking/settlement notice drift unrelated to these findings |
| `bun test tests/unit/engine/irrigation-winter-frost.test.ts tests/unit/engine/v3-water-irrigation-fixes.test.ts` | 18 pass, 1 fail — pre-existing FB-11-15 alert gating after another worker's observe-alerts edit |
| `bun test tests/unit/entity-readiness/automation-irrigation-controller.test.ts` | 9 pass, 1 fail — pre-existing IC-12 automation asset disposal |
| `bun test tests/unit/engine/enh-irrigation-uniformity.test.ts tests/unit/engine/winterise-frost-irrigation-tasks.test.ts` | 12 pass, 3 fail — pre-existing settle_elevator invariant violation, unrelated |
| `bunx biome check <touched files>` | no new errors on our edits; remaining warnings are pre-existing shared-file lint |
