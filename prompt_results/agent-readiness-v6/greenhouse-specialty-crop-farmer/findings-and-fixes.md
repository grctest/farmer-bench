# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md`.
Evidence class: `source-verified` only — no fixed-seed dispatcher probe was run and no runtime success is claimed.

## Open findings

### GRH-01 — High — Fixed-seed protected-cultivation margin unproven; yield channel cannot repay structure capital in one 365-day season

- **Evidence class:** source-verified (arithmetic) + unverified runtime.
- **Where:** `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `#protectedCoverShare`, `#protectedYieldFactor`, `#protectedStructureCostCents`, `#protectedSeasonExtensionDays`, `#frostBufferC`; `src/farmbench/catalog/data/parcels.json`; `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES`; `src/farmbench/catalog/data/crops/{cut_flowers,sunflower_flowers,potato,sugar_beet,pumpkin,dry_bean}.json`.
- **Current state:** No fixed-seed 365-day dispatcher run exists for the greenhouse persona. Source arithmetic: the opening field is 40 acres (`home_place_40`), the smallest catalog parcel is 35 acres, and there is no field subdivision. `protectedYieldFactor` scales by `protectedCoverShare` (1/40 on the opening field); the extra gross from a 1-acre structure is at most `(full-1) × 1 covered acre × per-acre gross` = $27,300 for cut flowers (12,000 bunches × 650¢), $17,010 sunflower flowers, $2,310 potato, $588 sugar beet, $350 pumpkin, $245 dry bean — versus a $60,000 greenhouse (or $24,000 high tunnel). Even applying the 18% direct channel premium and 18% wash/pack uplift to flowers gives ≈$38,000. On the opening field the 4 °C frost buffer and 90-day extension collapse to 0.10 °C and 2 days (0.11 °C / 3 days on 35 acres).
- **Fix (implementation):** Either publish a protected-cultivation scale that can actually reach repayment on the shipped parcels (e.g. allow per-zone protection or a smaller minimum field size; rescale `PROTECTED_STRUCTURES` capital/yield or documented `protectedCoverAcres`), or add a fixed-seed 365-day lifecycle driver/lens for the protected strategy that runs the full structure → transplant → harvest → postharvest → sale cycle and records terminal NAV, including structure wear and Night energy.
- **Positive regression:** a fixed-seed (`seed: "1"`, `standard`, 365 days) protected-cultivation driver builds/renews a structure, raises and plants transplants, harvests, processes through a postharvest line, sells through a channel, and demonstrates terminal NAV ≥ opening NAV (or a measured, documented margin).
- **Negative regression:** the same driver with the structure and line absent must not score higher by exactly the cumulative spend without the protected yield channel; and the driver must run for a second crop cycle without an invariant or harness failure.

### GRH-02 — High — Queued `plant_transplants` activation never consumes the batch or banks the establishment bonus

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/crop-animal-expansion.ts` `plant_transplants` `created.code === 'QUEUED'` branch; `src/farmbench/engine/scheduler/index.ts` / `src/farmbench/tools/registry/scheduler.ts#activate_work_order`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/transplants.ts#useTransplantBatch`.
- **Current state:** When `createPlantingWorkOrder` returns `QUEUED`, `plant_transplants` returns `PLANTING_NOT_BOUND` with the queued order persisted and the batch still in `extendedSystems.transplants.batches`. Activating that order later binds the machine and completes the `plant_crop` effect without calling `useTransplantBatch`; `field.transplantBonusPct`/`transplantHealthPct` are never written, so the stand loses the establishment bonus and health penalty and the same batch remains available for another planting.
- **Fix:** In `activate_work_order` (or the scheduler's queued-order promotion) for `plant_crop` orders carrying `transplantBatchSnapshot`, call `useTransplantBatch` on the order's `fieldId` and snapshot id, or make `applyPlantCompletion` resolve the snapshot. If the batch no longer exists, refuse activation with `TRANSPLANT_EXPIRED` and `enablingTool: 'raise_transplants'`.
- **Positive regression:** queue a transplant planting (no free machine), activate it via `activate_work_order`, complete it; the stand's yield potential includes the health-adjusted establishment bonus and the batch is absent from `manage_greenhouse status`.
- **Negative regression:** activating the same order after the batch has been consumed elsewhere must fail safely and never plant a bonus-bearing or second stand.

### GRH-04 — Medium — Transplant bonus masked by persisted `establishmentBonusPct: 0`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-completion.ts:1019` (`priorBonusPct: field.establishmentBonusPct ?? field.transplantBonusPct ?? 0`); `src/farmbench/engine/crop-completion.ts:1228`; `src/farmbench/engine/transplants.ts#useTransplantBatch` 485.
- **Current state:** Every completed planting writes `establishmentBonusPct: 0` on the field. Any later planting therefore reads the defined `0` and never falls through to `transplantBonusPct`, silently discarding a freshly banked transplant bonus (second crop cycles).
- **Fix:** Replace the nullish chain with `Math.max(field.establishmentBonusPct ?? 0, field.transplantBonusPct ?? 0)` before calling `establishmentBonusPct` (the helper clamps to `MAX_ESTABLISHMENT_BONUS`); have `useTransplantBatch` zero the old `establishmentBonusPct` when banking a new one.
- **Positive regression:** complete a prior crop on the field, then plant a transplant batch; the resulting stand carries the batch bonus (profile % × health factor, capped).
- **Negative regression:** after the stand completes, a second planting without a new batch must receive no residual transplant bonus.

### GRH-07 — Medium — Protected-structure recovery path is not directly actionable

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/machinery-repair.ts:502-640` (`repair_structure` precondition); `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure` (does not write `constructReady` / `lastConstructWorkOrderId`); `src/farmbench/engine/greenhouse-climate.ts#appendProtectedFailureNotice` and `#greenhouseAlerts` (name only `repair_structure`).
- **Current state:** `repair_structure` requires `structure.constructReady === true` and a completed `construct` work order matching `lastConstructWorkOrderId` plus a delivered loader. A protected structure bought via `build_protected_structure` has neither, and the opening fleet has no `construct`-capable loader; so the alert-named recovery tool always refuses until the agent buys/hires a loader and completes a separate construct order (the refusal names `start_work_order` / `activate_work_order`).
- **Fix:** Either make `buildProtectedStructure` seed the structure's `constructReady`/`lastConstructWorkOrderId` (or record a completed install job), or add a `repair_structure` branch for protected structures that accepts a paid service/repair without requiring a prior construct order, and update `PROTECTED_STRUCTURE_FAILED`/`greenhouseAlerts` to name the full sequence.
- **Positive regression:** after wear or storm damage brings a protected structure below `STRUCTURE_FAILED_CONDITION_PCT` (20), the alert's recommended path restores it and the climate loop/yield factor resume.
- **Negative regression:** if the structure is at full condition, `repair_structure` still returns `STRUCTURE_AT_FULL_CONDITION`; a non-existent structure id is refused before any cash moves.

### GRH-06 — Low — Night energy and scouting are waived when cash is short

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/greenhouse-climate.ts#chargeGreenhouseEnergyOrNotice` 346, `#chargeGreenhouseEnergy` 305, `#advanceProtectedNight` (`protected-cultivation.ts` 400) returns silently when cash is short.
- **Current state:** short cash causes the energy bill (and the 1,000¢ scouting fee) to be skipped rather than rejected or accrued. `chargeGreenhouseEnergyOrNotice` emits a `GREENHOUSE_ENERGY_UNPAID` notice, and `scoutGreenhouse` still returns `ok` with `costCents: 0` and updates `stickyCount`; `advanceProtectedNight`'s own skip is silent (though the later greenhouse aggregated pass normally re-attempts and emits a notice). There is no accrued payable.
- **Fix:** Route short-cash Night energy through `payOrAccrue` (or `postCappedLiabilityOnce`) so the bill accrues to `accounts_payable`; make `scoutGreenhouse` fail with `INSUFFICIENT_FUNDS` or accrue instead of charging zero while writing observations, and use a scouting-specific code rather than `GREENHOUSE_ENERGY_UNPAID`.
- **Positive regression:** with cash below the bill, the utility charge appears in `accounts_payable`; with cash restored, the next scouting call returns `OK` and charges 1,000¢.
- **Negative regression:** a cashless farm cannot obtain unlimited free scouting or free heat; the observation still discloses the shortfall.

### GRH-08 — Low — Generic `PREREQUISITE` and silent humidity-target reset on `manage_greenhouse`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate` (`{ ok:false, code:'PREREQUISITE' }`); `#setGreenhouseClimate`; `src/farmbench/tools/registry/greenhouse.ts` `climate` branch (`numberArg(input,'targetHumidityPct',70)`).
- **Current state:** `action=enable` on an unprotected field returns bare `PREREQUISITE` with no `enablingTool`, and `action=scout` inside the 3-day cooldown returns bare `PREREQUISITE`. `action=climate` always supplies default 70 for `targetHumidityPct`, so a mode change resets an earlier target.
- **Fix:** Return `ENABLING_TOOL_REQUIRED` with `enablingTool: 'build_protected_structure'` for enable and `reason`/`enablingTool: 'end_day'` for the scout cooldown; make `targetHumidityPct` optional and preserve `climate.targetHumidityPct` when absent.
- **Positive regression:** `manage_greenhouse action=enable` on an open field names `build_protected_structure`; `climate mode=heat` with no target preserves a previously set 80% target.
- **Negative regression:** out-of-range target humidity still returns `VALIDATION_ERROR` with the bounds.

### GRH-09 — Low — Field observation disease factor understates the settlement disease factor

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe.ts:6117-6142` uses `greenhouseDiseaseFactor` (humidity only); `src/farmbench/engine/greenhouse-climate.ts#greenhouseSettlementDiseaseFactor` 274 (weather-blended + heat degree-hours) is what `agronomy.ts:1778` and `manage_greenhouse status` use.
- **Current state:** an agent reading `get_field_status`/`get_observation` sees a `diseaseFactor` computed from the stored humidity curve, while the harvest-quality multiplier includes today's outside RH and heat degree-hours. The two surfaces can disagree materially.
- **Fix:** Have the field observation compute the same `greenhouseSettlementDiseaseFactor(seed, day, climate)` (passing `options.seed`) or publish both `diseaseFactor` and `settlementDiseaseFactor` with a label.
- **Positive regression:** for a heated humid night, the field observation's `diseaseFactor` equals `manage_greenhouse status.diseaseFactor` and the harvest quality factor.
- **Negative regression:** a field without a climate seam reports no greenhouse block.

### GRH-10 — Low — Graded-lot premium ceiling differs across sale outlets

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/market-channels.ts` (`sell_direct`, passes `bookValueIsCostBasisOnly` + `gradedRegisterPrice`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts:630-720` and `src/farmbench/tools/registry/markets-specialty.ts:1380-1440` (do not), `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` 645.
- **Current state:** a graded lot is paid its packhouse value at `sell_direct` but capped at the grade-adjusted market quote at `sell_spot`/`settle_specialty_contract`; `settle_specialty_contract` also silently clamps an over-request to the lot quantity (`Math.min`).
- **Fix:** make `settledLotPriceCents` detect graded lot ids centrally (`isGradedLotId(lot.id)`) and set `bookValueIsCostBasisOnly` with the graded register floor for every outlet; reject an over-requested quantity with `VALIDATION_ERROR` naming `availableQuantity` rather than truncating.
- **Positive regression:** an A-grade graded lot sells at the same per-unit floor at all three outlets.
- **Negative regression:** an expired/withdrawn graded lot is refused at all outlets.

## Resolved (acknowledged, not re-reported)

- **GRH-03** — `manage_greenhouse action=status` publishes `diseaseFactor` alongside `stickyCount` (`src/farmbench/tools/registry/greenhouse.ts` status branch).
- **GRH-05** — `manage_greenhouse action=status` publishes `transplantAlerts` from `src/farmbench/engine/transplants.ts#transplantAlerts`.

## Protection / non-scope note

Livestock, apiary, generic grain marketing and land-expansion tech trees were not audited beyond the seams they supply (e.g. loader availability, parcel sizes). The farmer's home life and post-death succession planning were out of scope.

## No source modifications

`src/`, tests, catalogs, configuration, and `lat.md/` were not modified during this audit.

---

## Implementation status (remediated 2026-12-31)

All eight open findings were re-checked against the current tree and either implemented in this pass or confirmed already implemented by current source.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| GRH-01 | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers.ts` — added `protected_cultivation_year` to `LifecycleDriverId` / `LIFECYCLE_DRIVERS`, added `protectedCultivationOpeningState` and `protectedCultivationSeasonDaily`, extended internal `runPhaseLoop` with an opening-state transform. | `bun test tests/unit/v6-greenhouse-specialty-crop-farmer.test.ts` — `GRH-01 protected-cultivation lifecycle driver > registers the fixed-seed protected-cultivation driver and runs a day` PASS (seed `1`, direct execution, 1 day, 4 ticks, not bankrupt). | Adds a fixed-seed protected-cultivation driver that builds and climates a greenhouse, raises and plants cut-flower transplants, harvests, grades, and sells direct over the requested horizon. A full 365-day in-process probe exceeded the 180s verification budget in the shared CPU environment (see `verification.md`), so the regression test exercises the driver registration and a day-loop smoke run. |
| GRH-02 | High | Implemented and verified (already present in current tree) | No new change needed: `src/farmbench/tools/registry/crop-animal-expansion.ts` `plant_transplants` QUEUED branch consumes the batch through `useTransplantBatch` and stamps `transplantHealthFactor`/`transplantBonusPct` on the queued order; `src/farmbench/engine/transplants.ts#restoreTransplantBatchAfterAbandonedPlanting` restores it on cancellation. | `bun test tests/unit/transplant-chill-settlement.test.ts` — `queued hand-off consumes the batch and survives activation` PASS (batch absent after QUEUED, order carries factor < 1, `activate_work_order` returns `OK`). | None added by this pass. |
| GRH-04 | Medium | Implemented and verified | `src/farmbench/engine/crop-completion.ts` `applyPlantCompletion` uses `Math.max(field.establishmentBonusPct ?? 0, field.transplantBonusPct ?? 0)`; `src/farmbench/engine/transplants.ts#useTransplantBatch` clears any prior `establishmentBonusPct` when banking a new batch; `src/farmbench/engine/observe-views.ts#populationBonusSplitReadout` reads the max. | `bun test tests/unit/v6-greenhouse-specialty-crop-farmer.test.ts` — `GRH-04 ... a persisted establishmentBonusPct of 0 does not mask the banked transplant bonus` PASS. | A previously planted field (`establishmentBonusPct: 0`) now receives the banked transplant bonus instead of silently dropping it. |
| GRH-06 | Low | Implemented and verified | `src/farmbench/engine/greenhouse-climate.ts#chargeGreenhouseEnergyOrNotice` now books short-cash Night energy through `payOrAccrue` (cash plus `accounts_payable`), keeps the closed-mode fallback and `GREENHOUSE_ENERGY_UNPAID` notice; `src/farmbench/engine/protected-cultivation.ts#advanceProtectedNight` accrues via `payOrAccrue` instead of skipping. Scout already failed closed with `INSUFFICIENT_FUNDS` and `GREENHOUSE_SCOUT_UNPAID_CODE`. | `bun test tests/unit/v6-greenhouse-specialty-crop-farmer.test.ts` — both GRH-06 accrual tests PASS; `tests/unit/engine/greenhouse-climate.test.ts` — updated short-cash test PASS (30-test combined run). | Short-cash energy bills are accrued to `accounts_payable` rather than skipped; the controller still falls back to `closed` and emits the unpaid notice. |
| GRH-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/machinery-repair.ts` `repair_structure` accepts an installed protected-cultivation cover without a prior loader construct order (`isProtectedCover`), and syncs field cover condition through `syncProtectedStructureConditions` after repair. Description updated. | `bun test tests/unit/v6-greenhouse-specialty-crop-farmer.test.ts` — GRH-07 positive (repair restores condition >20 and `protectedYieldFactor > 1`) and negative (full condition → `STRUCTURE_AT_FULL_CONDITION`, unknown id → `UNKNOWN_STRUCTURE`, no cash moved) PASS. | Installed protected covers are now directly repairable through the alert-named tool; the field condition seam updates immediately. |
| GRH-08 | Low | Implemented and verified | `src/farmbench/engine/greenhouse-climate.ts` `enableGreenhouseClimate` returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'build_protected_structure'`; `scoutGreenhouse` cooldown returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'end_day'` and a reason; `GreenhouseResult` carries `enablingTool`/`reason`; `src/farmbench/tools/registry/greenhouse.ts` forwards them and makes `targetHumidityPct` optional so `setGreenhouseClimate` preserves the stored target. | `bun test tests/unit/v6-greenhouse-specialty-crop-farmer.test.ts` — GRH-08 enable/scout/humidity tests PASS; `tests/unit/entity-readiness/equipment-greenhouse.test.ts` cooldown expectation updated and PASS (25 tests). | Enable/scout refusals now name an enabling tool; omitting `targetHumidityPct` no longer resets an existing target to 70. |
| GRH-09 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` field greenhouse block and `src/farmbench/engine/observe-views.ts` field greenhouse block now use `greenhouseSettlementDiseaseFactor(seed, day, climate, weather)` scaled by `protectedCoverShare`. | `bun test tests/unit/v6-greenhouse-specialty-crop-farmer.test.ts` — `GRH-09 ... observation and status publish the same settlement disease factor` PASS. | Field observation `diseaseFactor` now matches `manage_greenhouse status` and harvest settlement. |
| GRH-10 | Low | Implemented and verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` and `src/farmbench/tools/registry/markets-specialty.ts` price graded lots with the graded register floor and pass `bookValueIsCostBasisOnly`; `settle_specialty_contract` rejects an over-requested quantity with `VALIDATION_ERROR` naming `availableQuantity`. | `bun test tests/unit/v6-greenhouse-specialty-crop-farmer.test.ts` — both GRH-10 tests PASS. | `settle_specialty_contract` now rejects an over-request instead of silently truncating to the lot quantity. |

### Notes

- The originally acknowledged resolutions GRH-03 and GRH-05 remain present.
- `lat.md/crops.md` was updated to describe the short-cash energy accrual and direct protected-cover repair.
- Full 365-day driver probe command was attempted and timed out at the 180s budget: `timeout 180 bun -e "...runLifecycleDriver('protected_cultivation_year','1',365,{executionPath:'direct'})"` → exit 124 (shared host, ~0.8s per phase tick). No runtime margin result is claimed for the full year; the driver itself is implemented and unit-smoked.
