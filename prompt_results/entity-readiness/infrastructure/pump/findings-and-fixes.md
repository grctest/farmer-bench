# Findings and fixes — pump (water pump infrastructure asset)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired positive/negative regression scenario. All findings are **source-verified**; none were runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| PU-GENERAL-DERATE-DEAD | Medium | Open | Persisted `field.infrastructureServiceFactor` (which includes the pump derate) has no live consumer |
| PU-ACTIVE-IRRIGATION-BLOCK | Medium | Open | Pump failing after dispatch yields a "blocked" Night notice but no settlement-time irrigation block |
| PU-STATUS-FIELD-PARITY | Low | Open (carry-over from prior audit) | Observation `AssetWatchView` rows omit due day / overdue days / service detail exposed by `get_infrastructure_status` |

No Critical or High findings were source-verified in this pass.

---

## PU-GENERAL-DERATE-DEAD — persisted general field derate has no live consumer

**Severity:** Medium
**Status:** Open
**Evidence class:** source-verified

**Claim.** `applyInfrastructureServiceDerates` persists `field.infrastructureServiceFactor` from `fieldInfrastructureServiceFactor`, which multiplies `infrastructureKindFactor` over every in-scope asset kind — including `pump`. No engine system, tool, or scheduler gate reads `field.infrastructureServiceFactor`; the only references in `src/` are the field-state declaration, the writer, and its own helper. The implementation note "fieldInfrastructureServiceFactor persists a general field derate, so service no longer depends only on tile drainage" is therefore only half-realized: the *drainage* field derate (`drainage.assetServiceFactor`) is live through `effectiveDrainageCoefficientMmPerDay`, but the *general* field derate that carries the pump is dead.

**Evidence.**
- `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (lines 242–271) writes `field.infrastructureServiceFactor` and `field.drainage.assetServiceFactor`.
- `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` (lines 210–233) folds the pump kind into the persisted value via `infrastructureKindFactor`.
- Whole-tree search of `src/` finds `infrastructureServiceFactor` only at: the `FieldState` declaration (`infrastructure-service.ts#16`), the helper, the writer, and tool-level reads of the *function* `infrastructureServiceFactor(state, kind, fieldId)` in `src/farmbench/tools/registry/infrastructure.ts` (lines 25, 445, 1001) — none read the persisted `field.infrastructureServiceFactor`.
- Contrast: `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (line 194) *does* read the persisted `field.drainage.assetServiceFactor`.

**Impact.** Not a core-loop blocker: pump service is enforced through live hard gates (`waterSystemStatus` stock water; `failedInfrastructureKinds` irrigation order gate; `pumpDependentOrdersGate`/`applyPumpDependentOrderExposure` Night notice; `infrastructureAssetNavValueCents` NAV). It is a dead advertised derate — a persisted state field with no live caller — which the audit treats as not an implemented mechanic.

**Exact fix.** Either:
1. Add a live consumer: in `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` / `#applyIrrigateCompletion`, scale `wellCapacityMm` (or the delivered `appliedMm`) by `field.infrastructureServiceFactor ?? 1` so the persisted pump derate changes water actually booked; **or** in `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` multiply the general factor alongside `assetServiceFactor`.
2. If no consumer is wanted, stop persisting `field.infrastructureServiceFactor` in `src/farmbench/engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (lines 256–263) and correct the documentation claim rather than leaving a dead write.

**Regression scenarios.**
- Positive: register a pump on field F, fail it at Night, and assert a consumer (irrigation capacity) observes a derated factor < 1 from `field.infrastructureServiceFactor`; repair and assert it returns to 1.
- Negative: a healthy pump yields factor 1 and no consumer changes; an asset-free field leaves `field.infrastructureServiceFactor` absent and all consumers bit-identical.

---

## PU-ACTIVE-IRRIGATION-BLOCK — failed pump yields a "blocked" notice but no settlement-time block

**Severity:** Medium
**Status:** Open
**Evidence class:** source-verified

**Claim.** `assertIrrigationOrderGates` refuses *new* irrigation orders when a failed pump/well is in scope. But a pump that fails *after* an order is dispatched is only handled by `applyPumpDependentOrderExposure`, which emits a `PUMP_DEPENDENT_ORDER_BLOCKED` notice whose text says the order "is blocked … use repair_infrastructure_asset". No settlement-time gate consults pump state: the scheduler's work-order execution/resume gates call `infrastructureBlocksField`, which blocks only `DRAINAGE_ASSET_KINDS` (ditch/culvert/lane/field_entrance), and `applyIrrigateCompletion` re-checks only burst pipe, water right and well capacity. The order therefore still books water under a notice that claims it is blocked — a materially misleading, partial mechanic.

**Evidence.**
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` (lines 40–60) — order-time block, code `IRRIGATION_ASSET_FAILED`.
- `src/farmbench/engine/infrastructure-assets.ts#applyPumpDependentOrderExposure` (lines 2799–2837) — Night notice, message "Irrigation order … is blocked by … failed pump(s)" (lines 2828–2830), no state mutation beyond the notice.
- `src/farmbench/engine/scheduler/index.ts#...` (lines 969–994, 1809–1820, 1887–1896) — pauses/resumes only on `infrastructureBlocksField`, which excludes pump (`src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField`, lines 1247–1257).
- `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (lines 1726–1894) — settlement checks `applyBurstFromField`, `ensureFieldWater`, `wellCapacityMm`; no `pumpDependentOrdersGate`.
- `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate` (lines 302–327) explicitly excludes pump from field-work blocks.

**Impact.** Medium: new-order gating and stock water are correct, so the pump is not a notice-only failure overall; the defect is specifically that the advertised mid-order irrigation block is notice-only and the notice overstates the enforced reality.

**Exact fix.** In `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, before `ensureFieldWater`, call `pumpDependentOrdersGate(state, field.id)`; when `blocked`, fail/pause the order with a specific non-destructive code (`PUMP_DEPENDENT_BLOCKED`) carrying `failedPumpAssetIds`, `failedWellAssetIds` and `enablingTool: 'repair_infrastructure_asset'`, and book no water/energy. Optionally add the same gate to `src/farmbench/engine/scheduler/index.ts` work-order pause/resume checks, and make the `applyPumpDependentOrderExposure` message state that the order will fail at completion rather than that it "is blocked".

**Regression scenarios.**
- Positive: dispatch an irrigation order, fail its pump at Night, advance to completion — the order fails/pauses with `PUMP_DEPENDENT_BLOCKED`, no water/energy is booked, and the notice names the repair tool; after `repair_infrastructure_asset` the same order completes and books water.
- Negative: with no failed pump/well in scope, `applyIrrigateCompletion` is bit-identical to today (permit, well capacity, soil gates unchanged); a failed pump on a different field does not block this field's order.

---

## PU-STATUS-FIELD-PARITY — observation asset rows are thinner than `get_infrastructure_status`

**Severity:** Low
**Status:** Open (carry-over from prior audit; finding ID preserved)
**Evidence class:** source-verified

**Claim.** `get_infrastructure_status` discloses per-pump `dueDay`, `overdueDays`, `daysUntilDue`, `serviceFactor`, `serviceAvailable`, `waterServiceAvailable` and blocking detail. The observation's `assetWatch` row for the same persisted pump exposes only `assetId`, `kind`, `condition`, `serviceState`, `affects`, `enablingTool`, `pausedWorkOrderIds` — no due day, overdue days or service factor. An agent that relies on the per-turn observation cannot see the 110-day due date without an extra status call; hidden due dates are agent friction.

**Evidence.**
- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` / `get_infrastructure_status` (lines 418–470) — full field set.
- `src/farmbench/engine/observe.ts#AssetWatchView` (lines 2662–2670) and `src/farmbench/engine/observe-views.ts#projectAssetWatch` (lines 2544–2614) — reduced field set.
- `src/farmbench/engine/observe.ts#buildObservation` (line 4013) assembles the observation containing `assetWatch`.

**Impact.** Low: the information is reachable through `get_infrastructure_status`, so this is localized projection drift, not a lost capability.

**Exact fix.** Extend `src/farmbench/engine/observe.ts#AssetWatchView` with optional `dueDay`, `overdueDays`, `daysUntilDue`, `serviceFactor` and `serviceAvailable` for infrastructure rows, and populate them in `src/farmbench/engine/observe-views.ts#projectAssetWatch` (lines 2588–2613) using `infrastructureOverdueDays` and `infrastructureKindFactor`, respecting `MAX_ASSET_WATCH_ROWS`.

**Regression scenarios.**
- Positive: for one pump, the observation row and `get_infrastructure_status` agree field-by-field on condition, due day, overdue days and service factor.
- Negative: a healthy pump with no paused orders shows `serviceState: 'ok'` and an empty `pausedWorkOrderIds` in both readouts, and no due-day field on a field-free legacy farm.

Back to the [pack index](README.md).
