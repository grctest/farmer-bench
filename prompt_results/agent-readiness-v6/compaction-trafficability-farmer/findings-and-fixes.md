# Findings and fixes

Re-derived from the current tree on 2026-12-29. Evidence class: `source-verified` (no runtime probe). Severity: Critical (core-loop blocker, state corruption, harness crash, money mint) · High (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · Medium (partial mechanic, hidden state, material agent friction) · Low (localized schema/document/helper drift).

No Critical finding was identified.

## High

### CT-04a — Drainage design is caller-chosen at a flat per-acre price (economically exploitable)

- **Where:** `src/farmbench/tools/registry/field-work.ts` (`install_tile` → `design` block and `tileInstallationCostCents(field.acres, system)`), `src/farmbench/engine/tile-drainage.ts#installTile`, `#validateTileSystem`, `#TILE_DESIGN_BOUNDS`.
- **What:** `install_tile` accepts `drainageCoefficientMmPerDay` from 1 to 50 and `spacingM`/`depthM` within bounds, but prices every design at `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre` (95,000 c/ac). `validateTileSystem` only checks the physical bounds. An agent can request 50 mm/day — 4.17× the 12 mm/day default — for the same cost, getting ~4× daily drainage (via `dailyTileDrainageMm`) and the full 0.25 `drainageTrafficabilityGain` immediately. The description says "at catalog cost".
- **Evidence:** `field-work.ts` lines where `design` is built from `DEFAULT_TILE_SYSTEM` and the loop overrides only `spacingM`, `depthM`, `drainageCoefficientMmPerDay`; `tileInstallationCostCents` = `acres * system.installCostCentsPerAcre`.
- **Fix:** In `install_tile`, price the design rather than only the acreage. Options, in order of preference: (a) remove `drainageCoefficientMmPerDay`/`spacingM`/`depthM` from the tool surface and use the published catalog design (the prompt asks for the catalog path); (b) scale `installCostCentsPerAcre` monotonically with the chosen coefficient, e.g. `baseRate * (0.6 + 0.4 * coefficient / 12)`, and expose the quoted cost in the result and `get_drainage_risk`; (c) publish a small closed catalog of tile systems with distinct prices. Also record the chosen `system` in the `structures` NAV valuation (already uses `drainage.tile.installCostCentsPerAcre`, so pass the priced system into `installTile`).
- **Positive regression:** a `install_tile` call with `drainageCoefficientMmPerDay: 50` is either refused (`VALIDATION_ERROR`) or quotes a proportionally higher `costCents` than the default 12; the ledger debit and NAV valuation match the quoted price; `get_drainage_risk.effectiveDrainageMmPerDay` reflects the bought design.
- **Negative regression:** the default `install_tile` (no design args) still charges 95,000 c/ac and installs the 12 mm/day design; a non-finite or out-of-bounds coefficient still returns `VALIDATION_ERROR` without a ledger posting or state change.

### CT-04 — Tile-reopened trafficability is not honoured by `plant_field` or `start_work_order operation=till`

- **Where:** `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (both whole-field and zoned checks), `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (the `workWindowGateForOrder` call), `src/farmbench/engine/agronomy.ts` (the `trafficable` assignment), `src/farmbench/engine/tile-drainage.ts#tileReopensField`.
- **What:** the agronomy tick sets `field.trafficable = !floodActive && (isTrafficable(soil) || tileReopensField(...))`, and the observation/scheduler use that persisted boolean. But `plant_field` requires `soilTrafficabilityReason(field.soil) === 'trafficable'` *in addition* to `field.trafficable`, and `start_work_order` passes raw `isTrafficable(field.soil)` into `workWindowGateForOrder`. A field that a tile has reopened (exactly the 0.85–0.95 PAW band the persona is trying to exploit) is reported `trafficable:true` yet refused at booking with `FIELD_NOT_TRAFFICABLE` / `TRAFFICABILITY`. Planting and tillage — the two passes that create the seedbed — can never benefit from drainage reopening. `harvest_field` and `spray_field` do honour `field.trafficable`.
- **Evidence:** planting gate `(!field.trafficable || soilTrafficBlock !== 'trafficable') && !trafficOverride`; generic gate `workWindowGateForOrder(state, operation, isTrafficable(field.soil) || trafficOverride)`.
- **Fix:** replace both raw-soil predicates with the single persisted `field.trafficable` (the scheduler's own gate) and expose the assessment reason from `soilTrafficabilityReason` only as an explanation. Add one shared helper, e.g. `trafficabilityForField(field)` in `src/farmbench/engine/soil.ts`, and call it from planting, harvest, spray, generic order booking and the scheduler dispatch path.
- **Positive regression:** build a field with a tile whose excess water is within one design-day (`tileReopensField` true) — `plant_field` and `start_work_order operation=till` succeed (or queue), not `FIELD_NOT_TRAFFICABLE`; `get_field_status.trafficable` and `trafficabilityReason` agree.
- **Negative regression:** a genuinely saturated untied field (no tile) still returns `FIELD_NOT_TRAFFICABLE` for plant and `TRAFFICABILITY` for till; frozen ground (`temperatureC < 2`) is still refused even with tile.

## Medium

### CT-01 — No single shared trafficability gate covers every operation (remains open)

- **Where:** `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry-work-orders.ts#createOperationWorkOrder`, `tools/work-window-gates.ts#workWindowBlock`, `engine/scheduler/index.ts#workWindowGateForDispatch`.
- **What:** four different predicates decide the same question (see stage 02). The prompt explicitly asks to verify a shared gate; it does not exist.
- **Fix:** as CT-04 — one `trafficabilityForField(field)` predicate consumed by every booking and dispatch path, with `workWindowBlock` delegating to it.
- **Positive regression:** for the same field state, `plant_field`, `harvest_field`, `spray_field` and `start_work_order operation=till` all return the same trafficability refusal code and data shape.
- **Negative regression:** changing soil/tile state changes all four identically; the scheduler pause reason matches the booking refusal reason.

### CT-02 — `trafficOverride:true` has no capability or variance prerequisite (remains open)

- **Where:** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` (persists the flag), `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`.
- **What:** any agent can pass `trafficOverride:true` on any ground; the only consequence is extra wear/fuel. There is no capability gate (e.g. track-laying / low-ground-pressure configuration, an operator specialty, or a documented variance), so the decision is never bounded by the operator's kit.
- **Fix:** in `createOperationWorkOrder` (single place), require a small state-derived prerequisite (for example an operator with a published `low_ground_pressure` capability or a machine configuration flag) before honouring `trafficOverride`; otherwise return a refusal naming the enabling tool/configuration, and echo the flag in `ignoredArgs`.
- **Positive regression:** a standard opening fleet with `trafficOverride:true` is refused with a specific code and an enabling hint; wear/fuel are unchanged.
- **Negative regression:** a field with the prerequisite configuration still takes the ×1.5 wear / +10% fuel and is allowed to work saturated ground.

### CT-03 — `spray_field` advertises but silently ignores `trafficOverride`

- **Where:** `src/farmbench/tools/registry/field-work.ts` (the `spray_field` invoke calling `workWindowBlock(state, fieldId, 'spray')` without the override), `src/farmbench/tools/input-schema-fallbacks.ts` (shared `COMMON_TOOL_ARG_KEYS` makes `trafficOverride` appear in the provider schema).
- **What:** the provider schema presents `trafficOverride` for `spray_field`, but the handler never reads it and returns `PRECONDITION_FAILED / WORK_WINDOW_CLOSED / TRAFFICABILITY` with no `ignoredArgs`. That breaks the project's ignored-argument policy and silently ignores an explicit acknowledgement.
- **Fix:** either thread `input['trafficOverride'] === true` into `workWindowBlock` (and into `createSprayWorkOrder` → `createOperationWorkOrder`, so it is priced and persisted like the others), or declare it unsupported for `spray_field` and echo it as `ignoredArgs` when present.
- **Positive regression:** with the flag wired, a spray on saturated ground with `trafficOverride:true` books (with the override cost) or, if not wired, returns `ignoredArgs: ['trafficOverride']`.
- **Negative regression:** omitting the flag still refuses with `WORK_WINDOW_CLOSED` and no cost posting.

### CT-13 — Harvest re-applies a hidden wet compaction uplift

- **Where:** `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` (the `wetUplift` branch calling `compactionUplift`), `src/farmbench/engine/crop-completion-harvest.ts` (harvest settlement), `src/farmbench/engine/observe-views.ts` (explain).
- **What:** when a field has `compaction > 0`, the harvest grading factor adds a second `compactionUplift` derived from live WFPS, so the drag is not fully visible from `get_field_status.compaction`. It is bounded (yield factor floors at 0.75) but an agent cannot reconcile the grade to the published field state.
- **Fix:** either publish the settlement uplift field explicitly in the field observation (e.g. `compactionSettlementUplift` beside `compaction`), or remove the second application and keep compaction as the single persisted term.
- **Positive regression:** `get_field_status` publishes the exact factor used at harvest; a hand-computed `compactionYieldFactor` matches the settlement.
- **Negative regression:** a dry field's grading factor is unchanged; the 0.75 floor still holds.

### CT-10 — `start_work_order operation=till` uses the raw-soil gate (sub-case of CT-04)

- **Where:** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` line with `isTrafficable(field.soil) || trafficOverride`.
- **Fix / regressions:** same as CT-04.

## Low

### CT-05 — `trafficabilityReason` contradicts `trafficable` after tile reopening

- **Where:** `src/farmbench/tools/registry/observability.ts#getFieldStatus` and `#getDrainageRisk` (`trafficabilityReason: soilTrafficabilityReason(field.soil)`), `src/farmbench/engine/observe.ts#buildObservation`.
- **Fix:** derive the reason from the same tile-aware predicate (e.g. `soilTrafficabilityReason` plus a `tileReopened: true` note), or return reason `'trafficable'` whenever `field.trafficable` is true.
- **Positive regression:** a tile-reopened field returns `trafficable:true`, `trafficabilityReason:'trafficable'` (and optionally `reopenedByTile:true`).
- **Negative regression:** an untied saturated field still returns `trafficable:false`, `trafficabilityReason:'saturated'`.

### CT-06 — `get_field_microclimate` omits the harvest window

- **Where:** `src/farmbench/tools/registry/observability.ts#getFieldMicroclimate`.
- **Fix:** include `harvest` alongside `spray` and `outdoor` (both are already produced by `assessWorkWindow`).
- **Positive regression:** the read returns `workWindow.harvest.status/code/enablingTool`.
- **Negative regression:** existing spray/outdoor fields are unchanged.

### CT-08 — Tile condition never degrades across years

- **Where:** `src/farmbench/engine/automation.ts#advanceDrainageNight` (the `upkeep` helper adding `TILE_CONDITION_DECAY_PER_YEAR` back on day 1), `src/farmbench/engine/tile-drainage.ts#decayTileCondition`.
- **Fix:** charge maintenance as a decision or gate the condition restoration on the maintenance payment actually clearing; otherwise do not offset the decay.
- **Positive regression:** an unpaid or declined maintenance year leaves the persisted condition decayed.
- **Negative regression:** a paid day-1 maintenance restores the decayed point as documented.

### CT-09 — Inconsistent missing-field error codes

- **Where:** `install_tile` (`VALIDATION_ERROR`), `repair_tile` (`NOT_FOUND`), `manage_water_ops` (`NOT_FOUND`/`UNKNOWN_FIELD`).
- **Fix:** use `UNKNOWN_FIELD` for a missing field and `NOT_FOUND` only for a missing sub-record (e.g. no drainage seam), and test all three.
- **Positive regression:** all three tools return `UNKNOWN_FIELD` for an unknown `fieldId`.
- **Negative regression:** existing known-field drain ≥ behaviour is unchanged.

### CT-11 — `set_tillage_system` has no friction against policy churn

- **Where:** `src/farmbench/tools/registry/field-work.ts#set_tillage_system`.
- **Fix:** if policy churn is undesirable, record a dated change and cap or price the change; otherwise document the free switch in the description.
- **Positive regression:** changing policy twice in one phase is either recorded or refused as documented.
- **Negative regression:** the first set of a policy still succeeds with no cost.

### CT-12 — Field read does not publish the active tillage system

- **Where:** `src/farmbench/tools/registry/observability.ts#getFieldStatus`, `observe.ts`.
- **Fix:** include `tillageSystem` in the field row.
- **Positive regression:** after `set_tillage_system`, `get_field_status` returns the chosen system.
- **Negative regression:** fields without a policy report `undefined`/`conventional` as documented.

### CT-14 — `manage_work_windows action=enable` is a no-op on default runs

- **Where:** `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries`, `src/farmbench/engine/weather.ts#createClimateSystem`.
- **Fix:** report `enabled` in the read and align the description: enabled by default; `enable` is an idempotent opt-in for runs where `workWindows` was disabled.
- **Positive regression:** `manage_work_windows action=read` reports whether the seam is active.
- **Negative regression:** `enable` on an already-enabled seam still returns `OK` with no state change.

### CT-15 — Annual tile maintenance is unconditional and can drive cash negative

- **Where:** `src/farmbench/engine/automation.ts#advanceDrainageNight` (the `postLedgerEntry` for `Drainage annual maintenance`).
- **Fix:** settle maintenance through the standard obligation/affordability path (or record an obligation on insufficient cash) rather than an unconditional ledger debit.
- **Positive regression:** a cash-short farm records an obligation instead of an unrestricted negative balance.
- **Negative regression:** a funded farm still pays the same maintenance on day 1.

## Historical note

`CT-03` (previously: `applyTileBlowout` not called from `agronomy-field-weather.ts` and `repairTileBlowout` living in `tile-drainage.ts`) is **resolved** in current source: `settleFieldWeatherAndSoil` calls `applyTileBlowout`, stamps the once-per-season key, emits `NOTICE-TILE-BLOWOUT` and queues a repair work order; `repairTileBlowout` is exported from `tile-drainage.ts`. That earlier finding ID has been reused here for the spray silent-ignore issue — the previous `CT-03` is closed.

## Implementation status (2026-12-30)

All findings in scope are **Implemented and verified**. New regression suite: `tests/unit/v6-compaction-trafficability-farmer.test.ts` (15 tests, `bun test tests/unit/v6-compaction-trafficability-farmer.test.ts` → 15 pass / 0 fail).

- **CT-01 (Medium) — Implemented and verified.** Files/symbols: `src/farmbench/engine/tile-drainage.ts#fieldWorkable` / `#fieldTrafficableForWork` (shared tile-aware predicate), consumed by planting (`registry-work-order-planting.ts`), harvest/spray (`work-window-gates.ts#workWindowBlock`), generic orders (`registry-work-orders.ts#createOperationWorkOrder`), scheduler dispatch (`scheduler/index.ts#workWindowGateForDispatch`), contractor/coop tillage (`tools/registry/machinery/hire-contractor.ts`, `engine/coop-system.ts`). Residual raw `isTrafficable(field.soil)` gates replaced with `fieldWorkable`. Test: CT-04/CT-10 plant + till tile-reopen cases; `fieldTrafficabilityReason` consistency cases. Intentional behavior change: contractor/coop tillage now honours tile reopening consistently with booking/dispatch.
- **CT-02 (Medium) — Implemented and verified.** Files/symbols: `src/farmbench/engine/machinery.ts#LOW_GROUND_PRESSURE_MAX_TYRE_KPA`, `#hasLowGroundPressureTyres`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` refuses `TRAFFIC_OVERRIDE_NOT_EQUIPPED` (outer code `PRECONDITION_FAILED`, `enablingTool: 'configure_machine'`, `ignoredArgs: ['trafficOverride']`) when `trafficOverride` is used on non-workable ground without a low-ground-pressure machine. Test: CT-02 standard fleet refused, then `configure_machine { tyrePressureKpa: 60 }` allows the order. Intentional behavior change: `trafficOverride` now requires a machine configured at `tyrePressureKpa <= 80`; stale test fixture in `tests/unit/engine/w8-environmental-readiness.test.ts` updated to configure `tyrePressureKpa: 60`.
- **CT-03 (Medium) — Implemented and verified.** Files/symbols: `src/farmbench/tools/registry/field-work.ts` `spray_field` now passes `input['trafficOverride'] === true` into `workWindowBlock(state, fieldId, 'spray', ...)`, which flows through `createSprayWorkOrder` → `createOperationWorkOrder` so the flag is persisted and priced. Test: CT-03 refuses without override, then honours the override (no `WORK_WINDOW_CLOSED/TRAFFICABILITY`).
- **CT-04 (High) — Implemented and verified.** Files/symbols: `registry-work-order-planting.ts#createPlantingWorkOrder` and `registry-work-orders.ts` use `fieldWorkable` rather than raw `soilTrafficabilityReason`/`isTrafficable`. Test: CT-04/CT-10 plant and till succeed on a tile-reopened field.
- **CT-04a (High) — Implemented and verified.** Files/symbols: `tile-drainage.ts#tileInstallRateCentsPerAcre` / `#tileInstallationCostCents` scale per-acre install price with chosen `drainageCoefficientMmPerDay`; `install_tile` prices the design and NAV uses the same `tileInstallationCostCents(acres, tile)`. Test: CT-04a 24 mm/day costs exactly twice the 12 mm/day base and out-of-bounds 51 mm/day returns `VALIDATION_ERROR`; existing `tests/unit/engine/controlled-drainage-remediation.test.ts` covers 18 mm/day pricing.
- **CT-05 (Low) — Implemented and verified.** Files/symbols: `src/farmbench/engine/observe-views.ts#fieldTrafficabilityReason` now calls `fieldTrafficableForWork`, so a tile-reopened field reports `trafficable` while an untied saturated field still reports `saturated`/`frozen`. Test: CT-05 both positive and negative cases. Intentional behavior change: `get_field_status`/`get_drainage_risk` reason follows the tile-aware authority.
- **CT-06 (Low) — Implemented and verified.** Files/symbols: `src/farmbench/tools/registry/observability.ts#getFieldMicroclimate` now publishes `workWindow.harvest` alongside spray/outdoor. Test: CT-06.
- **CT-08 (Low) — Implemented and verified.** Files/symbols: `src/farmbench/engine/automation.ts#advanceDrainageNight` applies `effects.decayed` without the old same-day restoration, so tile condition decay persists. Test: CT-08 day-1 decay leaves `tileCondition < 1`.
- **CT-09 (Low) — Implemented and verified.** Files/symbols: `src/farmbench/tools/registry/field-work.ts#install_tile` and `src/farmbench/tools/registry/infrastructure.ts#repair_tile` now return `UNKNOWN_FIELD` for an unknown field; `repair_tile` still returns `NOT_FOUND` for a known field with no drainage seam, and `manage_water_ops` already did the same. Test: CT-09 (three tools return `UNKNOWN_FIELD`; known field with no seam returns `NOT_FOUND`). Intentional behavior change: install_tile missing-field code changed from `VALIDATION_ERROR` to `UNKNOWN_FIELD`.
- **CT-10 (Medium) — Implemented and verified.** Same root cause/fix as CT-04; `start_work_order operation=till` now uses `fieldWorkable`. Test: CT-04/CT-10 till case.
- **CT-11 (Low) — Implemented and verified.** Files/symbols: `src/farmbench/engine/state/field-state.ts` adds `tillageSystemChangedYearIndex` / `tillageSystemChangedDay`; `src/farmbench/tools/registry/field-work.ts#set_tillage_system` records them and echoes `previousSystem`/`changed`/`changedDay`; description documents the free, dated switch. Test: CT-11/CT-12. Intentional behavior change: policy switches are now dated on the field and disclosed.
- **CT-12 (Low) — Implemented and verified.** `get_field_status` publishes `tillageSystem` (`observability.ts`, already present); test CT-11/CT-12 verifies it after `set_tillage_system`.
- **CT-13 (Medium) — Implemented and verified.** Files/symbols: `src/farmbench/engine/soil-grading.ts#compactionSettlementUplift` exported and used by `soilGradingQualityFactor`; `src/farmbench/tools/registry/observability.ts#getFieldStatus` and `src/farmbench/engine/observe-views.ts` publish `compactionSettlementUplift` beside `compaction`. Test: CT-13 disclosure and grading-factor reconciliation. Intentional behavior change: adds a new disclosed field; harvest math unchanged.
- **CT-14 (Low) — Implemented and verified.** Files/symbols: `src/farmbench/tools/registry/work-windows.ts#manage_work_windows` `action=read` now returns `enabled` (`state.extendedSystems?.workWindow !== undefined`); description aligned (default-enabled; `enable` idempotent). Test: CT-14.
- **CT-15 (Low) — Implemented and verified.** Files/symbols: `src/farmbench/engine/automation.ts#advanceDrainageNight` now settles annual maintenance through `payOrAccrue` with `onceKey: drainage-maintenance:<yearIndex>`, so a shortfall accrues to `accounts_payable` instead of driving cash negative. Test: CT-15 (cash stays non-negative; accounts payable carries the charge; ledger memo posted).

Not regenerated: no golden/reference artifacts were regenerated. `lat.md/scheduler.md` and `lat.md/land-water.md` updated to match the implemented CT-02 and CT-15 behavior.
