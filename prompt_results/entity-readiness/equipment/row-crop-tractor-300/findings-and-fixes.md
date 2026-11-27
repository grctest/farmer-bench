# Findings and fixes — row-crop tractor (300 hp)

All findings are formed from current `src/` first (SOURCE-FIRST). Prior audit folders were not used to establish status. Every finding names an exact fix site (`src/farmbench/...:line#symbol`) and gives one positive and one negative regression scenario. No runtime probe was performed, so no finding is labeled runtime-probed.

## Ranking

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | F01, F02 |
| Medium | 6 | F03, F04, F05, F06, F07, F12 |
| Low | 4 | F08, F09, F10, F11 |

---

## F01 (High) — Leased-machine sale/auction gate is dead; lease never stamped on persisted state

**Evidence class:** source-verified.
**What fails:** `list_machine_auction` refuses a listing when `machine.leased === true` (`src/farmbench/tools/registry/machinery-auction.ts:44-50`), and `release_lien` is the advertised recovery, but the `lease_machine` handler only writes `leased: true` into its **returned `data` object** (`src/farmbench/tools/registry/machinery.ts:819-837`); the persisted machine (`:785-811`) has no `leased` or lease-expiry fields even though `MachineState` declares them (`src/farmbench/engine/state/land-state.ts:40-42`). `sell_machine` (`src/farmbench/tools/registry/machinery.ts:517-540`) has no lease gate at all. Nightly lease settlement continues from `lease_payment` scheduled items after the asset is removed (`src/farmbench/engine/finance/obligations-night.ts:335-383`). The advertised "leased kit cannot be auctioned" capability is therefore absent for a leased 300-hp tractor, which behaves as a permanent owned asset (12 × 360,000¢ = 4.32M¢ of rent for a machine that can be disposed of).
**Fix:** in `lease_machine` (`src/farmbench/tools/registry/machinery.ts:785-811`), persist `leased: true`, `leaseExpiryYearIndex: expiryYearIndex`, `leaseExpiryDay: expiryDay` on the machine object; add a lease guard to `sell_machine` (`:517-540`) and to `relist_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:327-346`) returning `LEASED_MACHINE` with `enablingTool: 'end_lease'`/return path, and make `machineryLeaseNight` drop the asset at expiry.
**Positive regression:** lease a `row_crop_tractor_300`, then call `list_machine_auction` and `sell_machine`; both must return `LEASED_MACHINE` and leave the machine and lease schedule intact.
**Negative regression:** a cash-bought `row_crop_tractor_300` must still list, auction and sell normally (no spurious LEASED_MACHINE).

## F02 (High) — Overnight cold exposure bypasses the canonical condition/resale write site and inflates NAV

**Evidence class:** source-verified (arithmetic derived from current code).
**What fails:** `applyMachineColdExposure` (`src/farmbench/engine/machinery-system.ts:1064-1136`, write at `:1107-1118`) sets `condition` and then `resaleValueCents = fullConditionValueCents(machine) * condition / 100` directly, instead of routing through `withRecomputedResale` (`src/farmbench/engine/machinery.ts:286-298`), which is documented as the single canonical condition-write site. That bypass omits `realisticResaleValueCents`'s hours/age depreciation and 25% used-sale haircut (`src/farmbench/engine/machinery.ts:305-315`; `src/farmbench/engine/transaction-friction.ts:127-142`). For a new 300-hp tractor (16,000,000¢ full basis, 0 h): one 8-point cold loss writes 14,720,000¢ resale where the canonical basis is 11,040,000¢ — a 3,680,000¢ NAV overstatement (`scoreFarmRun` reads `machine.resaleValueCents` at `src/farmbench/engine/scoring.ts:461-462`). Invariants only check non-negativity (`src/farmbench/engine/state/invariants.ts:896-903`), so the drift survives the tick.
**Fix:** import `withRecomputedResale` in `machinery-system.ts` and replace the manual write with `withRecomputedResale(machine, condition)` at `:1107-1118`, keeping `coldStartRiskPct` and exposure stamps.
**Positive regression:** on a freezing night with summer diesel and an unlaid 300-hp tractor, `resaleValueCents === realisticResaleValueCents(machine, condition)` after the tick and NAV drops by the haircut; `assertStateInvariants` passes.
**Negative regression:** a laid-up tractor, or a non-freezing night, leaves condition, resale and NAV byte-identical.

## F03 (Medium) — Overdue planter calibration changes only a notice, not a persisted crop outcome

**Evidence class:** source-verified.
**What fails:** `applyCalibrationConsequences` (`src/farmbench/engine/machinery-system.ts:620-716`) posts a real cash debit for overdue sprayer using `sprayerOverapplyPct` and `overlapWastePct` (`:645-688`), but for overdue planter it only computes `planterSeedErrorPct(true)` and `unevenEmergencePenaltyPct(errorPct)` and embeds them in a `PLANTER_UNCALIBRATED` notice message (`:690-701`). No field stand, lot, cash or yield state changes. The `// @intentional-unwired` header on `src/farmbench/engine/calibration.ts:2` is also stale (see F09). The prompt's stage-4 requirement that an overdue paired implement change a persisted outcome is therefore unmet for planter/tyres (tyres only change fuel uplift, which is real).
**Fix:** in `applyCalibrationConsequences` (`:690-701`), apply `unevenEmergencePenaltyPct(errorPct)` to the worked field's persisted `cropStand` (or post a bounded `crop_protection`/cash emergence-loss entry via `applyEffects`, mirroring the sprayer branch), stamping the order so it applies once per tick.
**Positive regression:** with an overdue `planter` debit, an active `plant` order on the 300-hp tractor reduces persisted stand/outcome by the published penalty and emits the notice.
**Negative regression:** after `calibrate_equipment({kind:'planter'})`, the same plant order leaves stand/outcome unchanged.

## F04 (Medium) — Attach/header switch hours are reported but never charged to work time

**Evidence class:** source-verified.
**What fails:** `checkMachineConfigure` returns `switchHours` (0.5 h attach, 1 h header) and `switchKm` at 8 kph (`src/farmbench/engine/machinery.ts:431-436,514-523`). Both handlers stamp only `switchKm` onto `totalDistanceKm`/`remainingDistanceKm` (`src/farmbench/tools/registry/machinery-configure.ts:366-390`; `src/farmbench/tools/registry-work-order-activation.ts:642-654`). `advanceWorkOrder` recomputes `remainingDistanceKm` from `totalDistanceKm × (1-progressPct/100)` and derives progress from `hours × areaRateAcH`, never from distance (`src/farmbench/engine/scheduler/work-orders.ts:832-861,940-956`). So the advertised field-edge setup time consumes no engine hours, no productive time and no fuel; only a cosmetic distance figure grows.
**Fix:** persist `setupHours` on the work order in both handlers and have `runScheduler` (`src/farmbench/engine/scheduler/index.ts:587-620`) deduct `setupHours` once from the first `productiveHours` (and include it in `lastProgressHours` so wear/fuel accrue) before progress is computed.
**Positive regression:** switching a header on a bound order delays first-period progress by exactly 1 h and adds 8 km; wear/fuel burn one extra hour.
**Negative regression:** a no-switch activation has `setupHours = 0` and unchanged progress, wear and fuel.

## F05 (Medium) — Auto-dispatch skips the tractor/implement power gate

**Evidence class:** source-verified.
**What fails:** the shared gate `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:68-219`) checks condition, delivery, catalog-wide capability presence, and harvest header crop scope, but never compares a tractor's `power_hp` to an implement's `required_power_hp`. The power comparison lives only in `checkMachineConfigure` (`src/farmbench/engine/machinery.ts:463-524`) and is reached on activation only when the caller supplies an explicit `attachmentId` (`src/farmbench/tools/registry-work-order-activation.ts:752-869`). Scheduler auto-dispatch uses `machineCapabilityVerdict` (`src/farmbench/engine/scheduler/index.ts:698-710,994`), so a T3 implement work order can bind to any serviceable machine (e.g. the 75-hp utility tractor) and complete; a T1/T2 implement on the 300-hp tractor is also accepted with no mismatch warning.
**Fix:** in `machineCapabilityVerdict`, resolve the effective attachment from `order.configuredAttachmentId ?? machine.attachmentId ?? machine.configure?.attachmentId` and call `checkMachineConfigure` with catalog power/required power; return `IMPLEMENT_INCOMPATIBLE` on failure. Validate `configuredAttachmentId` in `activate_work_order` even when no new `attachmentId` argument is passed.
**Positive regression:** a T3 (≥250 hp) implement order refuses a 75-hp tractor and binds to the acquired 300-hp tractor; caller-supplied labels cannot override.
**Negative regression:** the 300-hp tractor binds a T3 implement without an explicit attachment argument when already configured to it.

## F06 (Medium) — 500 km service interval is a dead constant

**Evidence class:** source-verified.
**What fails:** the prompt expects service at 100 engine-hours **or 500 km**. `MACHINE_SERVICE_DISTANCE_KM = 500` (`src/farmbench/engine/machinery.ts:338`) has no callers. `machineServiceOverdue` (`:406-408`) checks hours only, and `machineHoursUntilService` (`:156-163`) is hours only. The odometer is accumulated only under `realism_v1` (`src/farmbench/engine/machinery-system.ts:973-988`; `src/farmbench/engine/machinery.ts:1375-1390`), and no `lastServiceOdometerKm` is stamped by `runScheduledMaintenance` (`:1139-1235`).
**Fix:** extend `machineServiceOverdue` to compare `odometerKm - (lastServiceOdometerKm ?? 0) >= MACHINE_SERVICE_DISTANCE_KM` when the seam exists; stamp `lastServiceOdometerKm` in `runScheduledMaintenance`; surface the distance-based due reason in `get_machinery_status` and `observe-alerts.ts:717-720`.
**Positive regression:** in `realism_v1`, a tractor 500 km past its last service is flagged due even with hours below 100; `schedule_maintenance` clears both counters.
**Negative regression:** a tractor under both thresholds stays not-due; `standard` runs (no odometer) remain byte-identical.

## F07 (Medium) — Machine notices are passive and can be truncated before the agent sees the enabling tool

**Evidence class:** source-verified.
**What fails:** `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:1495-1520`) maps `MACHINE_BREAKDOWN → repair_machine` but the machinery system never emits that code; it emits `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `MACHINE_DELIVERED`, `MACHINE_LAID_UP` and `REPAIR_COMPLETED` (`src/farmbench/engine/machinery-system.ts:843-952,1042-1055,1124-1135`), none of which are in the map. Unmapped notices get no `enablingTool` and are classified passive, dropped first under the notice cap (`src/farmbench/engine/observe-views.ts:2215-2237`). The dead `MACHINE_BREAKDOWN` mapping is masked by a separate work-order alert that does name `repair_machine` (`src/farmbench/engine/observe-views.ts:2069-2107`), but the tank-dry pause reason (`'machine refuel — tank dry'`, `machinery-system.ts:284`) has no alert branch.
**Fix:** add `FUEL_RESERVE_LOW: 'refuel'`, `FUEL_GELLING_RISK: 'refuel'`, `MACHINE_COLD_EXPOSURE: 'lay_up_machine'`, `MACHINE_DELIVERED: 'activate_work_order'` to `NOTICE_TOOL_BY_CODE`; add a `machine refuel` branch beside the breakdown branch in `observe-views.ts:2069-2107`. Optionally emit a real `MACHINE_BREAKDOWN` notice at `machinery-system.ts:229-247` and remove the dead mapping if unused.
**Positive regression:** a low-tank tractor yields an observation notice carrying `enablingTool: 'refuel'`, and a tank-dry paused order names `refuel` then `activate_work_order`, even when notice volume hits the cap.
**Negative regression:** unrelated notices keep their current code/text and ordering.

## F12 (Medium) — Yard-repair skill gate is bypassed by the default owner

**Evidence class:** source-verified.
**What fails:** `repair_machine` checks `skill >= 0.5` only for a **named** worker and only when `vendor === 'yard'` (`src/farmbench/tools/registry/machinery-repair.ts:94-116`). With no `workerId`, `labourWorkerId` silently becomes `W-owner` (`:202`) and no skill/fatigue/employment check runs, yet the 4 crew-hours and half-price yard rate are still applied (`:203-216,193-196`). The prompt expects a worker of skill ≥ 0.5 for yard repair.
**Fix:** when `vendor === 'yard'`, require an explicit employed, available worker with skill ≥ 0.5; reject with `NO_OPERATOR`/`INSUFFICIENT_SKILL` naming `hire_worker` otherwise, or apply a published owner-skill constant through the same gate.
**Positive regression:** yard repair of the 300-hp tractor without a skilled hand returns `NO_OPERATOR` and leaves cash/parts/condition unchanged.
**Negative regression:** yard repair with a skilled, employed hand still consumes the spare-parts lot, 4 crew-hours and half the cash quote.

## F08 (Low) — Unwired v6 fuel observation reads fields that do not exist

**Evidence class:** source-verified.
**What fails:** `v6ObservationViews` builds a fuel view from `machine.fuelL`/`machine.reserveL` and a state-level `yardDieselL` (`src/farmbench/engine/observe.ts:127-146`) that are not real state fields; real fields are `fuelTankL` and the `FUEL_TANK_RESERVE_L` constant. The view is never projected into `buildObservation` (only `v6.forecast` is used at `:1808`), so it is a dead helper, not a loop.
**Fix:** delete the dead helper or re-derive it from `machine.fuelTankL` and `FUEL_TANK_RESERVE_L` and include it in `buildObservation` as a machine fuel readout.
**Positive regression:** the observation reports usable litres above the 5 L reserve for the 300-hp tractor after refuel.
**Negative regression:** removing the helper leaves no change to existing observation keys or hashes.

## F09 (Low) — Stale `@intentional-unwired` marker on calibration helpers

**Evidence class:** source-verified.
**What fails:** `src/farmbench/engine/calibration.ts:2` says calibration helpers are "used by report/test consumers only, never a live tick", but `machinery-system.ts:4-10,297,464-490,620-716` imports and uses them in live tick paths. The comment misleads future audits and maintainers.
**Fix:** remove or rewrite the marker at `src/farmbench/engine/calibration.ts:2` to state that debits are applied by `createMachinerySystem`.
**Positive regression:** documentation grep no longer labels a live helper unwired.
**Negative regression:** no runtime behavior changes.

## F10 (Low) — Breakdown branch hardcodes warm-season wear factor

**Evidence class:** source-verified.
**What fails:** the normal path uses `wearFactor = freezing ? COLD_WEAR_MULTIPLIER(2) : 0.5` (`src/farmbench/engine/machinery-system.ts:218,249`), but the breakdown branch applies `applyMachineWear(machine, { hours, wearFactor: 2, weather })` unconditionally (`:232`). A warm-season breakdown therefore wears at 4× the published warm rate before the weather multiplier.
**Fix:** use the already-computed `wearFactor` (optionally plus a documented breakdown-damage constant) at `machinery-system.ts:232`.
**Positive regression:** a warm-season breakdown applies the published warm wear factor; a cold-season breakdown still applies 2.
**Negative regression:** no-breakdown ticks are unchanged.

## F11 (Low) — Caller-supplied `machineId` can reuse a sold machine's ID

**Evidence class:** source-verified.
**What fails:** `buy_machine`/`lease_machine` accept `machineId` from the agent and reject only collisions with **currently owned** machines (`src/farmbench/tools/registry/machinery.ts:356-363,726-733`); generated IDs use `nextSequenceNumber` (`:82-90`), but caller-supplied IDs bypass it. A sold `row_crop_tractor_300` ID can be reused, breaking historical ID identity in journals/exports.
**Fix:** reject caller-supplied `machineId` (or validate against a persistent issued-ID set) at the two handlers, leaving `nextMachineId` as the sole authority.
**Positive regression:** buying a second tractor always issues a fresh `M-n` ID.
**Negative regression:** an order that legitimately supplies a new unique ID still succeeds (if the feature is retained).

---

## Not findings (verified as wired)

- Catalog identity, prices, 21-day lead, used mint condition and starting-fleet omission: `src/farmbench/catalog/data/equipment.json:59-84,881-893`; parse/validate at `src/farmbench/catalog/equipment.ts:164-221`.
- Registry uniqueness, provider visibility, schema projection, dispatcher phase/availability/schema gates and idempotency: `src/farmbench/tools/registry.ts:380-441,498-522,586-620`; `src/farmbench/runner/dispatcher.ts:881-1179,1385-1528`; `src/farmbench/runner/tool-validation.ts:39-71`.
- Wear formula, weather multipliers, grounding, fuel burn/reserve, breakdown hazard cap and service cost: `src/farmbench/engine/machinery.ts:95-118,175-211,318-324,813-932,971-995`.
- Night machinery pass (wear, breakdown, pause, repairs, delivery, lay-up, cold exposure, scheduled maintenance): `src/farmbench/engine/machinery-system.ts:144-376,493-533,843-860,990-1057,1064-1136,1139-1235`.
- Ledger balanced postings, cash reconciliation, NAV machinery bucket and invariant hub: `src/farmbench/engine/ledger.ts:132-245`; `src/farmbench/engine/effects.ts:136`; `src/farmbench/engine/scoring.ts:461-462,656-686`; `src/farmbench/engine/state/invariants.ts:89-151,789-844`.
