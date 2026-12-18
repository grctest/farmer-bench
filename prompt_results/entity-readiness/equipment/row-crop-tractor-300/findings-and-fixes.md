# Findings and fixes — `row_crop_tractor_300`

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired positive/negative regression scenario. All findings are **source-verified** (current `src/` derived arithmetic); none is runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| RT3-USED-NAV | Medium | Open | Used purchase mints NAV far below its 8,400,000¢ price |
| RT3-SPEED-SCOPE | Low | Open | 30 kph catalog rating governs switch travel only, not field pace |
| RT3-OVERPOWER-NO-WARN | Low | Open | Lower-tier implement binds to the 300 hp tractor without an over-power warning |

## RT3-USED-NAV — Used purchase mints NAV far below its price

**Severity:** Medium · **Status:** Open · **Evidence class:** source-verified

**Claim.** The `buy_machine` handler mints a used `row_crop_tractor_300` at `condition = USED_MACHINE_CONDITION` (58), `engineHours = 2000`, `fullConditionValueCents = purchase_price_cents` (16,000,000¢), and `resaleValueCents = realisticResaleValueCents(...)` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, buy branch near lines 1162–1196). The engine then values that unit as:

- `resaleValueAtCondition` = 16,000,000 × 0.58 = 9,280,000¢ (`machinery.ts#resaleValueAtCondition`);
- `appraisalResaleCents` wear = min(0.6, 2000/5000) = 0.40, aging = min(0.4, floor(2000/1000) × 0.05) = 0.10 → 9,280,000 × 0.50 = 4,640,000¢;
- retained haircut 0.25 → 4,640,000 × 0.75 = **≈3,480,000¢** (`transaction-friction.ts#appraisalResaleCents`, `machinery.ts#USED_MACHINE_SALE_HAIRCUT_PCT`).

So the agent pays 8,400,000¢ and immediately books a machinery asset worth ≈3,480,000¢ — about **4,920,000¢ (≈59%) of NAV vanishes at purchase**. `scoring.ts#computeDetailedNav` sums `machine.resaleValueCents` (line ~780), so the loss is real to the score, while the same haircut applies again at `sell_machine`/auction (`machinery.ts#machineSaleQuoteCents`). This is economically materially misleading and the used price is not reconciled with the published resale authority.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (and/or the used-unit mint in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` buy branch, lines 1162–1196): make the used-unit minted `resaleValueCents` reconcile to the catalog `used_price_cents` on day 0, or publish the condition/hours/haircut basis used to derive the used price so the two authorities are consistent. Do not change the shared `appraisalResaleCents` haircut for opening-fleet machines without a golden/reference review.

**Regression scenarios.**
- Positive: buy a used `row_crop_tractor_300` at 8,400,000¢ and immediately `sell_machine`; the opening NAV delta equals (sale quote − price paid) exactly once, with no unexplained ~59% step, and a new-vs-used NAV comparison shows only the published discount.
- Negative: a used purchase followed by immediate sale must not realize materially less than the minted NAV basis, and a second sale or a repeated buy cannot double-post the haircut or mint cash.

## RT3-SPEED-SCOPE — Catalog rating governs switch travel only

**Severity:** Low · **Status:** Open · **Evidence class:** source-verified

**Claim.** The catalog `working_speed_kph` (30 for this tractor) is read by `machinery.ts#travelSpeedKphFor`, which `configure_machine` passes as `switchTravelKmh` into `checkMachineConfigure` to compute field-edge switch distance (`machinery-configure.ts#configureMachineToolEntry`, near line 360; `machinery.ts#checkMachineConfigure`, lines 959–974). Field-work pace comes from implement geometry/area rate in `physics.ts#planOperation`, not from the 30 kph rating. The advertised "30 kph" does not set field throughput for the tractor; it only affects the attach/header switch trip.

**Fix.** `src/farmbench/engine/machinery.ts#travelSpeedKphFor`: document that the catalog speed is a switch-travel authority only (or, if field pace should use it, thread it into `physics.ts#planOperation` through the live catalog seam rather than a caller label). This is a scope/documentation fix, not a wiring fix.

**Regression scenarios.**
- Positive: a higher catalog speed reaches the field sooner on a switch but does not till/plant faster.
- Negative: two machines with identical implements and different catalog speeds produce identical field-work hours.

## RT3-OVERPOWER-NO-WARN — No warning when a low-tier implement binds to the 300 hp tractor

**Severity:** Low · **Status:** Open · **Evidence class:** source-verified

**Claim.** `checkMachineConfigure` (`machinery.ts`, lines 913–927) and `machineCapabilityVerdict` (`scheduler/machine-capability.ts`, lines 781–798) refuse an implement whose `required_power_hp` exceeds the power unit's hp, but neither emits any advisory when a 75 hp or 150 hp implement is bound to the 300 hp tractor. A T1/T2 implement is therefore silently accepted, wasting the tractor's power tier with no persisted or observable warning. (Searches for `overpower`/`waste`/`surplus` in `machine-capability.ts` return no matches.)

**Fix.** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` and `src/farmbench/engine/machinery.ts#checkMachineConfigure`: add a bounded `advisory` field when `powerHp > requiredPowerHp` by a published margin, and surface it through `configure_machine` result data and `get_machinery_status`/observation; keep it advisory (never a refusal).

**Regression scenarios.**
- Positive: configuring a 150 hp `planter_16row` on the 300 hp tractor succeeds and returns an over-power advisory with the published thresholds.
- Negative: configuring the 200 hp `beet_defoliator_lifter` on a 75/150 hp tractor still hard-fails with `IMPLEMENT_INCOMPATIBLE` and consumes no hours or cash.

## Resolved since prior audit

These were open in the earlier pack or named as caveats in the prompt notes; current source shows them fixed. They are **not** re-reported as open.

- **RT3-COLD-CAP / RT3-03 (no annual cold-exposure cap).** `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is now enforced in `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (line 2643: `if (exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP) return machine;`). The decay `1/(1+0.25·n)` still applies, but nights are capped per machine-year, and `coldExposureCount` is seeded from the current year. The 8% per-night ceiling in `machineColdExposureLossPct` remains. (The prompt note calling this "still open" is historical; source is authoritative.)
- **RT3-CAL-SCOPE (bare tractor had no calibration consequence).** `calibrationKindsForMachine` maps `kind: 'tractor'` → `['tyres']`; `machinery-system.ts#regimeFuelUplift` applies `tyreFuelUpliftPct` (8%) while overdue, `configure_machine` persists `ballastKg`/`tyrePressureKpa` and `soil-grading` prices tyre pressure into compaction, and `crop-completion.ts#applyCropWorkOrderCompletion` folds an overdue paired planter's `planterSeedErrorPct`/`unevenEmergencePenaltyPct` into the persisted stand. The stale/mismatched worst case is reachable for this entity.
- **COMMON-06 (recommendationId absent from closed `buy_machine` schema).** `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` now includes `recommendationId` with snake_case alias normalization.
- **COMMON-08 (lay-up a silent Night no-op).** `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is provider-visible with explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`ALREADY_LAID_UP`/`MACHINE_BUSY` codes and posts one 8,500¢ ledger line; the Night `applyMachineLayUp` also stamps cover with real codes.
- **Invariants only at effect/tick boundaries.** `src/farmbench/runner/dispatcher.ts` line 1620 calls `assertStateInvariants(nextState)` on every post-invoke mutation.
- **F-EQ-02 (odometer realism-only).** `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally each phase (line 671), feeding the 500 km service clock in every ruleset.
- **Caller-price / double-NAV / unwired-lay-up / missing-auction-fee / starting-fleet / certification / 21-day-lead.** Buy and auction handlers use catalog/engine prices with `ignoredArgs`; cash posts once via `applyEffects` + `cashAlreadyPosted`; the failed-auction fee posts once; `equipment.json` `starting_fleet` omits `row_crop_tractor_300`; `machineTierAllowedFor` and `equipmentLeadTimeDays` enforce the tier gate and 21-day catalog lead. All source-verified.

Back to the [pack index](README.md).
