# Findings and fixes

Re-derived source-first on 2026-12-28 for `prompts/consequences/equipment/13-weeding-and-stone-removal.md`.
All findings are `source-verified`; no runtime probe was executed (no operator authorization).

Severity scale: **Critical** (silent NAV/value mint or exploited bypass), **High** (a required consequence gate or prompt-mandated seam is unreachable), **Medium** (a live consequence is missing or mispriced for one path), **Low** (observability, invariant, hygiene).

---

## High

### F-01 — Zoned `weed` and `stone_pick` completions bypass all consequence settlement

- **Where:** `src/farmbench/engine/scheduler/zone-commit.ts:17-24` (`ZONE_COMMITTABLE_OPS` includes `weed`, `stone_pick`) and `:90-196` (`applyProportionalFieldEffect`); `src/farmbench/engine/scheduler/index.ts:2603-2609` skips `applyFieldOperationCompletion` whenever `zones !== undefined && isZoneCommittableOp(operation)`.
- **What is lost:** for a zoned weed pass, the completion gate is replaced by `field.weedSeedbank = seedbank * zoneFactor(0.5, fraction)` — no `weedToolDecision` (`weeder` medium = 0.55 rather than 0.5), no `weedPassTimingOutcome` injury (`sprayDamage`), no `weedResistanceForOrder` stamp or `WEED_RESISTANCE_STAMPED` notice, no `WEED_PASS_INJURY` / `WEED_TOOL_REJECTED` notice. For a zoned stone pick, `field.stoneLoad − 1` only — no 0.97 trample on a young stand, no saturated/frozen compaction delta (0.05/0.03), no `STONE_PICK_POOR_CONDITION` notice.
- **Trigger:** any public `start_work_order` with `zoneId`/`zones` (`registry-work-order-zones.ts#acresForZoneCreate` does not restrict the operation) — reachable.
- **Fix:** factor the per-operation consequence body of `applyFieldOperationCompletion` (weed branch `crop-operations.ts:1712-1870`, stone branch `:2085-2135`) into a shared helper `settleWeedPass(ctx)` / `settleStonePick(ctx)` and call it from both completions, with zoned orders applying the discrete consequences once (on the final zone, exactly like the existing `stoneLoad` "final zone" rule) and proportional seedbank by the same `zoneFactor` formula. Preserve the `committedZones` idempotency bit.
- **Positive regression:** `start_work_order operation:'weed', zones:[z1]` on a broadcast crop with a `row_hoe` bound → refused at activation by `HOE_NON_ROW_CROP` (unchanged); a completed zoned pass on a small-weed field writes the same `weedSeedbank`, `weedResistance.factor` and `sprayDamage` as the whole-field pass for the same acres.
- **Negative regression:** repeating the same zone commit is a no-op (same state hash); a zoned stone pick on saturated soil adds exactly `+0.05` compaction once and posts `STONE_PICK_POOR_CONDITION` once.

### F-02 — No calibration routine for the three implements; `cultivator_depth` never reaches the weed or stone settlement

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:75-114` (`calibrationKindsForMachine` byKind map has `tillage: ['cultivator_depth']`, no `weeder`/`stone_picker` entry → `[]`); `src/farmbench/tools/registry/machinery.ts:337-352` (`deliveredCalibrationDays` maps only `plant`/`spray`/`harvest`); the only consumer of `cultivator_depth` is the `till` branch (`src/farmbench/engine/crop-operations.ts:1911-1920`).
- **What the source shows:** `calibrate_equipment kind: 'cultivator_depth'` on a `mechanical_weeder`, `row_hoe` or `stone_picker` returns `CALIBRATION_NOT_APPLICABLE` with `validKinds: []` and `reason: 'this implement has no calibration routine'`. Even if a stamp existed, the `weed` branch (`crop-operations.ts:1712-1870`) never calls `calibrationOverdue`, so a missed calibration cannot lower seedbank efficacy or add injury.
- **Trigger:** `calibrate_equipment` on any of the three implements; also the prompt's mandatory upkeep check "prove stamps reach `mechanicalSeedbankAfter` and crop-injury settlement".
- **Fix:** add `weeder: ['cultivator_depth']` and `stone_picker: ['cultivator_depth']` to `byKind` in `calibrationKindsForMachine`; add `weed: 'cultivator_depth'` and `stone_pick: 'cultivator_depth'` to the `kinds` map in `deliveredCalibrationDays` so a `calibration_kit` purchase stamps the kit; in the `weed` branch read `calibrationOverdue('cultivator_depth', implement.calibrationDays?.['cultivator_depth'], ordinal)` and multiply `decision.efficacy` by a bounded factor (e.g. `CULTIVATOR_DEPTH_SEEDBED_FACTOR`, already 0.85, reused) plus emit a notice naming `calibrate_equipment`; do the same bounded penalty for stone pick (effective stone class unchanged but compaction/stand-damage scaled).
- **Positive regression:** a freshly calibrated weeder on small weeds produces `mechanicalSeedbankAfter(seedbank, 1, false)`; `get_machinery_status` reports `cultivator_depth` as not overdue.
- **Negative regression:** with no calibration stamp the same pass produces `mechanicalSeedbankAfter(seedbank, 0.85, false)` and a notice whose `enablingTool === 'calibrate_equipment'`; after `calibrate_equipment` the next pass returns to the calibrated value and the stamp survives the year boundary.

---

## Medium

### F-03 — `clean_implement` / `implementFoulingPct` refuse all three implements

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:425` (`CLEANABLE_KINDS = new Set(['tillage','planter'])`), `:437-475` (`cleanImplementToolEntry` returns `CLEANING_NOT_APPLICABLE`); `src/farmbench/engine/machinery-system.ts:457-469` (`fouledImplement` restricted to `operation === 'till' | 'plant'`).
- **Effect:** the prompt's required "clean stone hopper and weeder residue" has no paid path; a weeder/residue carry has no fouling refusal, no wear uplift and no `lastCleanoutDay` baseline. `weeder`/`row_hoe`/`stone_picker` residue is modelled nowhere.
- **Fix:** extend `CLEANABLE_KINDS` with `'weeder'` and `'stone_picker'`; extend the Night `fouledImplement` predicate to `operation === 'weed' || operation === 'stone_pick'`; keep `IMPLEMENT_FOULING_REFUSAL_PCT = 0.5` and `foulingWearUpliftPct` unchanged so the share is bounded. Extend the `implementCleaningGate` caller in `registry-work-order-activation.ts:1035` accordingly.
- **Positive regression:** `clean_implement` on a weeder returns `OK`, debits `2,500` ¢ and `1` worker hour, and stamps `lastCleanoutDay`.
- **Negative regression:** a weeder whose last cleanout is older than 15 days (`fouling >= 0.5`) is refused at activation with `IMPLEMENT_FOULED` naming `clean_implement`; the wash restores acceptance and the fouling share decays with the clock.

### F-04 — No implement-specific structural failure for weeder / stone picker

- **Where:** `src/farmbench/engine/machinery-system.ts:478-505` (structural break only for `tillageKind === 'till_soil' | 'deep_till'`, non-power-unit, not a header); `:1812-1834` (`tillageImplementBreakageHazard`).
- **Effect:** the only failure for the three implements is the tractor's `breakdownHazard` (`machinery.ts:288`). A stone-picker basket, hoe tine, coupler or tyre cannot break independently; the prompt's Structural class ("break shank, tine, coupler, basket or tyre") is unreachable for these three.
- **Fix:** add a kind-keyed `implementBreakageHazard(kind, workedHours, conditionPct)` (bounded ≤0.12) for `stone_picker` (basket/shank) and `weeder` (tine/row) and run the same roll structure as the tillage branch, writing `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`, and the `implement_break` spill, then pausing the order.
- **Positive regression:** a worked stone picker at condition < 50 with `deepPass: false` accumulates a hazard of `(hours/8) × (0.005 + wear × 0.05)` capped at 0.12, and a seeded 0.01 draw triggers `outOfService`.
- **Negative regression:** the same implement at condition 100, hours 1 stays below the hazard floor and cannot break; replaying the tick reproduces the same roll.

### F-05 — Stone bruise dockage is applied twice at harvest

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1440-1452` (`settledValueFactor` includes `gradingFactor` = `soilGradingQualityFactor` → `stoneQualityFactor`, `soil-grading.ts:545`) **and** `:1509-1514` (`harvestedQuantity` × `(1 − stoneDockage)`), with the same `stoneBruiseDockagePct × stoneDockageSensitivityForCrop` in both.
- **Effect:** at `stoneLoad = 3`, `potato` (sensitivity 1.5): `stoneBruiseDockagePct = 0.12`, `stoneDockage = 0.18`, `stoneQualityFactor = 0.82`, so revenue falls by `1 − 0.82 × 0.82 ≈ 0.328` while the published `stoneBruiseRiskPct` says `18 %`.
- **Fix:** pick one settlement channel. Either (a) drop `stoneQualityFactor` from `soilGradingQualityFactor` and keep the quantity dock, or (b) remove `(1 − stoneDockage)` from `harvestedQuantity` and raise the value factor (keeping the 0.70 floor). Keep `stoneBruiseRiskPct` equal to the single settled share in either case.
- **Positive regression:** a potato lot from a load-3 field settles with `harvestedQuantity × (1 − 0.18)` and an unchanged value factor (or the mirror), and the reported `bruiseRiskPct` equals the realized revenue loss share.
- **Negative regression:** a load-0 field is unchanged; `stoneQualityFactor` still floors at 0.70 if the value channel is kept.

### F-06 — No custom-hire route for `weed` or `stone_pick`

- **Where:** `src/farmbench/tools/registry/machinery/hire-contractor.ts:266-281` (`validServices` list) and `:906-918` (`opMap`; unknown services fall back to `haul`).
- **Effect:** `hire_contractor service: 'weed' | 'stone_pick'` returns `UNKNOWN_SERVICE`; the prompt's "custom hire … as an alternative to an emergency re-pass" does not exist. A farm without the implement must buy one.
- **Fix:** add `weed` and `stone_pick` to `validServices` and `opMap`, route their immediate hire through the shared `applyFieldOperationCompletion` settlement with a synthetic order id (`<id>-C`), and price from `contractorRate` (extend `BASE_RATE_CENTS`).
- **Positive regression:** `hire_contractor service:'weed', fieldId:'F-001'` with a valid rate returns `OK`, debits one locked cost and applies the same `mechanicalSeedbankAfter`/timing settlement as an owned pass (minus machine wear).
- **Negative regression:** `service:'stone_pick'` on a field at or below its stone ceiling is refused with `BELOW_STONE_CEILING` and no charge.

### F-07 — Forced wet mechanical weed pass adds no compaction

- **Where:** `src/farmbench/engine/crop-operations.ts:1712-1870` — the `weed` branch never calls `compactionAfterPass` (used by `till` at `:1884` and plant in `crop-completion.ts:1203`), whereas `stone_pick` books a flat 0.05/0.03 delta.
- **Effect:** a `trafficOverride: true` weed pass on saturated ground is priced only through the 1.5× wear multiplier; compaction stays untouched, so the prompt's "wet passes add `compactionUplift`" holds for stone picking (flat) and tillage (weighted) but not for weeding.
- **Fix:** in the `weed` branch call `compactionAfterPass({soil: field.soil, compaction: field.compaction ?? 0, physics: machinePhysicsForOrder(state, order)})` and write `Math.min(1, wetBase + uplift)` when the field is not trafficable or `trafficOverride` is set, with a `WEED_PASS_POOR_CONDITION` notice naming `manage_work_windows`.
- **Positive regression:** a weed pass on a dry trafficable field leaves `compaction` untouched.
- **Negative regression:** the same pass with `trafficOverride: true` on `waterFilledPoreSpace > 0.85` adds the bounded `compactionUplift` once and raises the notice.

---

## Low

### F-08 — `weedSeedBankEntryAfterControl` / `weedSeedBaseReturn` are dead helpers

- **Where:** `src/farmbench/engine/application-constraints.ts:1756-1805`; zero occurrences elsewhere in `src/` (verified by tree-wide search).
- **Effect:** the species-level seed-return ladder is not a live consequence; the live path is `advanceWeedSeedbank` (`soil.ts:1263`, called from `agronomy.ts:1513`).
- **Fix:** either wire `weedSeedBankEntryAfterControl` into the escape path in `advanceWeedSeedbank` (per-species return share) or delete the helpers so no future reader mistakes them for live settlement.
- **Positive / negative regression:** if wired, one escape cycle from `0.15` with default species returns exactly the helper value; if deleted, `knip`/dependency-cruiser reports no new orphan.

### F-09 — `get_upkeep` does not reflect implement service or calibration debt

- **Where:** `src/farmbench/tools/registry/finance.ts:1056-1095` — reads only `state.upkeep?.items`, which is populated solely by `defer_upkeep` (`finance.ts:935-1042`).
- **Effect:** the prompt's required `get_upkeep` disclosure of implement upkeep has no rows unless the agent booked them; service-due and calibration-overdue findings never appear in the upkeep reserve.
- **Fix:** project read-only `upkeep` rows from `machineHoursUntilService`, `machineServiceOverdue` and `calibrationOverdue` per machine, marked `advisory` and not writeable through `complete_upkeep`.
- **Positive regression:** a weeder past 100 engine hours appears as a service row with `hoursUntilService: 0` and enabling tool `repair_machine`.
- **Negative regression:** a fresh implement with fewer than 100 hours and no calibration kind adds no row.

### F-10 — `compaction` has no invariant bound

- **Where:** `src/farmbench/engine/state/invariants.ts:750` (`assertFieldChemicalState` covers `weedSeedbank`, `herbicideCarryover`, `weedResistance`) and `invariants-foundation.ts:59` (`stoneLoad ∈ 0..3`); no reader validates `field.compaction`.
- **Fix:** add `compaction ∈ [0,1]` and `deepCompaction ∈ [0,1]` to `assertFieldChemicalState`.
- **Positive regression:** a synthetic field with `compaction: 1.2` throws at `assertStateInvariants`.
- **Negative regression:** a field with `compaction: 1` passes.

### F-11 — Weed/stone alerts carry no deadline and the emergence floor is higher than the pass gate

- **Where:** `src/farmbench/engine/observe-alerts.ts:2855-2900` (no `deadlineDay`), `:1826-1855` (`crop:stone_load` names `start_work_order`), threshold `stage === 'medium'` at seedbank ≥ 0.25 vs `MIN_WEED_SEEDBANK_FOR_PASS = 0.1`.
- **Effect:** a clean-field skipped pass (0.10–0.24) is silent; the stone alert points at order creation rather than at the prerequisite purchase/attachment; no countdown to the crop's stone ceiling or harvest.
- **Fix:** raise the alert to the `WEED_PRESSURE_BELOW_THRESHOLD` boundary (or add a low-energy `weed:<field>:approach` alert at 0.1), attach `deadlineDay` (harvest day for stone, `weed stage large` day estimate for weeds), and name `buy_machine` when no suitable implement exists in the fleet.
- **Positive / negative regression:** a field at 0.12 raises the low alert; a field at 0.05 raises nothing; a stone alert on a farm lacking a picker names `buy_machine`.

### F-12 — Farmland value ignores stone, seedbank and compaction

- **Where:** `src/farmbench/engine/calibrated-finance.ts:701-705` (constant band); `src/farmbench/tools/registry/land-auctions.ts:40-72` (auction reserve does not read `stoneLoad`).
- **Effect:** the prompt's "buyer/field-value consequences" do not exist for land; a stony or weedy field carries no capital-value discount or refusal.
- **Fix:** derive a bounded per-acre factor from `soilGradingQualityFactor` (or a dedicated soil-health index) and apply it to the farmland band and to purchase/lease reserves, with the disclosure labelled `estimate`.
- **Positive / negative regression:** a load-3 eroded field prices below a clean field of the same soil class; a clean field prices unchanged.

---

## Resolved since prior audit

The prior pass in this folder recorded two "not exported" findings and a zero-caller claim. Both are re-classified below; the zero-caller claim was wrong.

| Prior item | Status | Current evidence |
|---|---|---|
| F-01 `src/farmbench/engine/scenario.ts#STRUCTURES` not exported | **Resolved — not a defect** | Internal `const` with a live caller in `buildStartingState` (`scenario.ts:779`). Not required to be exported. |
| F-02 `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition` not exported | **Resolved — not a defect** | Module-private function with a live Night caller inside `createMachinerySystem` (`machinery-system.ts:330`). |
| Verification claim "zero-caller anchors: 0" | **Corrected — still open** | `weedSeedBankEntryAfterControl` and `weedSeedBaseReturn` (`application-constraints.ts:1756-1805`) have **zero callers** in `src/` (see F-08). The prior pass missed this. |

All other prior findings were placeholders with no evidence and are superseded by F-01..F-12 above.
