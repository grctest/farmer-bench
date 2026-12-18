# Findings and fixes — gate (gate infrastructure asset)

Ranked Critical / High / Medium / Low. Each finding names the exact current source authority to change and a paired positive/negative regression scenario. All findings are **source-verified** from 2026-12-18 source; none is runtime-probed. The prior audit's only open item (`GT-STATUS-FIELD-PARITY`) is re-verified below as GT-03.

| ID | Severity | Status | Title |
|---|---|---|---|
| GT-01 | Medium | Open | Completed `construct_infrastructure` work order does not restore gate condition; the second tool call is undisclosed |
| GT-02 | Medium | Open | Persisted `field.infrastructureServiceFactor` (includes gate) has no settlement consumer |
| GT-03 | Low | Open | Observation asset-watch rows carry fewer fields than `get_infrastructure_status` (prior `GT-STATUS-FIELD-PARITY`) |
| GT-04 | Low | Open | Pasture block for a failed gate names no failed asset id or kind |
| GT-05 | Low | Open | Published gate theft uplift 0.2 is realized as ~0.06; disclosure drift |

---

## GT-01 — Completed `construct_infrastructure` work order does not restore gate condition

**Severity:** Medium (partial mechanic / hidden enabling step / material agent friction)  
**Status:** Open  
**Evidence class:** source-verified

**Claim.** A `start_work_order` call with `operation: 'construct'` and `assetId` of a gate creates `effectData.kind: 'construct_infrastructure'` with the published +10 gain, but when that order completes, `applyFieldOperationCompletion` returns state unchanged for any construct effect other than `construct_structure`. The only way to apply the gain is a *second* call to `repair_infrastructure_asset` with `work_order_id`, a route mentioned only in that tool's description; no notice, status row or asset-watch hint points to it. The agent that scheduled the construct sees no condition change and no next step.

**Evidence.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (843–869) writes `construct_infrastructure`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1605–1613) handles only `construct_structure`; `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` (1066–1152) is called only from `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries#repair_infrastructure_asset` (345–353); `src/farmbench/engine/observe-views.ts#projectAssetWatch` (2603–2610) advertises only `repair_infrastructure_asset` for a degraded/failed gate.

**Fix.** In `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, add a branch for `effectData?.kind === 'construct_infrastructure'` that calls `applyInfrastructureConstruction(state, { assetId: effectData.assetId, workOrderId: order.id, machineId: order.lastMachineId ?? order.machineId ?? undefined, clock: completedClock })` and returns its state. Separately, make the second-step explicit when it is still required: in `src/farmbench/engine/observe-views.ts#projectAssetWatch` (and/or `advanceInfrastructureNight` notices), set `enablingTool: 'repair_infrastructure_asset'` with an `enablingArgs.work_order_id` for a gate with a completed `construct_infrastructure` order whose `lastConstructWorkOrderId` is unset. Keep the idempotency guard on `lastConstructWorkOrderId`.

**Regression scenarios.**
- Positive: a failed gate at condition 20 gets a completed bound `construct_infrastructure` order; after the scheduler completes it, `conditionPct` is 30, `failed` clears, `lastConstructWorkOrderId` equals the order id, and a second completion is a no-op.
- Negative: an order with `status: 'failed'` or `effectData.assetId` pointing at a different gate leaves condition and cash unchanged and returns `PRECONDITION_FAILED` from `repair_infrastructure_asset`.

---

## GT-02 — Persisted general field derate has no settlement consumer

**Severity:** Medium (advertised partial mechanic / persisted dead seam)  
**Status:** Open  
**Evidence class:** source-verified

**Claim.** `fieldInfrastructureServiceFactor` derives a general field service factor from every kind present on the field — including `gate` — and `applyInfrastructureServiceDerates` persists it on `field.infrastructureServiceFactor`. No consumer in `src/farmbench/` reads that field for settlement; the sibling drainage field `field.drainage.assetServiceFactor` *is* read by tile drainage. Consequently the "general field derate" changes stored state for a failed gate but changes no production, quality or economic variable. The gate's actual live consequence is theft uplift and pasture blocking (both verified), not this derate.

**Evidence.** `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` (210–233), `#applyInfrastructureServiceDerates` (242–271), `#infrastructureKindFactor` (177–186); exhaustive grep finds no read of `infrastructureServiceFactor` outside the writer, while `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (194) reads `assetServiceFactor`. Corroborated by `ux_playwright/specs/plan-prompt/infra-01-ditch.e2e.ts` and `infra-02-culvert.e2e.ts` ("the persisted field.infrastructureServiceFactor has no reader").

**Fix.** Either (a) wire the seam: have `src/farmbench/engine/agronomy.ts`/`src/farmbench/engine/crop-operations.ts` read `field.infrastructureServiceFactor` into the same yield/trafficability factor that tile drainage reads `assetServiceFactor`, so a failed gate derates field work; or (b) if no such service is intended, stop persisting/advertising the general factor as a service interaction and restrict `applyInfrastructureServiceDerates` to the drainage field that has a real consumer. Update `lat.md/land-water.md#Farm utilities#Infrastructure inventory and power` to match the chosen behaviour.

**Regression scenarios.**
- Positive: with a failed field-scoped gate, a work-order or yield read that consumes the field factor shows a value below the healthy-field value, and repairing the gate restores it to 1.
- Negative: a farm with no infrastructure assets leaves `field.infrastructureServiceFactor` absent/1 and the standard opening hash unchanged (the writer already early-returns when the inventory is empty).

---

## GT-03 — Observation asset-watch rows carry fewer fields than `get_infrastructure_status`

**Severity:** Low (localized schema/observation drift; prior audit ID `GT-STATUS-FIELD-PARITY`)  
**Status:** Open (historical lead re-verified as still present)  
**Evidence class:** source-verified; prior status **historical**

**Claim.** The `observation.infrastructure.assetWatch` row for a gate publishes `assetId`, `kind`, `condition`, `serviceState`, `enablingTool`, `affects` and `pausedWorkOrderIds`, but not the due day, overdue days, failed stamp, repair cost or block code that `get_infrastructure_status` publishes for the same persisted asset. The agent must open a second tool to learn when the gate is due.

**Evidence.** `src/farmbench/engine/observe-views.ts#projectAssetWatch` (2588–2695) vs `src/farmbench/tools/registry/infrastructure.ts#get_infrastructure_status` (424–469); `src/farmbench/engine/observe.ts#Observation.infrastructure` (3112). The current implementation notes explicitly retain this caveat.

**Fix.** Extend `AssetWatchView` in `src/farmbench/engine/observe.ts` with optional `dueDay`, `overdueDays`, `failed`, `repairCostCents` and `blockingCode`, and populate them in `src/farmbench/engine/observe-views.ts#projectAssetWatch` from `infrastructureOverdueDays`, the persisted asset and `infrastructureFieldGate` — the same authorities the status tool uses. Cap string/detail size consistently with the existing row limits.

**Regression scenarios.**
- Positive: for a failed gate, the asset-watch row and `get_infrastructure_status` agree on `dueDay`, `overdueDays`, `failed`, `repairCostCents` and enabling tool.
- Negative: a healthy gate with no paused orders shows no `blockingCode` and a null/healthy enabling tool in both readouts.

---

## GT-04 — Pasture block for a failed gate names no failed asset id or kind

**Severity:** Low (specificity of an actionable rejection)  
**Status:** Open  
**Evidence class:** source-verified

**Claim.** `validatePastureAssignment` refuses all assignments on a field with any failed infrastructure kind — including `gate` — with code `PASTURE_ASSET_FAILED` and `enablingTool: 'repair_infrastructure_asset'`, but the result carries no `failedAssetIds` or `failedKinds`. By contrast `infrastructureFieldGate` names the failed ids and kinds for drainage blocks. The agent must cross-reference status to learn which gate failed.

**Evidence.** `src/farmbench/engine/housing.ts#validatePastureAssignment` (572–604), calling `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` (1234). Live consumers: `src/farmbench/tools/registry/housing.ts#invokeAssignPasture`, `src/farmbench/tools/registry/field-work.ts#manage_pasture`, `src/farmbench/tools/registry/leases.ts#lease_pasture` (all sharing `validatePastureAssignment`).

**Fix.** In `src/farmbench/engine/housing.ts#validatePastureAssignment`, derive the failed assets with the same filter as `failedInfrastructureKinds` (kind list + `fieldId === fieldId || fieldId === undefined`) and add `failedAssetIds` and `failedKinds` to the rejection result; mirror the wording of `infrastructureFieldGate.data`. Keep the code `PASTURE_ASSET_FAILED` and the enabling tool unchanged.

**Regression scenarios.**
- Positive: a failed `gate-<id>` on a field blocks `assign_pasture` with `PASTURE_ASSET_FAILED`, `failedAssetIds: ['gate-<id>']`, `failedKinds: ['gate']`, `enablingTool: 'repair_infrastructure_asset'`.
- Negative: after repair (or on a field with no failed assets), the same assignment succeeds and no failed ids are echoed.

---

## GT-05 — Published gate theft uplift 0.2 is realized as ~0.06

**Severity:** Low (localized disclosure/constant drift)  
**Status:** Open  
**Evidence class:** source-verified

**Claim.** `THEFT_UPLIFT_BY_ASSET.gate = 0.2` is documented as the uplift "for a failed gate", but `theftUpliftForKind` multiplies it by `1 − infrastructureKindFactor`. A fully failed gate has `infrastructureKindFactor = 0.7` (derate floor 0.7), so the realized exposure multiplier is `1 + 0.2×0.3 = 1.06`, i.e. ~6%, not 20%. **The theft consequence itself is live and is not the finding** — only the magnitude disclosure is.

**Evidence.** `src/farmbench/engine/farm-security.ts#THEFT_UPLIFT_BY_ASSET` (76–78), `#theftUpliftForKind` (86–93), `#theftDeterrenceFactor` (481–522); `src/farmbench/engine/infrastructure-service.ts#INFRASTRUCTURE_SERVICE_DERATES` gate 0.7 (145–161) and `#infrastructureKindFactor` (177–186); `lat.md/land-water.md#Farm security` line 114.

**Fix.** Make the published figure and the realized figure agree: either change `THEFT_UPLIFT_BY_ASSET` to hold the realized share (e.g. gate 0.06, fence 0.14, given the 0.7/0.6 derate floors) and adjust the clamp, or keep the constants and rewrite `theftUpliftForKind` docs plus `lat.md/land-water.md#Farm security` to state they are nominal maxima scaled by `(1 − kindFactor)`. Do **not** remove the live theft read.

**Regression scenarios.**
- Positive: a fixed state with one failed gate and no other perimeter assets publishes the same theft-exposure factor through `get_security_status`, the asset watch and `theftNight`'s loss multiplier, and the published constant matches that factor.
- Negative: a healthy gate (condition 100, `kindFactor` 1) contributes exactly zero uplift, and repairing a failed gate restores the pre-failure deterrence factor.

---

Back to the [pack index](README.md).
