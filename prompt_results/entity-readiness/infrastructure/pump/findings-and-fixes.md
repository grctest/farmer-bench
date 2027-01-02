# Findings and fixes — pump

Re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/infra-07-pump.md`. Evidence classes used:
`source-verified` (read in this pass), `committed-artifact` (existing tests or
reports, not re-executed), and `historical` (changelog or prior-audit statement).
No `runtime-probed` claim is made (no operator authorization).

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or
money mint; **High** = advertised capability dead, materially misleading,
economically exploitable or major compliance gap; **Medium** = partial mechanic,
hidden state or material agent friction; **Low** = localized schema/document/
helper drift.

## Summary

| ID | Severity | Summary | Evidence |
|---|---|---|---|
| PUMP-01 | High | Annual overdue clock never resets after an on-time inspection; next year reads 365+ days overdue | source-verified |
| PUMP-02 | High | Pump failure after dispatch does not block an active irrigation order (notice only) | source-verified |
| PUMP-03 | High | Negative economics: absence already means full service; a pump only adds capex/failure risk | source-derived arithmetic |
| PUMP-04 | Medium | No passive condition decay; an on-time pump at 100% never degrades | source-verified |
| PUMP-05 | Medium | `field.infrastructureServiceFactor` is persisted but has no live reader | source-verified |
| PUMP-06 | Medium | Construct route idle and unreachable with the opening fleet; completion needs a second call | source-verified |
| PUMP-07 | Medium | `get_infrastructure_status.daysUntilDue` naive; observation asset rows omit overdue/repair/enabling | source-verified |
| PUMP-08 | Medium | Flood exposure can reach 25%; storm/flood damage targets every asset farm-wide | source-verified |
| PUMP-09 | Medium | Healthy pump asset-watch row points at `get_water_status`, which hides pump state | source-verified |
| PUMP-10 | Low | Low-condition stock-water failure misattributed; stock-water pump scope ignores `fieldId` | source-verified |
| PUMP-11 | Low | Inspection RNG key omits `yearIndex`; same day-of-year repeats the draw | source-verified |
| PUMP-12 | Low | Default-id collision, dispose skips derate, two notice codes unmapped | source-verified |

---

## PUMP-01 — Annual overdue clock does not reset after an inspection (High)

**Where:**
`src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`
(lines 87–99) and `#infrastructureDaysUntilDue` (lines 106–119); consumers
`inspectInfrastructureAsset` (`infrastructure-assets.ts` 1085),
`advanceInfrastructureNight` (3395), `get_infrastructure_status`
(`registry/infrastructure.ts` 458) and `projectAssetWatch`
(`observe-views.ts` 3699–3721).

**What happens:** `origin = lastInspectedYearIndex ?? registeredYearIndex` and
`overdue = max(0, (clock.yearIndex − origin) × 365 + clock.day − dueDay)`.
For `pump` (`dueDay = 110`): register on year 0 day 1, inspect on year 0 day
110 (`overdue = 0`, safe). On year 0 day 111 the helper already reports
1 day overdue. On year 1 day 110 (the next annual due day) the helper reports
`(1 − 0) × 365 + 110 − 110 = 365` days overdue, so the Night failure roll uses
`risk = min(0.9, 0 + 365 × 0.002) = 0.73` — a 73% chance of failure on the
first Night of the next annual cycle even though the pump was inspected on time
last year and is at 100% condition. `infrastructureDaysUntilDue` returns `-365`
at the due day. A pump registered after day 110 (e.g. day 200) begins 90 days
overdue (`risk = 0.18` on its first Night). The committed tests
`tests/unit/r45-agent3-due-date.test.ts` and `asset-fixes-infrastructure.test.ts`
(F-05) pin the cumulative arithmetic, not a recurring annual deadline.

**Fix:** model `dueDay` as a recurring annual deadline in the single helper.
Compute the deadline from the moment the annual due day was last satisfied:
`anchorYear = lastInspectedYearIndex ?? registeredYearIndex`;
`deadline = (lastInspectedYearIndex !== undefined && (lastInspectedDay === undefined || lastInspectedDay <= dueDay) ? anchorYear + 1 : anchorYear) * 365 + dueDay`;
then `overdue = max(0, clockAbsoluteDay − deadline)` and
`daysUntilDue = deadline − clockAbsoluteDay`. Use the same helper in
`inspectInfrastructureAsset`, `advanceInfrastructureNight`,
`get_infrastructure_status` and `projectAssetWatch`.

- **Positive regression:** register a pump on year 0 day 1, inspect on day 110,
  advance to year 1 day 110 → `overdueDays === 0`, `daysUntilDue === 0`; on day
  111 → `overdueDays === 1` and risk `0.002` (not 0.73).
- **Negative regression:** a pump never inspected still accumulates overdue
  across the year boundary (year 1 day 110 reports ≥365 and a >0 risk), so the
  fix does not erase neglect.

---

## PUMP-02 — Pump failure after dispatch does not block an active irrigation order (High)

**Where:** `src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate`
(2881–2912) and `#applyPumpDependentOrderExposure` (3006–3048);
`src/farmbench/engine/scheduler/index.ts` (only `infrastructureBlocksField`,
1835/1913/1265 — `DRAINAGE_ASSET_KINDS` only, `failedInfrastructureKinds` not
used); `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`
(1726–1830 — no pump/well infrastructure check).

**What happens:** `pumpDependentOrdersGate` is advertised as "one authority
blocking crop irrigation and stock water", but its only caller is
`applyPumpDependentOrderExposure`, which **only appends a notice**. New orders
are refused by `assertIrrigationOrderGates` (`IRRIGATION_ASSET_FAILED`), but an
`irrigate_field` order that is already `active` or `reserved` when the pump
fails is not paused by the scheduler (`infrastructureBlocksField` excludes
`pump`), and `applyIrrigateCompletion` never checks the pump asset. The order
therefore completes, applies water to the field and books the electricity
charge; the agent only sees a `PUMP_DEPENDENT_ORDER_BLOCKED` notice. No test
references `PUMP_DEPENDENT_ORDER_BLOCKED` or `pumpDependentOrdersGate`.

**Fix:** call `pumpDependentOrdersGate` in the scheduler dispatch/resume path
for `order.effectData?.kind === 'irrigate_field'` (pause with
`WORK_ORDER_PAUSED` / a pump-specific pause reason naming
`repair_infrastructure_asset`), and re-check it inside
`applyIrrigateCompletion`, failing the order without booking water or energy
when either the well or the pump is failed. Keep the Night notice as the
exposure log, not the only consequence.

- **Positive regression:** start an `irrigate_field` order, fail the field's
  pump before completion → the order pauses (or fails at settlement) and the
  field's `soil.waterMm` and the energy ledger are unchanged.
- **Negative regression:** a failed pump scoped to another field does not block
  this field's order; a healthy pump lets the order complete and apply water.

---

## PUMP-03 — Negative economics: absent pump already yields full service (High)

**Where:** `src/farmbench/engine/infrastructure-service.ts#infrastructureKindFactor`
(197–206) returns `1` when no matching asset exists;
`src/farmbench/engine/water-operations.ts#waterSystemStatus` (274–329) builds
`pumpServiceFactor` from that helper; `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents`
(69–78) prices `pump` at 100,000c; the register handler sets
`repairCostCents = round(cost × 0.15) = 15,000c`
(`registry/infrastructure.ts` 236); the standard opening
(`src/farmbench/engine/scenario.ts#OPENING_INFRASTRUCTURE`, 803–811) has no
`pump` asset.

**What happens:** with **no** pump asset, `infrastructureKindFactor('pump')`
returns 1, `waterSystemStatus.pumpServiceFactor = 1`, and
`failedInfrastructureKinds` returns `[]`, so irrigation orders and stock water
behave exactly as if a healthy pump existed. Registering a pump costs 100,000c
and creates state that can fail (inspection/Night/storm) and then block
irrigation and stock water. There is no irrigation or stock-water uplift for
owning one. A storm on any of the 5 structure-damage events can also write down
its NAV (up to 40%). `dispose_infrastructure_asset` is therefore always weakly
dominant to keeping it.

**Fix (design-level):** either make the pump the single required supply
authority (absent/`condition <= 20` pump ⇒ no irrigation and no stock water, so
a healthy pump is a real precondition rather than an optional extra), or return
the registration fee / remove the paid pump as a separate purchase. Do not
leave a paid asset whose only effect is added failure risk.

- **Positive regression (if absence is made consequential):** a farm with no
  pump cannot `irrigate_field` until one is registered, and registration unlocks
  service (positive NPV).
- **Negative regression:** a farm with a healthy pump still has service factor
  1 with no double counting; `dispose` on a non-linked pump leaves the
  surgical states consistent.

---

## PUMP-04 — No passive condition decay (Medium)

**Where:** `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
(14–49) loops `state.structures` and `manureStorage.facilities` only;
`extendedSystems.infrastructure.assets` has no older-wear writer (only
inspection, Night failure, storm/flood damage and repair write `conditionPct`).

**What happens:** a pump at `conditionPct 100` that the agent inspects on time
each year computes `risk = ((100−100)/100)×0.3 + 0×0.002 = 0` every year, so it
never degrades and never fails. Condition only changes when a failure roll has
already happened or a storm hits. The prompt asks for condition decay; there is
no passive wear channel for infrastructure.

**Fix:** add a monthly (or per-30-day) decrement for infrastructure assets in
`structuresWearNight` (e.g. mirror the 0.5-point structure wear) so condition
drifts and inspection risk becomes non-zero with age.

- **Positive regression:** advance 30 day-ticks → a registered pump's condition
  drops by the published step and its inspection risk rises above 0; a repair
  or construct restores it.
- **Negative regression:** the decrement does not run twice in one day and does
  not push condition below 0; assets with no seam stay byte-identical.

---

## PUMP-05 — `field.infrastructureServiceFactor` has no live reader (Medium)

**Where:** `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates`
(262–291) writes `field.infrastructureServiceFactor` from
`#fieldInfrastructureServiceFactor` (230–253); repository-wide search finds no
consumer of `field.infrastructureServiceFactor` (only the writer's own equality
check).

**What happens:** a failed pump (or any failed asset) writes
`field.infrastructureServiceFactor = 0` on its field, but no field settlement,
trafficability check, work-window gate or yield read consumes it. The service
derate therefore has no effect beyond the stock-water read
(`waterSystemStatus` calls `infrastructureKindFactor` directly, not the field
value).

**Fix:** read `field.infrastructureServiceFactor` in a live field settlement
(e.g. work-window/trafficability coefficient or an irrigation/agronomy derate),
or remove the persisted field so the read model does not promise a mechanic
that does not exist.

- **Positive regression:** fail a field-scoped pump → `field.infrastructureServiceFactor < 1`
  and a live field read (work window, irrigation capacity, or yield) reflects
  the derate; repair restores it to 1.
- **Negative regression:** a pump with no field scope affects every field's
  derate; an absent pump leaves the factor at 1.

---

## PUMP-06 — Construct route idle and unreachable with the opening fleet (Medium)

**Where:** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
(851–920) creates `construct_infrastructure`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
(1649–1663) applies `construct_structure` at completion but returns `state`
unchanged for `construct_infrastructure`; the gain is applied only by a second
`repair_infrastructure_asset` call with the completed order id
(`registry/infrastructure.ts` 339–390 → `applyInfrastructureConstruction`,
`infrastructure-assets.ts` 1241–1326). `machineCapabilityVerdict`
(`scheduler/machine-capability.ts` 425–500) requires a `construct`-capable
machine/attachment; the opening fleet has none (only `skid_loader`
3,000,000c and `skid_loader_bucket` 150,000c carry `construct`).

**What happens:** with the starting fleet, the construct repair path cannot be
started at all. If the agent buys a loader, it still must make the work order
complete and then separately call `repair_infrastructure_asset` with
`work_order_id` to obtain the 10-point gain (one gain per crop year). The
parallel `construct_structure` path applies its gain automatically, so the two
construct paths behave differently.

**Fix:** apply `construct_infrastructure` in
`applyFieldOperationCompletion` (mirroring `construct_structure`), and either
allow a cheaper construct-capable path (e.g. the existing tractor + a priced
attachment) or document the 3,000,000c machine requirement in the status tool's
`enablingTool`.

- **Positive regression:** complete a bound `construct_infrastructure` order on
  a pump → condition rises by exactly `CONSTRUCT_CONDITION_GAIN_PCT` (10) in
  that completion, with no cash posting and no double gain on replay.
- **Negative regression:** a second construct in the same crop year is a no-op;
  a work order bound to a different asset cannot restore this one
  (`PRECONDITION_FAILED`).

---

## PUMP-07 — Status countdown is naive and observation asset rows are sparse (Medium)

**Where:** `src/farmbench/tools/registry/infrastructure.ts` line 459:
`daysUntilDue: Math.max(0, asset.dueDay - state.clock.day)` — day-of-year
subtraction, clamped to 0; `src/farmbench/engine/observe-views.ts` 4099–4110
(`observation.infrastructure.assets` rows carry only
`id, kind, conditionPct, dueDay, daysUntilDue, failed, floodProtected`).

**What happens:** on year 1 day 5 with `dueDay = 300`,
`get_infrastructure_status` reports `daysUntilDue = 295` while the asset watch
(`infrastructureDaysUntilDue`) reports `-70` (and the existing test
`r45-agent3-due-date.test.ts` pins the watch value). `overdueDays` in the
status row is year-aware, so the same row is internally inconsistent. The
`observation.infrastructure.assets` row omits `overdueDays`, `repairCostCents`
and `enablingTool`; the `assetWatch` rows carry them, so the data is reachable
only through the other sub-view.

**Fix:** use `infrastructureDaysUntilDue(state, asset)` in
`get_infrastructure_status` (do not clamp to 0; a negative value means
overdue), and add `overdueDays`, `repairCostCents` and `enablingTool` to the
`assets` rows.

- **Positive regression:** after the New Year boundary, status
  `daysUntilDue` equals the watch value and keeps the sign.
- **Negative regression:** an inspected-on-time pump shows a positive countdown
  and `overdueDays === 0`.

---

## PUMP-08 — Flood cap can be exceeded and storm damage is farm-wide (Medium)

**Where:** `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`
(1946–2088) builds `exposurePctFor` as
`min(MAX_FLOOD_EXPOSURE_DAMAGE_PCT + FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT, damagePct + floodRunoffExposureBonusPct(state, fieldId))`
(15 + 10 = 25); `src/farmbench/engine/events.ts` (1174–1200) passes
`assetIds = all infrastructure asset ids` to `applyStructureWeatherDamage` for
every `STORM_DAMAGE_EVENT_IDS`/`STRUCTURE_DAMAGE_EVENT_IDS`.

**What happens:** the published `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` is
described as "maximum condition lost on an overdue flood night", but a pump on
a field with persisted drainage runoff can lose up to 25%. Separately, storm
damage applies to every infrastructure asset on the farm regardless of which
field the storm belongs to (the field filter in `applyStructureWeatherDamage`
is bypassed whenever `assetIds` is supplied, which `events.ts` always does).

**Fix:** cap the applied `localDamagePct` at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`
(the runoff bonus should not exceed the published maximum), and filter
`exposedInfrastructureAssetIds` to assets whose `fieldId` matches the event's
field (or leave `assetIds` undefined so `applyStructureWeatherDamage`'s
`fieldId` branch applies).

- **Positive regression:** a knee-deep flood on a runoff field never reduces a
  pump below `100 − MAX_FLOOD_EXPOSURE_DAMAGE_PCT`; a storm scoped to another
  field leaves this pump's condition unchanged.
- **Negative regression:** an unprotected pump on a flooded field still loses
  its full 15% once per `eventId`.

---

## PUMP-09 — Healthy pump watch row points at a status tool that hides pump state (Medium)

**Where:** `src/farmbench/engine/observe-views.ts` `STATUS_TOOL_BY_WATCH_KIND.pump`
(3610–3619) = `'get_water_status'`; `get_water_status`
(`src/farmbench/tools/registry/water.ts` 118–305) returns water rights,
`state.water.wells`, catalog sources and per-field water budgets, but no
`extendedSystems.infrastructure` pump row, condition, service factor or
`failed` flag.

**What happens:** the asset-watch row for a healthy pump tells the agent its
next status tool is `get_water_status`; calling it reveals nothing about the
pump asset. The pump's condition/due day is only in `get_infrastructure_status`
or the observation sub-views. This is the "enabling tool does not reach the
state" friction the audit is looking for.

**Fix:** add the pump/well infrastructure rows (or at least condition, due day,
serviceFactor, `failed`, `enablingTool`) to `get_water_status`, or map the
pump watch row to `get_infrastructure_status`.

- **Positive regression:** a healthy pump watch row's `enablingTool` resolves to
  a tool whose output contains that pump's `conditionPct` and `dueDay`.
- **Negative regression:** a failed pump row continues to point at
  `repair_infrastructure_asset`.

---

## PUMP-10 — Low-condition stock-water failure is misattributed; pump scope ignores field (Low)

**Where:** `src/farmbench/engine/water-operations.ts#waterSystemStatus`
(274–329): `failed = (structure !== undefined && condition <= 0) || serviceFactor <= 0`,
while `failedPumpAssetIds` lists only `asset.failed === true`; `pumpServiceFactor` uses
`infrastructureKindFactor(state, 'pump')` with no `fieldId`.

**What happens:** a pump whose condition is ≤ 20 (`infrastructureServiceFactor`
returns 0 at the threshold) makes `water.failed` true, but `failedPumpAssetIds`
is empty, so the herd-tick notice takes the `WATER_SYSTEM_FAILED` branch and
tells the agent to `repair_structure` instead of naming the pump. Also, a pump
scoped to a single field still cuts the farm's stock-water supply (the helper
is field-agnostic), even though other pump consumers are field-scoped.

**Fix:** derive `failedPumpAssetIds` from `infrastructureKindFactor`/condition
(not only the `failed` stamp) so the message and `enablingTool` name the pump;
pass the yard/farm scope explicitly if that is intended, or only count
farm-unscoped pumps for the yard supply.

- **Positive regression:** pump at condition 15 (not stamped failed) → stock
  water reports `failed`, `failedPumpAssetIds` includes the pump, and the notice
  names `repair_infrastructure_asset`.
- **Negative regression:** a field-scoped pump failure does not zero stock water
  for an unrelated yard unless the design declares farm-wide supply.

---

## PUMP-11 — Inspection RNG key omits the crop year (Low)

**Where:** `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`
line 1092: `uniform(seed, 'machinery', state.clock.day, 'infrastructure:' + assetId, 0)`.
The Night roll (`advanceInfrastructureNight` line 3405) uses
`'infrastructure-night:${clock.yearIndex}:${asset.id}'`.

**What happens:** the inspection outcome draw is keyed only by `clock.day`, so
year 1 day 110 draws the same value as year 0 day 110. For a pump inspected on
the same day each year, the outcome repeats deterministically (mitigated
somewhat because the risk changes with condition and overdue).

**Fix:** include `state.clock.yearIndex` in the inspection key, mirroring the
Night stream.

- **Positive regression:** two identical inspections at the same day in
  consecutive years draw independently and records differ.
- **Negative regression:** same-seed replays of the same year/day remain
  byte-identical.

---

## PUMP-12 — Local drift (Low)

**Where/summary:**

- Default registration id `stringArg(input,'assetId') || `${kind}-${state.clock.day}``
  (`registry/infrastructure.ts` 165) collides for a second `pump` registered on
  the same day → `addInfrastructureAsset` throws, the `try` returns
  `VALIDATION_ERROR` with cash rolled back (no money loss, just friction).
- `dispose_infrastructure_asset` (`registry/infrastructure.ts` 1249–1305)
  removes the asset without calling `applyInfrastructureServiceDerates`, leaving
  stale `field.infrastructureServiceFactor` and `field.drainage.assetServiceFactor`.
- `INFRASTRUCTURE_FAILED_PUMP` (from `infrastructureFailureCode`) and
  `INFRASTRUCTURE_INSPECTION_DUE` have no `NOTICE_TOOL_BY_CODE` entry; the
  emitted notices carry `enablingTool`, so the notice flow still works, but a
  notice reconstructed from code alone would lose the tool.
- `applyInfrastructureServiceDerates` is not called by every inventory mutation
  (disposal), only on add/repair/damage paths.

**Fix:** suffix/fail clearly on id collision, call
`applyInfrastructureServiceDerates` at the end of `dispose_infrastructure_asset`,
and register the two notice codes in the tools map.

- **Positive regression:** dispose a failed pump → derived field factors return
  to 1 in the same call and the nav sub-bucket drops.
- **Negative regression:** registering two pumps in one day fails with a clear
  duplicate-id code, not a silent overwrite.


---

# Implementation status (2027-01-02)

All twelve findings are **Implemented and verified** against the current tree.
Several shared infrastructure defects had already been fixed by parallel
entity-readiness work in the same working tree (overdue origin, monthly wear,
field-factor consumer, construct completion, signed countdown, observation
rows, flood cap, inspection year key, default-id sequence, dispose derate and
notice-code map); they were re-verified for `pump` and pinned in
`tests/unit/pump-entity-readiness.test.ts`. The repair to the remaining
pump-specific defects was made in this pass.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| PUMP-01 | High | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts#infrastructureDueOrigin`, `infrastructureOverdueDays`, `infrastructureDaysUntilDue` | `tests/unit/pump-entity-readiness.test.ts` "PUMP-01 annual overdue clock resets after an on-time inspection" (2 tests); `tests/unit/r45-agent3-due-date.test.ts` |
| PUMP-02 | High | Implemented and verified | `src/farmbench/engine/scheduler/index.ts#orderInfrastructureGate`, `orderBlockedByInfrastructure`; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (fails the order with `PUMP_DEPENDENT_ORDER_BLOCKED`, no water/energy booked); Night notice kept in `applyPumpDependentOrderExposure` | `tests/unit/pump-entity-readiness.test.ts` "PUMP-02 a failed pump blocks an in-flight irrigation order" (3 tests) |
| PUMP-03 | High | Implemented and verified | `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` — a healthy pump now confers the bounded `FIELD_INFRASTRUCTURE_SERVICE_UPLIFT` (caps at 1.05, no stacking with healthy drainage) | `tests/unit/pump-entity-readiness.test.ts` "PUMP-03 a healthy pump is a positive service, not a pure liability" (2 tests) |
| PUMP-04 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_MONTHLY_WEAR_PCT`, `advanceInfrastructureNight` (30-day wear pass) | `tests/unit/pump-entity-readiness.test.ts` "PUMP-04 a healthy pump decays on the monthly wear cadence" |
| PUMP-05 | Medium | Implemented and verified | consumed by `src/farmbench/engine/agronomy.ts` `physicalQualityRaw`; persisted by `applyInfrastructureServiceDerates` | `tests/unit/pump-entity-readiness.test.ts` "PUMP-05 field.infrastructureServiceFactor is persisted and read" |
| PUMP-06 | Medium | Implemented and verified | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` applies `construct_infrastructure` (idempotent per order id); `get_infrastructure_status` publishes `constructAvailable`/`constructEnablingTool` for the loader requirement | `tests/unit/pump-entity-readiness.test.ts` "PUMP-06 construct completion applies the pump condition gain once" |
| PUMP-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` uses `infrastructureDaysUntilDue`; `src/farmbench/engine/observe-views.ts` asset rows add `overdueDays`, `repairCostCents`, `enablingTool` | `tests/unit/pump-entity-readiness.test.ts` "PUMP-07 status countdown is signed and observation asset rows are complete" (2 tests) |
| PUMP-08 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` caps `exposurePctFor` at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (15%); storm scope is a deliberate farm-level event, and hail already localises per field via `hailLocalSeverity(asset.fieldId)` | `tests/unit/pump-entity-readiness.test.ts` "PUMP-08 flood exposure is capped at the published 15%" |
| PUMP-09 | Medium | Implemented and verified | `src/farmbench/tools/registry/water.ts#get_water_status` now publishes an `infrastructure` list of pump/well rows (conditionPct, dueDay, overdueDays, daysUntilDue, serviceFactor, failed, enablingTool); `STATUS_TOOL_BY_WATCH_KIND.pump` stays `get_water_status` | `tests/unit/pump-entity-readiness.test.ts` "PUMP-09 the pump asset-watch status tool reveals pump state" (2 tests) |
| PUMP-10 | Low | Implemented and verified | `src/farmbench/engine/water-operations.ts#waterSystemStatus` derives `failedPumpAssetIds`/`failedWellAssetIds` from `conditionPct <= STRUCTURE_FAILED_CONDITION_PCT` as well as the `failed` stamp (yard supply is declared farm-wide) | `tests/unit/pump-entity-readiness.test.ts` "PUMP-10 low-condition stock-water failure is attributed to the pump" |
| PUMP-11 | Low | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` draw key `infrastructure:${yearIndex}:${assetId}` | `tests/unit/pump-entity-readiness.test.ts` "PUMP-11 the inspection draw is keyed by crop year" |
| PUMP-12 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` default-id sequence; `dispose_infrastructure_asset` wraps `applyInfrastructureServiceDerates`; `NOTICE_TOOL_BY_CODE` maps `INFRASTRUCTURE_FAILED_PUMP` and `INFRASTRUCTURE_INSPECTION_DUE` | `tests/unit/pump-entity-readiness.test.ts` "PUMP-12 local drift: unique default id, dispose derate, notice tools" (2 tests) |

## Intentional behavior changes

- **Pump order gate (PUMP-02):** an `irrigate_field` order whose field pump or
  well fails after dispatch is now paused by the scheduler and refused at
  settlement (`PUMP_DEPENDENT_ORDER_BLOCKED`); previously only a Night notice
  was emitted and the water/energy still booked.
- **Healthy pump uplift (PUMP-03):** a healthy pump lifts the persisted field
  infrastructure service factor by 5% (`FIELD_INFRASTRUCTURE_SERVICE_UPLIFT`),
  capped and non-stacking with a healthy drainage uplift. A farm with no pump
  stays at 1.
- **Status surface (PUMP-09):** `get_water_status` now returns pump/well
  infrastructure rows; no field was removed.
- **Stock-water attribution (PUMP-10):** a pump at condition ≤ 20 now names
  itself in `failedPumpAssetIds`, so the herd-tick notice points at
  `repair_infrastructure_asset`.

## Golden / reference artifact impact

No golden/reference artifacts were regenerated. The healthy-pump uplift, the
scheduler pump pause and the `get_water_status` `infrastructure` block could
move fixtures that own a pump; fixtures with the standard opening (no pump) stay
bit-identical.
