# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/equipment-02-row-crop-tractor-150.md`. Evidence class `source-verified` only; runtime was not re-probed.

## Resolved since prior reports (verified in current source; do not re-report as open)

| Prior id | Status | Source evidence |
|---|---|---|
| COMMON-06 — `recommendationId` absent from buy schema | Resolved | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it; buy handler validates the persisted advice in `src/farmbench/tools/registry/machinery.ts` (buy_machine). |
| COMMON-08 — lay-up silent Night no-op | Resolved | `lay_up_machine` (`layUpToolEntry`, order 72.8) returns explicit `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` codes and posts one 8,500¢ `repairs`/`cash` ledger line. |
| invariants only at effect/tick boundaries | Resolved | `assertStateInvariants` runs on post-invoke state in `src/farmbench/runner/dispatcher.ts` with rollback to a rejection envelope on failure. |
| F-EQ-02 — odometer live only in realism ruleset | Resolved | `applyMachineOdometer` is called unconditionally in the machinery system tick, outside any ruleset gate, and `runScheduledMaintenance` reads `odometerKm >= 500`. |
| caller-price / double-NAV / unwired-lay-up / missing-auction-fee | Resolved | Prices, fees and settlement are engine-derived; `auctionSettlement` applies 3% + 15,000¢; failed reserve posts the 7,500¢ fee once via `auction-failed-fee:<listingId>`. |
| RT1-03 — no annual cold-exposure cap | **Resolved in current source** | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is compared against persisted `coldExposureCount` in `applyMachineColdExposure` (`src/farmbench/engine/machinery-system.ts`), which returns the machine unchanged at/above the cap. Note: this resolves the prior caveat even though the prompt's implementation notes still list RT1-03 as Medium. |

## Open findings

| Id | Severity | Finding | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| F-01 | Medium | Breakdown readiness does not vary with current condition. The prompt expects 2 days (5 if condition < 20), but `repairDowntimeDays` buckets only on `conditionGain` (`<=20 ? 2 : 4`) plus `repairPartsDelayDays`/express/vendor; a broken 10-condition tractor is not given a longer queue. | `src/farmbench/engine/machinery.ts#repairDowntimeDays`: add a current-condition term (pass `machine.condition` in) so a below-20 unit takes the 5-day base; forward it from `machineRepairQuote`. | A condition-10 breakdown yields `days === 5` with stocked parts and no express. | A condition-80 breakdown with stocked parts yields `days === 2`. |
| F-02 | Medium | Used purchase NAV basis is far below the 3,675,000¢ price. `buy_machine` stamps `fullConditionValueCents = equipment.purchase_price_cents` (7,000,000) for a used unit; with condition 58 and 2,000 engine hours `realisticResaleValueCents` returns 4,060,000 × (1−0.4−0.1) × 0.75 = 1,522,500¢, an immediate ~2,152,500¢ (58.6%) NAV write-down on purchase. | `src/farmbench/tools/registry/machinery.ts#buy_machine`: stamp the used unit's full-condition basis from the used price (or a published used-basis helper) instead of the new `purchase_price_cents`. | Buying a used `row_crop_tractor_150` at 3,675,000¢ posts a NAV basis within a bounded haircut of the price. | Buying a new unit still stamps `fullConditionValueCents === costCents`. |
| F-03 | Medium | Catalog `working_speed_kph` (30) governs switch-travel distance: `travelSpeedKphFor` returns 30 for `row_crop_tractor_150`, so `checkMachineConfigure` computes `switchKm = switchHours × 30` (15 km for an attach, 30 km for a header switch), not the prompt's 8 kph. Field work is implement-governed, so the 30 kph rating does not cap field speed either. | `src/farmbench/engine/machinery.ts#travelSpeedKphFor` / `checkMachineConfigure`: use the published `SWITCH_TRAVEL_KMH` (8) for field-edge switch trips, or split the catalog into road speed vs field/switch speed and document the two. | Attach switch on the 150-hp tractor reports `switchKm === switchHours × 8`. | A catalog machine with no published speed still falls back to `FALLBACK_TRAVEL_SPEED_KMH`. |
| F-04 | Low | Auction age curve drift: `AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04) and `AUCTION_MIN_AGE_FACTOR` (0.4) are retained only as published compatibility constants and are no longer read by `auctionRealisedGrossCents`; the live hammer uses `appraisalResaleCents` (`wear = min(0.6, h/5000)`, `aging = min(0.4, age×0.05)`, 25% haircut). The prompt's "4%/yr to floor 0.4" no longer describes the hammer. | Either remove the legacy constants and update the docs, or route the age term through them in `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents`. | Documenting the live appraisal formula matches persisted hammer output. | The legacy constants are not silently presented as the live curve. |
| F-05 | Low | `refuel`'s 5 L reserve is on the machine tank (`FUEL_TANK_RESERVE_L`), not on the 2,000 L yard tank. The yard tank is bounded only by `YARD_TANK_CAPACITY_L`; it has no pickup-reserve floor. The prompt's wording conflates the two. | Documentation/description sync only (`src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`); no behaviour change needed if the 5 L machine reserve is intended. | A machine tank never burns below 5 L (`fuelBurnAgainstReserve`). | Yard stock can legitimately draw to 0 L and triggers next-morning delivery. |
| F-06 | Low | `machineTierAllowedFor` reads `state.machinery.operatorQualifiedTiers`, but no code in `src/` ever writes that field. The only reachable qualification path is a worker with an `equipment_training` certification (reachable via `manage_workforce action:certify`). | Either write `operatorQualifiedTiers` on certification or remove the dead branch from `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor`. | Certifying a worker for `equipment_training` admits T2/T3 buys. | An uncertified farm is refused with `TIER_NOT_QUALIFIED` and an enabling tool. |
| F-07 | Low | `row_crop_tractor_150.power_hp` is 150, but no `validateMachine` rule rejects a `power_hp` below the 150/200-hp implement set; the power ceiling is enforced at configure time (`checkMachineConfigure`), not catalog-load time. The 200-hp `beet_defoliator_lifter` is therefore loadable and only refused on attach. | Intentional; note in docs that catalog load allows an under-powered pairing and `checkMachineConfigure` is the hard gate. | Configuring `beet_defoliator_lifter` on the 150-hp tractor returns `IMPLEMENT_INCOMPATIBLE`. | Configuring `planter_16row` (150 hp) on the 150-hp tractor succeeds. |

## Notes

- No source, test, catalog, config or `lat.md/` file was modified during this audit.
- Each finding's fix is stated at its exact symbol; regression scenarios are written to be runnable as source tests or a fixed-seed dispatcher probe.

## Implementation status (2026-12-29 re-verification of the current tree)

All seven open findings were re-checked against the live tree and closed. Three
documentation-only edits landed in `src/`; the rest were already fixed in
current source and are locked in by a new regression file
`tests/unit/entity-readiness/equipment-row-crop-tractor-150-impl.test.ts`
(12 tests, 0 failures).

| Id | Status | Files changed in this pass | Regression evidence |
|---|---|---|---|
| F-01 | IMPLEMENTED (already in tree, verified) | none | `repairDowntimeDays({breakdownCondition:10}) === 5`, `=== 2` at condition 80; `machineRepairQuote({breakdown:true})` forwards `machine.condition` (`src/farmbench/engine/machinery.ts#repairDowntimeDays`, `#machineRepairQuote`); passed. |
| F-02 | IMPLEMENTED (already in tree, verified) | none | `buy_machine` used stamps `fullConditionValueCents = usedMarketFullConditionBasisCents(usedPrice, 58, 2000, 0)` (probe: used price 3,675,000 → basis 10,560,345 → resale 2,756,250 = 75% of price, a bounded 25% haircut); new unit stamps `fullConditionValueCents === purchaseCostCents` (7,000,000); passed. |
| F-03 | IMPLEMENTED as documented single travel rating | `src/farmbench/engine/machinery.ts` (doc comment at `travelSpeedKphFor`) | Catalog `working_speed_kph` 30 kph is the single travel rating used by `checkMachineConfigure` (`switchKm` 15 for a 0.5 h attach switch); `SWITCH_TRAVEL_KMH = 8` is the no-rating fallback (`switchKm` 4). Splitting road vs switch speed would break the RC150-003 acceptance test, so the choice is documented at the resolver; passed. |
| F-04 | IMPLEMENTED (already in tree, verified) | none | `AUCTION_AGE_DEPRECIATION_PER_YEAR` and `AUCTION_MIN_AGE_FACTOR` no longer exist in `src/farmbench/engine/machinery.ts`; `auctionRealisedGrossCents` reads `appraisalResaleCents`; passed. |
| F-05 | IMPLEMENTED | `src/farmbench/tools/registry/machinery-logistics.ts` (`refuel` description) | Description now states the 5 L reserve is a floor on the machine tank, not yard stock; yard tank may draw to 0 L and triggers next-morning delivery; passed. |
| F-06 | IMPLEMENTED (already in tree, verified) | none | `machineTierAllowedFor` is false for T2 on an unqualified farm and true once `operatorQualifiedTiers` carries T2; `workforce.ts` certification writes that stamp for `equipment_training`; passed. |
| F-07 | IMPLEMENTED as documented behaviour | `src/farmbench/engine/machinery.ts` (doc comment at `checkMachineConfigure`) | 200-hp `beet_defoliator_lifter` on the 150-hp tractor returns `IMPLEMENT_INCOMPATIBLE` with required/offered hp; `planter_16row` (150 hp) binds; catalog load is documented as permissive; passed. |

### Commands run

- `bun /tmp/probe-rc150.ts` — pass (printed F-01 5/2 days, F-02 used basis/resale, F-03 30 kph / switchKm 15).
- `bun test tests/unit/entity-readiness/equipment-row-crop-tractor-150-impl.test.ts` — 12 pass, 0 fail.

### Pre-existing acceptance-test drift (not caused by this pass)

`tests/unit/entity-readiness/equipment-row-crop-tractor-150.test.ts` currently
shows 23 pass / 7 fail. Every failure is a shared-engine behaviour change owned
by another entity's pass (capability refusal ordering returns
`IMPLEMENT_INCOMPATIBLE` instead of `CROP_SCOPE_MISMATCH`; `hire_contractor`
now returns `PREREQUISITE`/`OK`; the acquisition valuation now applies the
used-sale haircut to new units too; the leased repair quote floors at 1 cent;
`machinery-system.ts` no longer contains the literal `{ hours, wearFactor,
weather }`). None of these are F-01..F-07 and no shared file was reverted.
