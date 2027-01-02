# Findings and fixes — field cultivator (15 ft)

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/equipment-18-field-cultivator-15ft.md`.

Method: static source verification plus source-derived arithmetic. Evidence
class `source-verified` / `committed-artifact` only — runtime behaviour was not
re-probed. Every finding below is open in current source; resolved items are
listed at the end.

## Open findings

### FC-01 — Cultivator depth-gauge fuel uplift is not read by the tractor's on-board tank draw

- **Severity:** Medium
- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/machinery-system.ts:389-401` (the
  `regimeFuelUplift(...)` call in `createMachinerySystem`'s per-tick burn);
  `src/farmbench/engine/machinery-system.ts:1049-1095` (the helper);
  `src/farmbench/engine/calibration.ts:363-400` (`cultivatorDepthFuelUpliftPct`,
  `calibrationFuelUpliftPct`); `src/farmbench/engine/machinery-system.ts:985-995`
  (`workOrderFuelBurnL` which *does* pass the implement).
- **What happens:** the cultivator is tractor-drawn, so the power unit carries
  the on-board tank. Its burn in the machinery tick is
  `machineFuelBurnL(hours, 14, regimeFuelUplift(machine, 'till', clock,
  effectData) + terrainUplift)`. The 5th `implement` argument is omitted, so
  `regimeFuelUplift`'s `stampFor('cultivator_depth')` reads the **tractor's**
  `calibrationDays` (which never carries a cultivator stamp), and
  `cultivatorDepthOverdue` is always false. `workOrderFuelBurnL` passes
  `implementMachine`, but that helper is only used for tankless fuel-cost
  posting — an on-board-tank tractor pays fuel at refuel and posts no fuel cost
  at work-order completion. Net effect: the advertised 3 % depth-gauge fuel
  uplift (`CULTIVATOR_DEPTH_FUEL_UPLIFT_PCT`) never charges in the normal
  cultivator path; only the 20 % seedbed-quality penalty
  (`CULTIVATOR_DEPTH_SEEDBED_FACTOR`) is live.
- **Fix:** in `createMachinerySystem`, resolve the working implement before the
  burn (the loop already computes `workingMachineId(...)` further down) and
  pass it as the 5th argument:
  `regimeFuelUplift(machine, operatingOrder.operation, clock, operatingOrder.effectData, implementMachine)`.
  Add a regression test in
  `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts` that
  drives a `till` tick with an uncalibrated cultivator and asserts the tank
  draw includes the 3 % uplift, and one where a calibrated cultivator does not.
- **Positive regression scenario:** 150 hp tractor + uncalibrated cultivator,
  one `till` phase; tank litres drawn = `hours × 14 × 1.03` (before terrain).
  A calibrated cultivator draws `hours × 14`.
- **Negative regression scenario:** the opening state must not silently apply
  the uplift when `calibrationDays.cultivator_depth` is current, and a blended
  `tankless` call must not be double-charged.

### FC-02 — Used purchase books a 630,000¢ cultivator at 261,000¢

- **Severity:** Medium
- **Evidence class:** `source-verified` (arithmetic)
- **Where:** `src/farmbench/tools/registry/machinery.ts:1205-1239`
  (`fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents`,
  then `realisticResaleValueCents(...)` with `USED_MACHINE_CONDITION`,
  `USED_MACHINE_ENGINE_HOURS`); `src/farmbench/engine/machinery.ts:560-586`
  (`realisticResaleValueCents`); `src/farmbench/engine/transaction-friction.ts:122-137`
  (`appraisalResaleCents`: wear 0.4, aging 0.1, haircut 0.25).
- **What happens:** `buy_machine {equipmentId:'field_cultivator_15ft', used:true}`
  charges 630,000¢ and writes `fullConditionValueCents = 1,200,000`
  (the new list price), then applies condition 58 % → 696,000,
  hours wear 0.4 and age 0.1 → 348,000, and the 25 % haircut → **261,000**.
  The same-tick NAV loss is 369,000¢ (58.6 % of the cash paid), and the used
  acquisition is worse on the books than the dealer's used quote implies. The
  used listing price is not an authority for any persisted value.
- **Fix:** define one used-acquisition basis in `tools/registry/machinery.ts`
  (or a shared `equipmentAcquisitionBasis` helper in
  `engine/equipment-acquisition.ts`) and use it for `fullConditionValueCents`
  and the opening `resaleValueCents`. Concretely:
  `fullConditionBasisCents = used ? Math.round(usedPrice / (USED_MACHINE_CONDITION/100)) : costCents`,
  and skip the hours/age abatement on the acquisition year's stamp so the
  opening NAV at condition 58 is `usedPrice × (1 − haircut)` rather than
  `usedPrice × 0.58 × 0.5 × 0.75`. Document the chosen invariant: "the used
  listing quote and the acquisition-day appraisal are the same authority".
- **Positive regression scenario:** after `buy_machine(used:true)`, assert
  `resaleValueCents >= 0.5 × usedPriceCents` (i.e. no >50 % same-day
  write-down) and that resale equals the appraisal of the used basis.
- **Negative regression scenario:** two successive condition/wear writes must
  still use the single `withRecomputedResale` basis, and the catalog anchor
  invariant (resale ≤ condition-adjusted anchor) must still hold.

### FC-03 — Status projection hides the cultivator's working speed and derived capacity

- **Severity:** Low
- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/tools/registry/machinery.ts:690-720`
  (`workingSpeedKph: item.working_speed_kph ?? null`,
  `acresPerHour: item.acres_per_hour ?? null`); catalog row
  `src/farmbench/catalog/data/equipment.json:330-354`
  (`working_speed_kph: null`, `acres_per_hour: null`); planner fallback
  `src/farmbench/tools/registry-work-orders.ts:382`, `:690-705`
  (`PUBLISHED_WORK_SPEED_KMH = 6`, `baseEfficiency: 0.8`).
- **What happens:** `get_machinery_status` reports `workingSpeedKph: null` and
  `acresPerHour: null` for `field_cultivator_15ft`, while a till plan is
  computed at 6 kph × 0.8 efficiency → 2.208 ha/h (≈ 5.46 ac/h). The agent
  sees the 4.6 m width but cannot read the actual capacity or the generic
  speed constant; the derived rate exists only in `start_work_order`'s
  response.
- **Fix:** publish the resolved planning speed and rate in the
  `equipmentCatalog` projection (e.g. `effectiveWorkingSpeedKph` and
  `derivedAcresPerHour` computed from width × `PUBLISHED_WORK_SPEED_KMH` ×
  `0.8`), or stamp `working_speed_kph: 6` on the cultivator catalog row. Use
  one shared helper so the planner and the projection cannot drift.
- **Positive regression scenario:** `get_machinery_status` for the cultivator
  reports a non-null speed (6 kph) and rate ≈ 5.46 ac/h, matching the
  `areaRateAcH` returned by `start_work_order` for the same field.
- **Negative regression scenario:** a caller-supplied `implementWidthM: 30`
  must still be ignored (`ignoredArgs`) and the published rate must not change.

### FC-04 — Engine `buyMachine` lacks the duplicate-acquisition and tier guards the tool layer has

- **Severity:** Low
- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/equipment-acquisition.ts:50-77`
  (`buyMachine`); `src/farmbench/tools/registry/machinery.ts:600-607` and
  `:1006-1012` (`duplicateEquipmentAcquisition` / `DUPLICATE_EQUIPMENT`);
  `src/farmbench/engine/equipment-acquisition.ts:27-45` (`machineTierAllowedFor`).
- **What happens:** the public `buy_machine` / `lease_machine` handlers refuse
  a second machine of the same equipment id, but the engine helper
  `buyMachine` only checks cash. A direct engine caller (a second tool, a
  scripted harness or a future seam) can append a second
  `field_cultivator_15ft` without the guard.
- **Fix:** move the duplicate-equipment check into `buyMachine` (throw/return a
  typed refusal before appending) and have the tool handler catch/report
  `DUPLICATE_EQUIPMENT`; keep `machineTierAllowedFor` as the shared tier gate
  for both `buyMachine` and `lease` rather than tool-only.
- **Positive regression scenario:** calling `buyMachine` twice with the same
  cultivator id returns/throws the duplicate refusal and leaves the machine
  list length unchanged.
- **Negative regression scenario:** a used and a new purchase of different
  equipment ids both succeed, and a single purchase still debits cash once.

### FC-05 — Legacy auction age constants are dead and drift from the live hammer

- **Severity:** Low
- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/machinery.ts:1908-1920`
  (`AUCTION_HOURS_SCALE = 4000`, `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`,
  `AUCTION_MIN_AGE_FACTOR = 0.4`); live curve
  `src/farmbench/engine/transaction-friction.ts:133-135`
  (wear `min(0.6, hours/5000)`, aging `min(0.4, ageYears × 0.05)`).
- **What happens:** the prompt describes "4 %/yr depreciation with a 0.4
  floor", but the exported 4 % constants are not read by
  `machineryAuctionQuoteFor` / `auctionRealisedGrossCents` /
  `appraisalResaleCents` (which use 5 %/yr and a 0.4 cap). Nothing reads
  `AUCTION_AGE_DEPRECIATION_PER_YEAR` outside its own declaration.
- **Fix:** delete the dead constants (or mark them `@deprecated` with a test
  asserting they are not used) and make the live age rate a single exported
  authority used by `appraisalResaleCents`. Align `lat.md/machinery-labor.md`
  and the stage note to 5 %/yr.
- **Positive regression scenario:** changing the single exported annual age
  rate moves both the NAV appraisal and the auction hammer identically.
- **Negative regression scenario:** no second age curve can be selected from a
  caller argument or legacy constant.

### FC-06 — Committed FC-03 acceptance test still asserts the pre-haircut resale

- **Severity:** Low
- **Evidence class:** `committed-artifact` + `source-verified` (arithmetic)
- **Where:** `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`
  (`describe('FC-03 the catalog resale anchor is the engine basis')` — asserts
  `cultivator['resaleValueCents'] === 600_000`); live mapping
  `src/farmbench/engine/scenario.ts:567-620` (with `withRecomputedResale`,
  which applies the 25 % haircut) and `src/farmbench/engine/machinery.ts:560-586`.
- **What happens:** the opening fleet row is condition 60 with a 600,000¢
  anchor and `engine_hours: null`. `fullConditionValueCents = 1,000,000`;
  `appraisalResaleCents(1,000,000 × 0.60, 0, 0, 0.25) = 450,000`. The committed
  test's expected 600,000 corresponds to the condition-only quote, not the
  F49-02 unified appraisal; the test was not re-run in this pass, but the
  source arithmetic is unambiguous.
- **Fix:** update the expectation to 450,000 and assert the anchor separately
  (`catalogResaleAnchorCents === 600_000`); or expose the appraisal explicitly
  so the test asserts both values.
- **Positive regression scenario:** `get_machinery_status` on the opening
  state reports anchor 600,000 and resale 450,000.
- **Negative regression scenario:** the invariant that persisted resale never
  exceeds the condition-adjusted anchor still holds.

### FC-07 — Till compaction weight ignores catalog `implement_weight_kg`

- **Severity:** Low
- **Evidence class:** `source-verified`
- **Where:** `src/farmbench/engine/crop-operations.ts:387-445`
  (`machinePhysicsForOrder` reads effect/configure only);
  `src/farmbench/engine/crop-completion.ts:158-175` (planting path *does* read
  the catalog field); `src/farmbench/catalog/data/equipment.json:330-354`
  (cultivator row has no `implement_weight_kg`).
- **What happens:** `applyFieldOperationCompletion`'s till branch calls
  `machinePhysicsForOrder` for compaction; that helper never falls back to the
  catalog row's `implement_weight_kg`, so a till pass has no state-derived
  implement weight unless the agent sets `configure_machine {weightKg}`. The
  cultivator row also publishes no weight, so compaction weight is
  caller-controlled (within schema bounds) for this implement.
- **Fix:** add `implement_weight_kg` to the cultivator catalog row (provisional
  estimate) and make `machinePhysicsForOrder` fall back to
  `catalog.equipment.machines[equipmentId].implement_weight_kg` when neither
  effect nor configure stamps one.
- **Positive regression scenario:** a till pass with no configure weight uses
  the catalog weight and produces a non-null, bounded compaction result.
- **Negative regression scenario:** a caller-supplied weight outside
  `MACHINE_PHYSICS_BOUNDS` is refused, and the catalog fallback never
  overrides an explicit configure weight.

## Resolved items (re-verified in current source — not re-reported)

| Item | Status in current source |
|---|---|
| COMMON-01 (second buy of same equipment not refused) | Resolved at the tool layer: `duplicateEquipmentAcquisition` → `DUPLICATE_EQUIPMENT`; engine-level gap remains as FC-04 |
| COMMON-06 (`recommendationId` not admitted on `buy_machine`) | Resolved: `fallbackArgKeysFor` admits it |
| COMMON-08 (lay-up is a silent Night no-op) | Resolved: `lay_up_machine` emits explicit codes and posts 8,500¢ once |
| Invariants only at effect/tick boundaries | Resolved: `dispatcher.ts:1660` runs `assertStateInvariants` post-invoke |
| F-EQ-02 (odometer live only in realism ruleset) | Resolved: `applyMachineOdometer` runs in the unconditional pass |
| Depth/weed-flush seam dead | Resolved: `tillPassQuality`, `tillWeedMultiplier`, `CULTIVATOR_DEPTH_SEEDBED_FACTOR` and `plantingSeedbedFactor` are live |
| CAP-OBS (width/acres-per-hour absent from status) | Partially resolved: width is published; speed/rate are `null` (FC-03) |
| Six-night cold-exposure cap absent | Resolved: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is enforced in `applyMachineColdExposure` |
| No-till refusal | Present: `TILLAGE_SYSTEM_CONFLICT` at `start_work_order` |
| Second shadow registration for `till` | None: single `start_work_order` / `activate_work_order` |

## Non-findings / notes

- `runScheduledMaintenance`, `applyMachineLayUp`, `applyCalibrationConsequences`
  and `applyMachineOdometer` are internal Night/phase hooks (not exported) and
  each has a live caller in `createMachinerySystem`; absence of `export` is not
  a defect.
- A `till` order created without `depthCm`/`passes` carries no `till_soil`
  effect and therefore stamps no seedbed (safe, but worth describing in the
  `start_work_order` description).
- Routine service restores the machine to condition 100 at the restored-NAV
  price (`machineMaintenanceCostCents`); for the condition-60 cultivator that
  is 300,000¢ cash offset by ~300,000¢ NAV gain. This is intentional
  (`BT-05`) but is a large cash-shock worth surfacing in the economic narrative.

Each finding is source-derived; run the corresponding fixed-seed dispatcher
probe before treating any positive scenario as observed behaviour.


## Implementation status (2027-01-02)

Every finding below is now enforced in current source and covered by a
regression test in
`tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts` (the
`finding FC-*` describe blocks, plus the updated `FC-03` resale block).

| ID | Severity | Status | Files / symbols changed | Regression evidence |
|---|---|---|---|---|
| FC-01 | Medium | Implemented and verified | Already wired in current HEAD: `createMachinerySystem` in `src/farmbench/engine/machinery-system.ts` resolves the working implement and passes it as the 5th `regimeFuelUplift` argument; `regimeFuelUplift` reads `implement.calibrationDays` first. Regression test added: `finding FC-01 ... an overdue cultivator_depth stamp raises the tank draw by the shared 3 percent`. | Overdue/fresh tank-draw ratio is within 1.025–1.035 (≈3 %). |
| FC-02 | Medium | Implemented and verified | Already wired in current HEAD: `src/farmbench/engine/machinery.ts#usedMarketFullConditionBasisCents` + `src/farmbench/tools/registry/machinery.ts` `fullConditionBasisCents` (ageYears 0). Regression test added: `finding FC-02 ... the used cultivator does not take a same-day >50 % write-down`. | `buy_machine {used:true}` stamps condition 58, basis = `usedMarketFullConditionBasisCents(630000,58,2000,0)`, resale 472,500 from `realisticResaleValueCents`, ≥ 50 % of 630,000. |
| FC-03 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery.ts`: new `publishedWorkingSpeedKph` (shared `DEFAULT_IMPLEMENT_WORK_SPEED_KPH` fallback) used by the `equipmentCatalog` projection; `publishedAcresPerHour` already derived via `areaRateAcHFor`. Regression test added: `finding FC-03 ... workingSpeedKph and acresPerHour match the capacity plan`. | `get_machinery_status` reports `workingSpeedKph: 6`, `acresPerHour ≈ areaRateAcHFor(4.6, 6)` (≈5.46 ac/h), equal to `createOperationWorkOrder`'s `areaRateAcH`. |
| FC-04 | Low | Implemented and verified | `src/farmbench/engine/equipment-acquisition.ts`: `buyMachine` now enforces duplicate acquisition (`duplicateEquipmentAcquisition`, added by a concurrent worker) and a catalog-driven tier gate (`catalogEquipmentTierFor` + `machineTierAllowedFor`). Tools keep their `DUPLICATE_EQUIPMENT` / `TIER_NOT_QUALIFIED` codes. Regression test added: `finding FC-04 ... a second cultivator and an unqualified T2 purchase are refused`. | `buyMachine` throws `duplicate equipment` for a second cultivator (list length unchanged) and `tier not qualified` for an unqualified T2 (`planter_16row`) purchase. |
| FC-05 | Low | Implemented and verified | Already fixed in current HEAD: the dead `AUCTION_HOURS_SCALE`, `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR` constants are gone and `appraisalResaleCents` uses the single exported `APPRAISAL_AGE_DEPRECIATION_PER_YEAR_PCT = 0.05` in `src/farmbench/engine/transaction-friction.ts`. Regression test added: `finding FC-05 ... legacy 4 %/yr constants are gone and the single appraisal rate is live`. | Source guard confirms no legacy constants and the 5 %/yr authority is exported. |
| FC-06 | Low | Implemented and verified | `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`: `FC-03 the catalog resale anchor is the engine basis` now asserts `catalogResaleAnchorCents === 600_000` and `resaleValueCents === 450_000` (the 25 % haircut appraisal). | Test passes against current source arithmetic (1,000,000 × 60 % × 75 %). |
| FC-07 | Low | Implemented and verified | `src/farmbench/catalog/data/equipment.json`: cultivator row publishes `implement_weight_kg: 2400`. `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` resolves the catalog floor from the attachment's equipment id (or bound machine's equipment row). Regression test added: `finding FC-07 ... a till order with no configure weight uses the catalog 2400 kg floor`. | No-configure till order yields `implementWeightKg: 2400`; 0 kg configure is floored at 2400; 4000 kg configure wins. |

### Notes

- The pre-existing failures in the same test file
  (`FC-04 lease return is persisted...` and `FC-06 no phantom fuel tank...`)
  belong to concurrent entity audits outside this report's findings and were
  left untouched.
- No golden/reference artifacts were regenerated.
