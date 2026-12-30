# 9. Interaction with the enterprise it serves

## Scope

The sprayer is the capacity behind crop protection; calibration failures post to `crop_protection` and uncalibrated state publishes a drift notice. Verify `buildObservation` and work-order binding make that state visible, `hire_contractor` spraying is a genuine fallback when out of service, and a blocked spray fails safe rather than applying chemical for free.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Crop-protection posting | `applyCalibrationConsequences` posts `crop_protection` debit / `cash` credit for over-application/overlap; `applySprayWorkOrderCore` posts `crop_protection` for the applied chemical (inventory credit, shortfall to `accounts_payable`) |
| Drift notice | `SPRAYER_UNCALIBRATED` notice with `enablingTool: calibrate_equipment` (`observe-alerts.ts`), message names the over-apply % and overlap % |
| Observation | `buildObservation` (`observe.ts`) includes the merged notice slice, work-order alerts, field decision projections (`fieldDecisionProjection`), and the spray resistance record. `get_machinery_status` publishes calibration overdue rows and `sprayerLayUp`/grounded/out-of-service state |
| Work-order binding visibility | `machineCapabilityVerdict` blocks binding when the sprayer is laid-up/grounded/out-of-service/due-service/fuel-empty/cold-refused; the paused-order alert names `repair_machine` and `activate_work_order` |
| Contractor fallback | `hire_contractor` (service `spraying`) is registered and provider-visible; its spray path requires `productId` + `rateLPerAcre`, checks inventory, then runs the shared `applyCropWorkOrderCompletion` → `applySprayWorkOrder` settlement — independent of owning a working sprayer. `availableToolsForState` gates `hire_contractor` only on `externalLaborAllowed(state)` |
| Fail-safe | `createSprayWorkOrder` returns before any state mutation on label/stock/cash failures; a `spray_field` call with no qualified operator returns `QUEUED` (or `NO_CAPABLE_EQUIPMENT`) and does not consume chemical; `applySprayWorkOrder` never applies chemistry without a completed order; `pending` over-application shortfall becomes an `accounts_payable` liability rather than free chemistry |
| Crop-protection state | Spray application writes `field.cropStand` treatment/pest state, `sprayRateByProduct`, `sprayRateYearIndex`, `plantBack*`, `rei*`, `sprayResidue` (`sprayer-hygiene.ts`) — consumed by later physiology/commerce paths |
| Invariants | machine/hygiene invariants; ledger must stay balanced (`assertLedgerBalanced`) |

## Gate verdicts

- **Exposed**: yes — spray path (owned and contractor) is provider-visible.
- **Reachable**: yes.
- **Executed**: yes — shared settlement path used by both own-sprayer and contractor spray.
- **Effective**: yes — crop_protection ledger lines, field treatment/residue stamps, notices.
- **Observable/recoverable**: yes — calibration notice, paused alerts, `get_machinery_status`/`get_work_orders`.
- **Settled/durable**: yes.
- **Repeatable/economical**: static only.

## Stage verdict

**Fully functional (static)**.

## Findings

- **SP-10 (Low)** — over-application chemical may be priced twice; see [findings-and-fixes.md](findings-and-fixes.md).

