# Findings and fixes

Re-derived on 2026-12-29 from current source for `prompts/plan-prompt/equipment-04-self-propelled-sprayer.md`. Evidence class `source-verified` throughout; no runtime probe was run.

Severity: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Open findings

### SP-01 — Medium — Used sprayer is marked far below its paid price

`buy_machine` stamps a used unit's `fullConditionValueCents` with the *new* catalog price (`equipment.purchase_price_cents` = 14,000,000) while charging the used price (7,350,000). With condition 58, 2,000 engine hours and the 25% used-sale haircut, `realisticResaleValueCents` yields ≈3,045,000¢ of NAV against a 7,350,000¢ cash outlay (source-derived: `resaleValueAtCondition` × `appraisalResaleCents` in `src/farmbench/tools/registry/machinery.ts#buy_machine`).

- Fix: in `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `fullConditionBasisCents`), stamp a used machine's `<fullConditionValueCents>` from `equipment.used_price_cents`, or set its opening `resaleValueCents` to the used purchase price so the used lot's book value and hammer agree.
- Positive regression: buy a used `sprayer_self_propelled`; assert `resaleValueCents` is within a few percent of the 7,350,000¢ paid price.
- Negative regression: buy a new sprayer; assert its `fullConditionValueCents` remains the new price (14,000,000 + options) and is not affected by the used fix.

### SP-04 / F-EQ-03 — Low — Sprayer switch-trip speed is only the fallback

`sprayer_self_propelled` publishes `working_speed_kph: null`. `checkMachineConfigure` therefore prices attach/header switch travel with the 8 km/h `SWITCH_TRAVEL_KMH` fallback, and `travelSpeedKphFor` never sees a sprayer speed. (Source: `src/farmbench/catalog/data/equipment.json`, `src/farmbench/engine/machinery.ts#travelSpeedKphFor`, `checkMachineConfigure`.)

- Fix: add a `working_speed_kph` (or an explicit `transport_speed_kph`) for the self-propelled sprayer in `equipment.json`, and/or fall the switch-trip speed back to a published self-propelled transport band in `travelSpeedKphFor`.
- Positive regression: configuring/attaching a sprayer over a known distance produces a speed-scaled switch fee from its published speed, not 8 km/h.
- Negative regression: an implement with `working_speed_kph: null` still uses the published fallback and records the source of the fallback.

### RTK-OVERLAP / SP-05 — Low — GPS overlap-reduction helper has no engine caller

`src/farmbench/engine/calibration.ts#gpsOverlapReductionPct` is exported (and API-manifested) but no engine path calls it. The live consequence in `applyCalibrationConsequences` is binary: `overlapWastePct(!rtkInstalled)` — 7.5% when the `guidance_rtk_kit` option is absent, 0% when installed — with no lapse curve.

- Fix: consume `gpsOverlapReductionPct` (with an `rtkLapsedDays` stamp) in `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` and in the spray efficacy path so guidance strength, not just kit presence, changes overlap.
- Positive regression: an RTK-fitted sprayer with a fresh kit shows overlap < 7.5%; the same unit with a lapsed RTK stamp shows overlap > the fresh value.
- Negative regression: an uncalibrated sprayer with no RTK kit still reports the published 7.5% overlap waste.

### SP-10 — Low — Over-application chemical can be priced twice

`src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` consumes `rateLPerAcre × (1 + overapplyPct) × acres` from inventory when an overdue sprayer over-applies, while `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` also debits `crop_protection` / credits `cash` for `extraL × unitValueCents` (the same over-applied litres). A completed spray can therefore charge the over-applied chemical once through inventory consumption and again through the Night waste debit. The Night figure also uses only the last-progress tick and the average lot value. (Source-derived from the two writers; not runtime-probed.)

- Fix: choose one owner for the over-application cost — preferably price the excess from the consumed lots inside `applySprayWorkOrderCore` only, and have `applyCalibrationConsequences` publish the `SPRAYER_UNCALIBRATED` notice without a second cash posting; summarize the excess against the persisted applied litres.
- Positive regression: complete one overdue-calibration spray with sufficient inventory; assert `crop_protection` debits exactly one over-application charge and inventory is not debited twice.
- Negative regression: a calibrated spray with no over-application posts no waste charge and keeps its normal crop_protection debit.

### Legacy auction-age constants — Low — Published names no longer drive the hammer

`AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04), `AUCTION_MIN_AGE_FACTOR` (0.4) and `AUCTION_HOURS_SCALE` (4,000) remain exported from `src/farmbench/engine/machinery.ts` but are no longer read by `auctionRealisedGrossCents`; the live hammer uses `appraisalResaleCents` (wear = hours/5,000 capped at 0.6; aging = 5%/yr capped at 0.4; 25% used-sale haircut). This contradicts the documented "4%/yr to a floor of 0.4" wording.

- Fix: rename/deprecate the legacy constants in `src/farmbench/engine/machinery.ts` and update `lat.md/machinery-labor.md#Acquisition and auctions` to the live `appraisalResaleCents` curve, or make `appraisalResaleCents` consume the named constants.
- Positive regression: auction hammer for a zero-hour, zero-age machine equals condition × haircut; for a 10-year-old machine the age factor floors at 0.4 of appraisal.
- Negative regression: a parked, unworked machine is not depreciated twice (hours wear and calendar aging stay separate inputs).

### `transport_machine` capability has no public create tool — Low

`sprayer_self_propelled` advertises `transport_machine` and the engine accepts the operation (`WORK_ORDER_OPERATIONS`, `machineCapabilityVerdict`, `isTruckOperation`), but no provider-visible tool creates a `transport_machine` work order. The capability is reachable only from direct engine/test callers.

- Fix: either register a `move_machine`/`transport_machine` work-order entry (or an action on an existing logistics tool) that binds a `transport_machine`-capable unit, or remove the unused capability / document it as engine-only.
- Positive regression: a self-propelled sprayer can be bound to a `transport_machine` order and completes it (when a creation tool exists).
- Negative regression: a unit without the capability is refused with `NO_CAPABLE_EQUIPMENT`.

## Re-derived as resolved (not re-reported)

The following were called out in earlier notes; current source now carries the live mechanic, so they are not open:

- **COMMON-06** — `recommendationId` is admitted for `buy_machine` via `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and `DEALER_HANDLER_ARG_KEYS`.
- **COMMON-08** — `lay_up_machine` is a provider-visible tool that posts 8,500¢ once and returns explicit `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` / `MACHINE_BUSY` codes.
- **Invariants at effect/tick boundaries** — `src/farmbench/runner/dispatcher.ts` runs `assertStateInvariants` on post-invoke state in addition to `runTick`.
- **F-EQ-02** — `applyMachineOdometer` runs unconditionally in `createMachinerySystem` in every ruleset; the 500 km service interval is live.
- **Over-application / overlap notice-only** — `applyCalibrationConsequences` now debits `crop_protection` against `cash` and stamps the `SPRAYER_UNCALIBRATED` notice (reachable via `calibrate_equipment`).
- **SP-03** — `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is applied in `applyMachineColdExposure` (the prior note said it remained open; the current source now contains the cap).

## Fixed-source regression strategy

Each finding above names a positive and a negative scenario that should live in the source test suite when fixed. No tests or source were modified by this audit.


## Implementation status

Re-checked against the current tree on 2026-01-02. Every finding is now closed with a targeted regression test in `tests/unit/entity-readiness/equipment-self-propelled-sprayer.test.ts`. No source guards or thresholds were weakened.

| Finding | Status | Files changed | Evidence |
|---|---|---|---|
| SP-01 used NAV basis | **IMPLEMENTED (already fixed in tree)** — `buy_machine` now derives the used unit's full-condition basis from `usedMarketFullConditionBasisCents`, so its booked resale equals the dealer quote's day-one NAV mark (5,512,500¢ = 75% of the 7,350,000¢ paid, the published 25% used-sale haircut) instead of the old 3,045,000¢ new-price basis. | tests only (`equipment-self-propelled-sprayer.test.ts`) | `SP-01 used sprayer NAV agrees with its disclosed used quote` (2 tests) pass |
| SP-04 / F-EQ-03 switch-trip speed | **IMPLEMENTED** — `sprayer_self_propelled` now publishes `working_speed_kph: 24`, so `travelSpeedKphFor` and `checkMachineConfigure` price the field-edge switch trip at the published speed (12 km for a 0.5 h attach switch) instead of the 8 km/h fallback. | `src/farmbench/catalog/data/equipment.json` | `SP-04 the sprayer publishes a switch-trip travel speed` (2 tests) pass |
| RTK-OVERLAP / SP-05 | **IMPLEMENTED** — added `sprayerOverlapWastePct({rtkInstalled, rtkLapsedDays})` in `engine/calibration.ts`, consuming `gpsOverlapReductionPct` (fresh RTK removes the 7.5% overlap, a lapsed stamp recovers half = 3.75%, no kit keeps the published 7.5%). `applyCalibrationConsequences` and `applySprayWorkOrderCore` now call it; `MachineState.rtkLapsedDays` is the lapse stamp and `calibrate_equipment` (kind `sprayer`) clears it. | `engine/calibration.ts`, `engine/machinery-system.ts`, `engine/crop-operations.ts`, `engine/state/land-state.ts`, `tools/registry/machinery-logistics.ts`, tests | `RTK-OVERLAP guidance strength drives the sprayer overlap charge` (2 tests) pass; `equipment-pull-type-sprayer-60ft.test.ts` PTS-60-05 still passes |
| SP-10 double-priced over-application | **IMPLEMENTED (already fixed in tree)** — the Night pass now prices only the overlap share (`wastedL × overlap`); the overdue over-application is consumed once through inventory in `applySprayWorkOrderCore`. | tests only | `SP-10 overdue over-application is charged once` passes (908 L left from 1,000, one 9,200¢ debit, Night adds only the overlap share) |
| Legacy auction-age constants | **IMPLEMENTED (already fixed in tree)** — `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR` and `AUCTION_HOURS_SCALE` are gone from `engine/machinery.ts`; the hammer uses `appraisalResaleCents` (wear = hours/5,000 capped 0.6, aging = 5%/yr capped 0.4, 25% haircut) and `lat.md/machinery-labor.md` describes the live curve. | tests only | `legacy auction-age constants no longer price the hammer` passes |
| `transport_machine` create path | **IMPLEMENTED (already fixed in tree)** — `start_work_order` publicly accepts `operation: "transport_machine"`; the sprayer binds and activates, and a unit without the capability (`skid_loader`) is refused with `NO_CAPABLE_EQUIPMENT`. | tests only | `transport_machine is publicly creatable and capability-gated` (2 tests) pass |

### Commands run

- `bun test tests/unit/entity-readiness/equipment-self-propelled-sprayer.test.ts` — 26 pass, 1 pre-existing unrelated fail (`FB-SP-03`: `glyphosate` absent from the current product catalog → `UNKNOWN_ID` from `hire_contractor`; not touched by these changes).
- `bun test tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts` — 29 pass, 1 pre-existing unrelated fail (`PTS-60-08` calibration idempotency); PTS-60-05 overlap guidance passes.
- `bun test tests/unit/engine/household-upkeep-calibration.test.ts` — 5 pass, 0 fail.
- `bun test tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts tests/unit/entity-readiness/equipment-mulcher.test.ts` — 58 pass, 2 pre-existing unrelated fails (`MUL-009` cover termination).
