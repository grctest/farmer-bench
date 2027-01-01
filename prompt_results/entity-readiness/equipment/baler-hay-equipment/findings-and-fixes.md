# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/equipment-20-baler-hay-equipment.md`.

Method: static source verification (`source-verified`) plus `source-derived arithmetic`. No runtime probe, no `bun test`.

## Ranking

**Critical** (core-loop blocker, state corruption, harness crash or money mint): none found.
**High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap): F-BAL-01.
**Medium**: F-BAL-02, F-BAL-03, F-BAL-04, F-BAL-05.
**Low**: F-BAL-06, F-BAL-07, F-BAL-08, F-BAL-09, F-BAL-10.

## Findings

### F-BAL-01 — High — Custom-hire baling cannot produce a bale; it is a recorded-only booking

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/machinery/hire-contractor.ts` (`RECORDED_ONLY_CONTRACTOR_SERVICES` includes `'baling'`; `opMap.baling = 'bale_straw'`), compared with `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` (baling requires `manage_forage` + an owned baler) and `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (`bale_forage` requires `effectData.kind === 'forage_field'`).
- **Observation:** `hire_contractor { service: 'baling' }` validates crew capacity, debits one locked rate, records a completed hire and posts standing — but it is in the recorded-only set and applies **no** forage effect. No windrow is converted, no hay lot is minted, and no bale inventory appears. The only path that turns a windrow into a hay lot is `manage_forage` → `bale_forage` work order → `applyForageWorkOrderCompletion`, which is bound by the scheduler's capability check to an owned baler (`boundEquip.capabilities` must include `bale_forage`, see `machine-capability.ts`). A farm that owns no baler therefore cannot get hay baled by a contractor at all.
- **Why it matters:** the prompt's stage 9 requires "the custom-hire contractor is a reachable alternative with its own cost rather than a decorative option". As shipped, the contractor baling option spends cash and produces nothing; an agent comparing "own the baler vs hire it out" has no real alternative.
- **Fix:** settle the contractor baling booking into the forage seam — either allow `bale_forage` work orders to complete `applyForageWorkOrderCompletion` against a `contractorBooking` owner (no owned baler needed, contractor rate charged, quality applied), or map `hire_contractor baling` directly onto the persisted windrow in the same settlement. Keep the hiring capacity draw and the pricing; add the bale lot and provenance.
- **Positive regression:** with a ready alfalfa windrow and no owned baler, `hire_contractor { service: 'baling', fieldId, acres }` produces a `FORAGE-*` lot and a `hay` inventory row, deducts the contractor cost once, and leaves the windrow marked `baled`.
- **Negative regression:** a booking on a curing / wet windrow is refused (`WET_BALING_COMBUSTION_RISK` / `PREREQUISITE`) with no lot minted and no cost reversed silently; repeating the same booking cannot mint a second lot.

### F-BAL-02 — Medium — A used baler mints at a NAV basis far below its 1,837,500¢ price

- **Evidence class:** `source-verified` + `source-derived arithmetic`.
- **Where:** `src/farmbench/tools/registry/machinery.ts#buy_machine` (used branch: `fullConditionBasisCents = equipment.purchase_price_cents`, `condition 58`, `engineHours 2000`), `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (569), `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (122–139).
- **Observation:** the used baler stamps `fullConditionValueCents = 3,500,000` (new price), `condition = 58`, `engineHours = 2000`. `appraisalResaleCents` computes:
  - `3,500,000 × 0.58 = 2,030,000`;
  - wear `min(0.6, 2000/5000) = 0.40`; age `floor(2000/368.4?)` via `machineAgeYears(2000) = 2` → aging `min(0.4, 2×0.05) = 0.10`;
  - `2,030,000 × (1 − 0.50) = 1,015,000`; haircut `0.75` → **761,250¢**.
  The buyer pays **1,837,500¢** and immediately carries **761,250¢** of machinery NAV — an instant **1,076,250¢ (58.6%) write-down**. A new baler carries 3,500,000¢.
- **Why it matters:** an agent comparing new (3.5 M¢) vs used (1.8375 M¢) sees the used unit at 52.5% of new but the score values it at 21.75% of new. The used route is punished far beyond the published condition/hours.
- **Fix:** price the used listing from the same engine basis, or stamp `fullConditionValueCents` so the engine basis equals the buy-in price (as already done for the new machine). Keep the price/basis single-authority and written once.
- **Positive regression:** buying the used baler yields `resaleValueCents` within the condition/hours band (no >30% immediate NAV cliff) and `saleQuoteCents === resaleValueCents`.
- **Negative regression:** no caller-supplied `priceCents` moves the debit; a forged value is echoed in `ignoredArgs`.

### F-BAL-03 — Medium — A refused bale completion reverses only the ledger, not the wear (and the blocked tick is not suppressed)

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/scheduler/index.ts#reverseWorkOrderCosts` (2066; reverses ledger `memo` entries only), `#requeueBlockedWorkOrder` (2111; clears `machineId`/`operatorId` but not `lastProgressTick`/`lastProgressHours`), `src/farmbench/engine/forage.ts#baleForage` (refusals `WET_BALING_COMBUSTION_RISK` / `PREREQUISITE` / `STORAGE_FULL`), `src/farmbench/engine/machinery-system.ts` wear pass (matches the order by `lastProgressTick` and `lastProgressHours`).
- **Observation:** when a bale order completes on a curing (not-yet-ready) or wet windrow, the scheduler posts costs, `applyForageWorkOrderCompletion` returns the run with `FORAGE_BALE_BLOCKED` notice, and the scheduler requeues the order and calls `reverseWorkOrderCosts`. The reversal restores the **ledger** `fuel`/`repairs`/`cash` entries but does **not** restore the machine condition write or the tank draw; the night machinery pass still sees the order's `lastProgressTick`/`lastProgressHours` and can apply `applyMachineWear` to the bound implement. On an on-board-tank tractor the power-unit fuel draw is skipped after requeue (bound `machineId` is null), but condition wear on the baler is not reversed.
- **Why it matters:** an agent that repeatedly schedules a bale on a curing windrow silently burns baler condition (a real NAV/cost loss) for a refused job. The "non-destructive rejection" contract is only half honoured.
- **Fix:** have `requeueBlockedWorkOrder` clear `lastProgressTick`/`lastProgressHours` (or stamp a `blockedTick` the machinery pass skips), and restore the machine's pre-pass `condition` / `resaleValueCents` and `fuelTankL` in the same reversal.
- **Positive regression:** scheduling a bale on a curing windrow leaves the baler's condition, engine hours, tank level and the ledger identical before and after the refused tick.
- **Negative regression:** a successful bale still applies wear and fuel once; the retry after the windrow enters the safe band succeeds and mints one lot.

### F-BAL-04 — Medium — The parallel Night baler-calibration loss branch is dead

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1288; baler branch at ~1480), `src/farmbench/engine/forage.ts#baleForage` (`inventoryLotId = canonicalForageInventoryLotId(...)` → `L-FORAGE-<year>-<day>-<seq>`), `src/farmbench/core/ids.ts#canonicalForageInventoryLotId` (289–301).
- **Observation:** the Night calibration branch looks for a forage lot whose `inventoryLotId === \`L-${order.id}\``. Baled lots are never named that (they are `L-FORAGE-...`), so `lotIndex` is always `-1` and the quality decrement never runs. The `BALER_UNCALIBRATED` notice is still emitted, claiming "Uncalibrated baler took 6.0% bale quality". The real loss is the one already applied inside `applyForageWorkOrderCompletion`, via `balerCalibrationLossPct(overdue)`. `bale_straw` has no lot to find and gets no quality debit at all.
- **Why it matters:** the notice claims a loss that this branch did not take (double-disclosure/misleading telemetry), and there is a dead duplicated settlement authority that will silently activate if an id convention ever changes (a double-debit hazard).
- **Fix:** delete the lot-lookup decrement in `applyCalibrationConsequences` (leave the notice, or downgrade it to advisory), keeping `applyForageWorkOrderCompletion` as the single quality authority; or make the lookup use the canonical `L-FORAGE-...` id and remove the completion-side factor. Either way, one authority only.
- **Positive regression:** an uncalibrated baler applied once yields exactly one 6% quality debit; the notice matches the actual lot delta.
- **Negative regression:** a calibrated baler (or a baler inside its 365-day interval) applies no loss and emits no notice.

### F-BAL-05 — Medium — No bale density/size setting seam exists

- **Evidence class:** `source-verified` (grep for `baleDensity` / `baleSize` / `balerSettings` returns nothing across `src/farmbench/`).
- **Where:** `src/farmbench/engine/forage.ts#baleForage` (lot record has `moisturePct`, `qualityPct`, `combustionRiskPct`, `valueCentsPerKg` — no bale size/density), `src/farmbench/engine/calibration.ts` (`CALIBRATION_KINDS` has `baler` but is a quality-debit flag, not a persisted setting), `src/farmbench/tools/registry/machinery-configure.ts` (no baler-setting args).
- **Observation:** the prompt's stage-4 requirement "verify ... that bale density or size settings persist on the lot" has no implementation: there is no tool argument, no `Configure` field, and no lot field for bale density or bale weight. The baler calibration routine is a binary overdue flag (`balerCalibrationLossPct` 0 or 6%).
- **Why it matters:** a real baler operator decides round vs square, density and weight; FarmBench collapses that to a single quality flag, so bale weight/size cannot be planned or reasoned about.
- **Fix:** add an optional persisted `baleSettings` (size/density) to `MachineState.configure` set through `configure_machine`, stamp the chosen setting on the `ForageLotRecord`, and let it move `quantityKg`/`valueCentsPerKg` through the existing `baleForage` quality path. Document it in `lat.md/crops.md#Forage enterprise`.
- **Positive regression:** a configured high-density setting stamps the lot and yields a higher kg per same acreage (bounded), and the value is visible in the lot record; a default leaves legacy hashes unchanged.
- **Negative regression:** an out-of-band setting is refused with `VALIDATION_ERROR`, never a caller-supplied value.

### F-BAL-06 — Low — A new baler arrives with no calibration stamp and is overdue on day 1

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (336: capability map covers only `plant→planter`, `spray→sprayer`, `harvest→combine`), `src/farmbench/tools/registry/machinery.ts#buy_machine` (`calibrationDays` stamped only by that map or `kitCalibrationDays`), `src/farmbench/engine/calibration.ts#calibrationOverdue` (undefined stamp → `true`).
- **Observation:** a brand-new baler (`capabilities: ['bale_straw','bale_forage']`) receives no `calibrationDays` stamp, so `calibrationOverdue('baler', undefined, now)` is `true` on day 0 and the first bale carries the 6% baler-calibration loss until the agent pays for `calibrate_equipment { kind: 'baler' }`. New planters/sprayers/combines are stamped calibrated at delivery. `get_machinery_status` does publish `calibration.overdueKinds`, so the state is observable.
- **Why it matters:** an agent that buys a new baler and follows the "new kit is ready" convention is docked 6% bale quality on the first pass. The asymmetry with planters/combines is hidden.
- **Fix:** add `bale_forage`/`bale_straw → 'baler'` (and `mow_forage → 'mower'`) to `deliveredCalibrationDays` so a new unit arrives calibrated, matching the planter/combine convention; or document the day-1 calibration requirement in `get_machinery_status`/the description.
- **Positive regression:** a newly bought baler reports `overdue: false` for `baler` on its delivery day and the first bale is not penalised.
- **Negative regression:** after 365 days the baler is overdue again and the 6% loss + notice return.

### F-BAL-07 — Low — Legacy 4%/yr auction constants remain exported though the live hammer uses 5%/yr

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` (0.04), `#AUCTION_MIN_AGE_FACTOR` (0.4), `#AUCTION_HOURS_SCALE` (4000) vs `#auctionRealisedGrossCents` (2058) and `#appraisalResaleCents` (`aging = min(0.4, ageYears × 0.05)`).
- **Observation:** the live hammer starts from `appraisalResaleCents` (condition once, wear `min(0.6, hours/5000)`, aging `min(0.4, ageYears×0.05)`, haircut 0.25) plus ±10% `AUCTION_MARKET_NOISE_PCT`. The old 4%/yr-to-0.4 curve is retained as exported constants with no live caller. The prompt itself still quotes the 4% figure.
- **Why it matters:** stale published constants invite an agent/reader to model a different depreciation curve than the engine charges.
- **Fix:** mark the legacy constants `@deprecated` (or remove them) and update `lat.md/machinery-labor.md#Acquisition and auctions` and the prompt to the live 5%/yr curve.
- **Positive regression:** a 10-year-old baler's auction basis reflects the 5%/yr curve to the 0.4 floor.
- **Negative regression:** no live settlement path reads the legacy constants.

### F-BAL-08 — Low — Yard fuel delivery floors the quoted price at 120¢; yard repair skill gate has an owner exemption and netNav omits parts

- **Evidence class:** `source-verified`.
- **Where (fuel):** `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (`Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)`), vs `src/farmbench/engine/machinery.ts#deliveredFuelPriceCentsPerL` (uses the quoted price directly).
- **Where (repair):** `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` — with `vendor: 'yard'` and no worker record the owner is exempt from the skill ≥0.5 floor; top-level `netNavCents` is computed from `costCents` (labour only) while the nested `repairQuote.netNavCents` uses `totalCents`.
- **Observation:** a macro-negative diesel quote below 120¢ is clamped up in the yard-delivery helper but not on the per-work-order burn price, so the shown quote and settlement disagree. On an owner-only farm the half-price yard repair runs without the stated skill gate; and the two published NAV figures for a yard repair disagree by `partsCents`.
- **Why it matters:** agent-visible pricing and NAV reconciliation drift on two paths the baler depends on (tractor diesel, baler repair).
- **Fix:** use the quoted per-litre price directly (guard only ≥0/≥1¢) in `fuelDeliveryCostCents`; require an employed skill ≥0.5 worker for `vendor: 'yard'` (or document the owner exemption); compute the top-level `netNavCents` from `repairQuote.totalCents`.
- **Positive regression:** a 100¢ diesel quote delivers at 115¢/L minus the bulk tier; owner-only yard repair refuses with a named code; `netNavCents` equals the NAV delta for dealer and yard repairs.
- **Negative regression:** a worker with skill <0.5 still gets `INSUFFICIENT_SKILL`; no spare-parts lot still yields `PARTS_UNAVAILABLE`.

### F-BAL-09 — Low — `lay_up_machine` schema advertises two arguments its handler never reads

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (1527) `inputSchema` declares `daysUntilFreeze` and `fuelLitres`; the handler reads only `machineId`/`machine_id`, `structureId`/`structure_id`, `dry_run`.
- **Observation:** these two keys are not classified in `src/farmbench/tools/input-schema-fallbacks.ts` (`COMMON_TOOL_ARG_KEYS` / `TOOL_ARG_KEYS_BY_NAME` / `AUDITED_TOOL_ARG_KEYS`). A caller sending them is refused, and the ignored-argument policy report sees declared-but-unclassified keys.
- **Why it matters:** the baler winter lay-up path (stage 8) has a schema that promises two knobs it silently refuses; the policy contract is broken.
- **Fix:** remove `daysUntilFreeze` and `fuelLitres` from the hand-written schema (or mark them echoed in `ignoredArgs` and add to `AUDITED_TOOL_ARG_KEYS`).
- **Positive regression:** `ignoredArgPolicyViolations(ignoredArgPolicyReport(TOOL_REGISTRY))` stays empty.
- **Negative regression:** an unknown property on `lay_up_machine` is still rejected with `VALIDATION_ERROR`.

### F-BAL-10 — Low — Underpowered-tractor refusal shares the generic `IMPLEMENT_INCOMPATIBLE` code

- **Evidence class:** `source-verified`.
- **Where:** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (894; power floor returns `code: 'IMPLEMENT_INCOMPATIBLE'` with a descriptive `reason`), `src/farmbench/tools/registry-work-order-activation.ts` (1577) and `src/farmbench/tools/registry/machinery-configure.ts` (390).
- **Observation:** the 75 hp floor is enforced and the reason string names the required and offered horsepower, but the code is the same `IMPLEMENT_INCOMPATIBLE` used for capability/header-mount/crop-scope mismatches. An agent keying on `code` cannot tell "underpowered" from "wrong implement" without parsing `reason`.
- **Fix:** add a dedicated `UNDERPOWERED_TRACTOR` code (or a `requiredPowerHp`/`tractorHp` structured data block) to the configure refusal while keeping the current reason text.
- **Positive regression:** binding the 1.5 m baler to a <75 hp tractor returns the dedicated code plus both horsepower values.
- **Negative regression:** an unknown attachment still returns `IMPLEMENT_INCOMPATIBLE`/`UNKNOWN_IMPLEMENT` as before.

## Scorecard of the items the prompt note flagged as resolved

| Note item | Current source check |
|---|---|
| COMMON-06 `recommendationId` in the closed `buy_machine` schema | Confirmed: `DEALER_HANDLER_ARG_KEYS.buy_machine` admits `recommendationId` (`input-schema-fallbacks.ts` 1559–1566). |
| COMMON-08 lay-up silent Night no-op | Confirmed: `lay_up_machine` returns `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`, posts one 8,500¢ ledger line; Night `applyMachineLayUp` also posts once. |
| Invariants only at effect/tick boundaries | Confirmed: `src/farmbench/runner/dispatcher.ts` calls `assertStateInvariants(nextState)` on post-invoke state (line 1660). |
| F-EQ-02 odometer only in realism ruleset | Confirmed: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally on every phase before the Night gate (line 2518, called at ~719). |
| Bale/forage loop resolved/live | Confirmed: `applyForageWorkOrderCompletion` is the live settlement authority; `bale_straw` converts residue to `straw-bedding` in `crop-operations.ts#applyFieldOperationCompletion`. |
| Baler calibration branch dead (Medium) | **Still open** — see F-BAL-04. |
| Curing windrow burns fuel before refusal (Medium) | **Still open (partially)** — see F-BAL-03. |

## Implementation status

Implemented on 2026-12-29/30 against the shared working tree (no commits). Verification commands are recorded in [verification.md](verification.md).

| Finding | Severity | Status | Files/symbols changed | Evidence |
|---|---|---|---|---|
| F-BAL-01 | High | Implemented and verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts` (`RECORDED_ONLY_CONTRACTOR_SERVICES`, baling settlement branch, `baleLotId`, booked `storageId`); `src/farmbench/engine/coop-system.ts` (`contractorBookingFieldEffect` baling branch, `settleDueContractorBookings` baling defer/settle); `src/farmbench/engine/state/record-state.ts` (`contractorSpec.storageId`); `lat.md/machinery-labor.md` | `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` → BALER-002 (hire mints lot + hay row, no owned machine worn; no windrow → `PREREQUISITE`, no charge); `bun test tests/contractor-hire-recorded-only.test.ts` → "baling hire settles a ready windrow into a real hay lot" (2 tests pass; 2 pre-existing harvest-contract tests in that file fail, unrelated to baling). |
| F-BAL-02 | Medium | Implemented and verified | `src/farmbench/engine/machinery.ts` (`usedMarketFullConditionBasisCents`); `src/farmbench/tools/registry/machinery.ts` (used purchase `fullConditionBasisCents`); `src/farmbench/engine/quote.ts` (`usedEquipmentNavMark` uses the same basis) | `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` → F-BAL-02 (used baler paid 1,837,500¢ carries resale 1,378,125¢ — exactly the 25% used-sale haircut, no cliff; sale quote equals resale); EQD-08 used NAV mark tests pass. |
| F-BAL-03 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/index.ts#requeueBlockedWorkOrder` clears `lastProgressTick`/`lastProgressHours` so the machinery wear/fuel pass no longer matches the refused order (the ledger reversal already existed) | `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` → F-BAL-03 + BALER-019 (requeue stamps cleared; one cost reversal). |
| F-BAL-04 | Medium | Implemented and verified | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` baler branch: dead `L-${order.id}` lot lookup and second quality debit removed; the `BALER_UNCALIBRATED` notice now discloses the settlement-time loss the single authority (`applyForageWorkOrderCompletion` → `baleForage`) already took | `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` → F-BAL-04 (uncalibrated baler docks quality exactly once, 90 → 84.6; source no longer contains the dead lookup). |
| F-BAL-05 | Medium | Implemented and verified | `src/farmbench/engine/state/foundation-seams.ts` (`BaleSettingsState`, `MachineConfigureState.baleSettings`); `src/farmbench/engine/calibration.ts` (`BALE_DENSITY_BOUNDS_KG_M3`, `BALE_DEFAULT_DENSITY_KG_PER_M3`, `baleSettingsQuantityFactor`); `src/farmbench/tools/registry/machinery-configure.ts` (`baleSize`/`baleDensityKgPerM3` validation + persistence); `src/farmbench/tools/input-schema-fallbacks.ts` (configure_machine args); `src/farmbench/engine/forage.ts` (`ForageLotRecord.baleSettings`, `baleForage` density factor, `applyForageWorkOrderCompletion` passes baler settings); `lat.md/crops.md` | `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` → F-BAL-05 (setting persists, stamps the lot, raises kg bounded; out-of-band density refused `VALIDATION_ERROR`); `lat check` no new errors from the added links. |
| F-BAL-06 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` adds `bale_forage`/`bale_straw → baler` and `mow_forage → mower` | `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` → F-BAL-06 (new baler `calibrationDays.baler` stamped, overdue false day 0, true at +365 d). |
| F-BAL-07 | Low | Already resolved in tree; verified | No source change needed: `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`, `AUCTION_HOURS_SCALE` are absent from `src/farmbench/engine/machinery.ts`; the live hammer uses `appraisalResaleCents` (5%/yr, 0.4 floor) | `bun test ...` → F-BAL-07 static check. |
| F-BAL-08 | Low | Already resolved in tree; verified | No source change needed: `fuelDeliveryCostCents` has no 120¢ floor and uses the quoted price; `repair_machine` computes top-level `netNavCents` from `quote.netNavCents`; the owner skill exemption is explicitly documented in the yard worker branch | `bun test ...` → F-BAL-08 (100¢ quote delivers at 115¢/L less the 2% 500 L tier; `netNavCents` equals `repairQuote.netNavCents`; skill gate present). |
| F-BAL-09 | Low | Already resolved in tree; verified | No source change needed: `lay_up_machine` input schema no longer declares `daysUntilFreeze`/`fuelLitres`; no ignored-arg policy violation exists for the tool | `bun test ...` → F-BAL-09 schema check; `ignoredArgPolicyViolations(ignoredArgPolicyReport(TOOL_REGISTRY))` contains no `lay_up_machine` entry (32 pre-existing violations across unrelated tools remain). |
| F-BAL-10 | Low | Implemented and verified | `src/farmbench/engine/machinery.ts#checkMachineConfigure` failure variant now carries `requiredPowerHp`/`offeredPowerHp`; `src/farmbench/tools/registry/machinery-configure.ts` and `src/farmbench/tools/registry-work-order-activation.ts` forward both values in the refusal `data`; `src/farmbench/engine/scheduler/machine-capability.ts` adds the same pair to both horse-power refusals (code stays `IMPLEMENT_INCOMPATIBLE` to keep the published contract other entities' tests rely on) | `bun test ...` → F-BAL-10 (60 hp tractor vs 75 hp baler returns `requiredPowerHp: 75`, `offeredPowerHp: 60` with the reason naming both). |

### Intentional behavior changes

- A `hire_contractor { service: 'baling' }` now costs the same locked rate but converts the live ready windrow into a real bale lot (previously cost-only). A field with no windrow now refuses with `PREREQUISITE` and charges nothing (previously charged and recorded). A future-booked baling window settles on its due day or defers while the windrow cures.
- A used machine's `fullConditionValueCents` is now the market basis derived from its used list price and minted condition/hours, so its day-one NAV is the list price less the 25% used-sale haircut (1,378,125¢ for the 1,837,500¢ baler) instead of 761,250¢. The dealer's disclosed `usedNavMark` uses the same helper.
- `configure_machine` accepts `baleSize` (`round`/`square`) and `baleDensityKgPerM3` (100–250) and persists them under `configure.baleSettings`; `baleForage` applies the bounded density factor and stamps the lot. With no setting the legacy bale maths is unchanged.
- A new baler/mower arrives calibrated at delivery (`calibrationDays` stamped), matching planters/sprayers/combines.
- `requeueBlockedWorkOrder` clears `lastProgressTick`/`lastProgressHours`, so a refused bale pass no longer wears or draws fuel from the bound machine.
- Underpowered-tractor refusals now include structured `requiredPowerHp`/`offeredPowerHp` alongside the existing reason text; the `IMPLEMENT_INCOMPATIBLE` code is intentionally retained.

### Golden/reference comparability impact

Not regenerated (out of scope per instructions). Any stored golden/reference hash captured before these changes that includes (a) a used-machine purchase, (b) a new baler/mower purchase (`calibrationDays` stamp), (c) a `hire_contractor` baling call, or (d) a configured baler bale setting will differ; runs using an owned-new baler with no bale settings and no used purchases remain numerically unchanged.
