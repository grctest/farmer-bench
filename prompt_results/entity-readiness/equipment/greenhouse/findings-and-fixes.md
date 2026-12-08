# Greenhouse findings and fixes

Severity order: Critical, High, Medium, Low. No Critical finding was established from source.

---

## GH-H1 - Greenhouse climate loop has no water draw or water cost

- **Severity**: High
- **Location**: `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` (energy only at `:454-462`); `src/farmbench/engine/water-operations.ts#waterSystemStatus` (`:247-296`, herd water only)
- **What the prompt claims**: stage 5 requires greenhouse energy **and water** consumption to be debited through the ledger and `waterSystemStatus`.
- **What current source does**: the night loop integrates weather, humidity, degree-hours and disease and posts one `utilities`/`cash` energy line. It never draws from a water right, well or water reserve, and `waterSystemStatus` takes no greenhouse input. A greenhouse crop can only be watered through the generic `irrigate_field` work order (`water-rights.ts#applyIrrigateCompletion`), which is not a greenhouse mechanic.
- **Why it matters**: the protected-cultivation enterprise is documented as a controlled environment; its water demand is a first-order cost and a drought/frozen-supply risk. As modelled, a greenhouse runs with free, unlimited water, so economic reconciliation is incomplete and the "frozen or failed supply" guard the prompt asks for cannot fire inside the seam.
- **Exact fix**: in `advanceGreenhouseNight`, after the energy charge, compute a nightly irrigation demand from covered acres and crop stand and route it through the existing `ensureFieldWater`/`checkIrrigationFeasibility` seam used by `applyIrrigateCompletion` (or a dedicated `greenhouseWaterDraw` helper in `water-rights.ts`), posting the same electricity/water-right accounting; surface a `GREENHOUSE_WATER_SHORT` notice with `enablingTool: 'irrigate_field'` when supply is short.
- **Positive regression scenario**: a greenhouse with a water right and a growing crop posts one water/energy line per night and its water-right usage rises; a fixed-seed run reconciles the water cost.
- **Negative regression scenario**: a greenhouse with no water right or a burst pipe shows a specific shortfall notice and does not silently grow at full yield; the invariant does not allow a negative water balance.
- **Re-verified**: `advanceGreenhouseNight` posts energy only (`greenhouse-climate.ts:454-462`); `waterSystemStatus` takes no greenhouse input and is herd/stock-water only (`water-operations.ts:247-297`) (source-verified).
- **Fix assessment (enhancement pass)**: Valid as written, but implement it as a shared water-rights helper so `applyIrrigateCompletion` and the greenhouse draw from one authority rather than two cost paths.

---

## GH-M1 - Nightly energy (and scouting fee) silently skipped when cash is short

- **Severity**: Medium
- **Location**: `src/farmbench/engine/greenhouse-climate.ts:317` (`chargeGreenhouseEnergy` returns state when `cashCents < energyCents`); `:551-567` (`scoutGreenhouse` reports `costCents: 0` when uncharged)
- **What the prompt claims**: a caller cannot declare a perfect climate while paying nothing for energy (stage 4).
- **What current source does**: when cash is below the charge the energy line is skipped entirely, but the climate still advances (humidity integration, degree-hours, disease). Scouting likewise updates sticky cards even when the fee is not charged.
- **Why it matters**: a broke farm gets free heating and free scouting, which is an economic exploit and hides the cost from the ledger.
- **Exact fix**: in `chargeGreenhouseEnergy`, when cash is insufficient, either (a) degrade the climate (fall back to `closed`/ambient and raise a `GREENHOUSE_ENERGY_UNPAID` notice with `enablingTool: 'manage_greenhouse action=climate'`), or (b) post the charge to accounts payable and keep a persisted arrears field. For scouting, return a non-OK code such as `INSUFFICIENT_FUNDS` rather than `OK` with `costCents: 0`.
- **Positive regression scenario**: with cash below the heat charge, the climate degrades and a notice names the enabling tool; the ledger shows the unpaid energy.
- **Negative regression scenario**: with adequate cash the charge posts exactly once and the climate holds the setpoint.
- **Re-verified**: `chargeGreenhouseEnergy` returns the state unchanged when
  `cashCents < energyCents` (`greenhouse-climate.ts:317`), while `advanceGreenhouseNight`
  still integrates humidity/degree-hours afterward (`:444-472`); `scoutGreenhouse` still
  updates sticky cards and reports `costCents: 0` when uncharged (`:551-567`) (source-verified).
- **Fix assessment (enhancement pass)**: Valid as written. Option (a) - degrading the climate - avoids introducing a new payable account and matches the "caller cannot declare a perfect climate for free" intent; keep the scout fee as a hard `INSUFFICIENT_FUNDS` refusal.

---

## GH-M2 - Status disease factor disagrees with settlement disease factor (G2-02)

- **Severity**: Medium
- **Location**: `src/farmbench/tools/registry/greenhouse.ts:234-241` uses `greenhouseDiseaseFactorForDay`; `src/farmbench/engine/agronomy.ts:1664` uses `greenhouseSettlementDiseaseFactor` (`greenhouse-climate.ts:265-289`)
- **What the prompt claims**: `buildObservation` publishes disease pressure before the crop is lost (stage 3); the prompt's "Current implementation notes" list G2-02 as a remaining caveat.
- **What current source does**: the status view omits the degree-hour/cold-night term that settlement adds in heat mode, so the agent sees a lower disease pressure than is charged at harvest.
- **Why it matters**: the agent cannot calibrate its humidity/heat decisions against the real penalty; observability is misleading.
- **Exact fix**: make the status view call `greenhouseSettlementDiseaseFactor` with the same persisted climate fields (mode, setpointC, degreeHours, humidityPct, releases), so status and settlement share one authority.
- **Positive regression scenario**: on a cold heat-mode night, status shows the same disease factor that harvest will apply.
- **Negative regression scenario**: a ventilated low-degree-hour seam shows no cold-night uplift in either view.
- **Re-verified**: status uses `greenhouseDiseaseFactorForDay` (`registry/greenhouse.ts:234-241`); settlement uses `greenhouseSettlementDiseaseFactor` (`agronomy.ts:1664`, defined `greenhouse-climate.ts:265-289`) (source-verified).
- **Fix assessment (enhancement pass)**: Valid as written; after the change, delete the status-only helper from the status path so there is one authority.

---

## GH-M3 - Scouting and beneficial releases consume no labour or work order

- **Severity**: Medium
- **Location**: `src/farmbench/tools/registry/greenhouse.ts:112-213` (no worker/owner-hours call)
- **What the prompt claims**: stage 5 requires scouting and beneficial releases to bind work orders or owner hours and be idempotent.
- **What current source does**: both are direct state mutations with a cooldown/duplicate gate; no hours are debited from the owner or a worker.
- **Why it matters**: IPM is time-free, so it is strictly better than any labour-costed alternative and inflates the greenhouse's apparent margin.
- **Exact fix**: charge owner/worker hours through the same wellbeing seam used by acquisition (`EQUIPMENT_ACQUISITION_OWNER_HOURS` precedent) or create a short work order bound to a worker for each scout/release, keeping the existing cooldown gates.
- **Positive regression scenario**: a scout consumes the published hours and appears in the worker's day.
- **Negative regression scenario**: a duplicate release the same day is still refused without consuming hours.
- **Re-verified**: `scout` and `beneficials` handlers call no worker/owner-hours seam
  (`registry/greenhouse.ts:112-213`); a release does post real cash (`beneficials.ts:172-178`),
  so the defect is unpaid *labour*, not a free action (source-verified).
- **Fix assessment (enhancement pass)**: Valid as written; prefer a short bound work order so the hours are observable, not just deducted.

---

## GH-M4 - No bench/transplant capacity limit in the climate seam

- **Severity**: Medium
- **Location**: `src/farmbench/engine/greenhouse-climate.ts` (no capacity counter); capacity lives in `src/farmbench/engine/transplants.ts`
- **What the prompt claims**: stage 5 requires capacity limits to refuse a transplant count the seam cannot hold.
- **What current source does**: the climate seam has no bench capacity; transplant batches are capped by the separate transplant subsystem, not by the greenhouse.
- **Why it matters**: a single greenhouse can host an unbounded number of transplant batches as far as the climate loop is concerned.
- **Exact fix**: derive a bench capacity from `protectedCoverAcres(field)` and reject new transplant batches in `transplants.ts` when the sum of active batch cells for that field exceeds it, with code `GREENHOUSE_CAPACITY_EXCEEDED`.
- **Positive regression scenario**: over-capacity batch creation is refused with a specific code.
- **Negative regression scenario**: a batch within capacity proceeds unchanged.
- **Re-verified**: the climate seam carries no bench counter (`field-state.ts:57-85`); the
  transplant subsystem caps only per-batch cells (`MAX_TRANSPLANT_CELLS = 20_000`,
  `transplants.ts:174,246-248`), not the number of batches on a field (source-verified).
- **Fix assessment (enhancement pass)**: Valid as written; the cap must sum active batches per field, not per batch.

---

## GH-L1 - Prompt drift: lighting/CO2 and irrigation setpoints do not exist

- **Severity**: Low
- **Location**: `src/farmbench/engine/state/field-state.ts:57` climate fields (`mode`, `setpointC`, `humidityPct`, `targetHumidityPct`, `degreeHours`, `stickyCount`, releases, fault)
- **What the prompt claims**: stage 4 lists temperature, humidity, ventilation, irrigation and lighting/energy setpoints.
- **What current source does**: only mode, temperature and humidity setpoints exist.
- **Why it matters**: the agent's control surface is smaller than the prompt describes; this is prompt drift, not a broken loop.
- **Exact fix**: either add persisted `lightingHours`/`co2Ppm`/`irrigationMmPerNight` fields with validated setters and night consumers, or amend the prompt to the implemented surface.
- **Positive regression scenario**: a lighting setpoint changes the nightly energy factor.
- **Negative regression scenario**: an out-of-range lighting value is refused.
- **Re-verified**: the persisted climate type has mode/setpointC/humidity/targetHumidityPct/
  degreeHours/sticky/releases/fault only (`field-state.ts:57-85`) (source-verified).
- **Fix assessment (enhancement pass)**: Valid as written; amending the prompt is the cheaper option until lighting has a real energy model.

---

## GH-L2 - Engine release helper does not itself require an active crop

- **Severity**: Low
- **Location**: `src/farmbench/engine/greenhouse-climate.ts:571-601` (`releaseGreenhouseBeneficials`)
- **What the prompt claims**: release species must be valid for an active crop (stage 2).
- **What current source does**: the crop and species gates live in the registry handler (`greenhouse.ts:133-156`); the engine helper only checks the seam and the record cap.
- **Why it matters**: a future direct engine caller would bypass the crop gate. No live exploit exists today.
- **Exact fix**: move the crop/species gate into `releaseGreenhouseBeneficials` (or a shared `assertBeneficialTarget`) and have the registry handler call it.
- **Positive regression scenario**: a direct engine call with no crop is refused.
- **Negative regression scenario**: the registry path behaves identically for a valid crop.
- **Re-verified**: `releaseGreenhouseBeneficials` checks only the seam and the active-record cap
  (`greenhouse-climate.ts:571-601`); the crop/species gates remain in the registry
  (`registry/greenhouse.ts:133-156`) (source-verified).
- **Fix assessment (enhancement pass)**: Valid as written; no live exploit today.

## Enhancement pass summary

- GH-H1: Confirmed (High).
- GH-M1: Confirmed (Medium).
- GH-M2: Confirmed (Medium).
- GH-M3: Confirmed (Medium; clarified that the release posts cash, so only labour is free).
- GH-M4: Confirmed (Medium).
- GH-L1: Confirmed (Low).
- GH-L2: Confirmed (Low).
- Counts: confirmed 7 / corrected 0 / invalidated 0 / new 0.
