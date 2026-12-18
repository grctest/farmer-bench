# Findings and fixes — skid_loader_blade

Ranked Critical / High / Medium / Low. Every finding names an exact file/symbol fix and a paired positive/negative regression scenario. Findings are **source-verified**; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| EQ-C1 | Critical | Open | Construct condition gain is a flat 10 points per completed order, not priced by work performed |
| BLF-USED-NAV | Medium | Open | Used purchase mints ~39,150¢ NAV against a 90,000¢ price |
| BLF-FUEL-CATALOG | Low | Open | Blade catalog declares no tank/fuel rate but acquisition stamps a 70 L tank and status reports a null rate |

---

## EQ-C1 — Construct condition gain is flat, not priced by work performed

**Severity: Critical** (core-loop defect for a construct-only attachment; economically exploitable)
**Status: Open** (carried forward from the prior pack and re-verified in current source)

**Claim.** Every completed `construct` work order restores exactly `CONSTRUCT_CONDITION_GAIN_PCT = 10` condition points to the target structure, regardless of operating hours, blade width, load, fuel burned, condition, or which attachment performed the work. Caller-supplied `conditionGain` is discarded. The only idempotency key is the work-order id, so ten distinct minimal orders restore a structure from condition 0 to 100 with no work priced into the gain. For an attachment whose sole purpose is construction, the "Effective" gate fails: the intended economic variable is not metered by the work performed.

**Source evidence (source-verified).**
- `src/farmbench/catalog/data/equipment.json#skid_loader_blade` — `capabilities: ["construct"]`, `suitableConstructTasks: ["grade"]`, 2.1 m width.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (lines 845–895) — `callerConditionGain` is read then only compared for `ignoredConditionGain`; `constructEffect.conditionGain` is hard-set to `CONSTRUCT_CONDITION_GAIN_PCT`.
- `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` (line 111) = 10; `#applyStructureConstruction` (1540–1608) applies `Math.min(100, structure.condition + gain)` and keys idempotency only on `lastConstructWorkOrderId`.
- `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1605–1613) passes `effectData.conditionGain ?? CONSTRUCT_CONDITION_GAIN_PCT`.
- `src/farmbench/engine/scoring.ts#structureNavBasisCents` / `#structureWriteDownCents` (431–458) — a +10 condition step raises structure NAV by 10% of the stamped full-resale basis; `applyStructureConstruction` also uplifts `structure.resaleValueCents`.

**Fix (exact).**
1. `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`: replace the literal `conditionGain: CONSTRUCT_CONDITION_GAIN_PCT` with a metered gain computed from persisted work inputs — e.g. `gradeHours × publishedConditionGainPerHour × (workingWidthM / referenceWidthM)`, clamped to `[MIN_CONSTRUCT_CONDITION_GAIN_PCT, CONSTRUCT_CONDITION_GAIN_PCT]`, derived from the bound attachment's catalog `working_width_m` and the order's planned hours/load. Continue to echo any caller `conditionGain` in `ignoredArgs`.
2. `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` / `#applyStructureConstruction`: add a per-order ceiling check (`gain <= effectData.pricedGainCeiling`) so a forged effect cannot exceed the priced amount; keep the `lastConstructWorkOrderId` once-key.
3. `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`: forward the metered gain and the order's `lastProgressHours`/load into the completion input so the write is auditable.

**Regression scenarios.**
- Positive: A two-hour grading order with the 2.1 m blade restores `2 × per-hour gain × width factor` condition points and the matching resale uplift; a replay of the same `workOrderId` adds nothing; a second, independently priced order adds its own priced gain.
- Negative: A zero-hour or unbound-attachment order restores 0 points; a caller `conditionGain=50` is echoed in `ignoredArgs` and cannot exceed the priced ceiling; ten minimal orders cannot take a structure from 0 to 100.

---

## BLF-USED-NAV — Used purchase mints NAV far below its price

**Severity: Medium** (materially misleading economics; not a state-corruption or mint bug)
**Status: Open** (re-verified in current source)

**Claim.** Buying a used `skid_loader_blade` debits 90,000¢ cash but mints `resaleValueCents ≈ 39,150¢`: full-condition basis 180,000¢ × condition 58 × (1 − 0.40 hours wear − 0.10 age) × retained 0.75 haircut. Roughly 50,850¢ (~56%) of the purchase price vanishes from NAV at acquisition, while a new unit mints the full 180,000¢. The used option is therefore economically dominated and the acquisition readout misstates the asset's carrying value.

**Source evidence (source-verified arithmetic).**
- `src/farmbench/tools/registry/machinery.ts#buy_machine` (1162–1196): for used units `fullConditionValueCents = equipment.purchase_price_cents` (180,000), `condition = USED_MACHINE_CONDITION` (58), `engineHours = 2000`, `resaleValueCents = realisticResaleValueCents(...)`.
- `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION = 58` (654), `#realisticResaleValueCents` (580–595), `#USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` (1897), `#machineAgeYearsAt` (1859) → 2 years from 2,000 h when no acquisition date is stamped (the date is stamped only for `bulk_tank`).
- `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (122–137): wear `min(0.6, hours/5000)`, aging `min(0.4, years×0.05)`, then ×(1−haircut).
- `src/farmbench/engine/scoring.ts#computeNav` (780–783) sums each machine's `resaleValueCents`, so the blade carries 39,150¢ into NAV.

**Fix (exact).**
`src/farmbench/tools/registry/machinery.ts#buy_machine`: stamp acquisition value from the price actually paid for both new and used (`resaleValueCents: costCents`) so NAV reconciles to cash at the moment of purchase, and record a used-unit engine-hours baseline (e.g. `acquisitionEngineHours: 2000`) so `src/farmbench/engine/machinery.ts#realisticResaleValueCents` depreciates only hours accrued *after* acquisition rather than charging the inherited 2,000 h again on the first wear tick. Preserve the published condition 58 / 2,000 h and the later sale haircut.

**Regression scenarios.**
- Positive: A used purchase followed immediately by `sell_machine` produces a NAV delta equal to (sale quote − 90,000 paid) exactly once, and the first post-purchase wear tick does not drop the blade's NAV by a second 2,000-hour depreciation.
- Negative: No new-vs-used comparison may show a ~56% unexplained NAV cliff at acquisition; a new unit still mints 180,000¢ and a used unit still mints a lower but non-cliffed basis.

---

## BLF-FUEL-CATALOG — Null catalog fuel fields but a stamped 70 L tank and null status rate

**Severity: Low** (localized schema/document drift, not a core-loop blocker)
**Status: Open**

**Claim.** The catalog row for `skid_loader_blade` publishes `fuel_l_per_hour: null` and `fuel_capacity_l: null` (it relies on the base loader), yet acquisition stamps `fuelCapacityL/fuelTankL = 70` via `loaderFuelStamp` and burn uses the 5 L/h kind fallback. `get_machinery_status` then reports `pumpRateLPerHour` from the catalog's null field, so the observable rate is `null` while the engine burns 5 L/h. A reader cannot reconcile the published rate with the debited litres.

**Source evidence (source-verified).**
- `src/farmbench/catalog/data/equipment.json#skid_loader_blade` — `fuel_l_per_hour: null`, `fuel_capacity_l: null` (lines 480–496).
- `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` (136–151) and `#catalogFuelStamp` (153–173); `src/farmbench/engine/machinery.ts#defaultFuelCapacityL('loader') = 70` (1534).
- `src/farmbench/engine/machinery-system.ts#FALLBACK_BURN_L_PER_H.loader = 5` (146) and `#fuelRateLPerHour` (767–786).
- `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (786–788) — `pumpRateLPerHour` from catalog `fuel_l_per_hour` (null for the blade).

**Fix (exact).**
`src/farmbench/tools/registry/machinery.ts#get_machinery_status`: report `pumpRateLPerHour` from the same authority the engine uses — `fuelRateLPerHour`-equivalent fallback (`catalog.fuel_l_per_hour ?? FALLBACK_BURN_L_PER_H[catalog.kind]`) — and expose `fuelCapacitySource: 'loader-family-fallback'` when the catalog field is null. Alternatively publish `fuel_l_per_hour: 5` / `fuel_capacity_l: 70` on the blade catalog row (requires catalog hash regeneration).

**Regression scenarios.**
- Positive: `get_machinery_status` on an owned blade reports a 5 L/h rate and a 70 L tank whose source is disclosed; a graded order debits exactly that rate from that tank.
- Negative: A blade catalog row that still declares null fuel fields must not yield a `null` status rate while work burns fuel.

---

## Resolved since prior audit (do not re-report as open)

These were confirmed resolved by reading current source; they are historical claims only.

- **COMMON-06** — `recommendationId` is admitted on `buy_machine`: `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` (1367–1373) and the `recommendation_id → recommendationId` alias at `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (313).
- **COMMON-08** — lay-up is a real tool, not a Night no-op: `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (1517, order 72.8, provider-visible) returns `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` and posts one 8,500¢ ledger line; `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8_500` (2356).
- **Invariants at post-invoke boundary** — `src/farmbench/runner/dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` at line 1620 before commit.
- **F-EQ-02** — odometer runs on every phase/every ruleset: `src/farmbench/engine/machinery-system.ts#createMachinerySystem` calls `applyMachineOdometer(next, clock)` unconditionally at line 671.
- **BLF-01** — `src/farmbench/tools/registry/scheduler.ts#start_work_order` declares `requiredAttachmentId`/`attachmentKind` (+ snake aliases) via `schemaWithExtraArgs` (348–367); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` enforces the attachment-specific construct gate (382–479).
- **BLF-DOC** — the construct gate's repair/suitability basis is documented in current `lat.md/machinery-labor.md` and matches `constructAttachmentGate`.
- **BLF-02** (`configure-before-bind refused`) — resolved: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (description line 153, code 205–217, 250–286) permits a single-capability attachment to be configured before a work order is bound; an unowned attachment is still refused by `#resolveFleetBinding` (46–60).
- **EQ-C1 note** — the prior pack marked it "Historical, not re-verified"; it is re-verified and remains **Open Critical** (see above).

Back to the [pack index](README.md).
