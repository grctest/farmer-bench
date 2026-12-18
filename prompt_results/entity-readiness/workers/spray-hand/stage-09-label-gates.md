# Spray-hand stage 9 — Label, PHI, REI, plant-back and buffer gates

**Result: Partial.** Evidence: source-verified.

## Evidence matrix

| Gate | Source | Class |
|---|---|---|
| Product label table + single checker | `application-constraints.ts#CROP_PROTECTION_LABELS` :670+, `#checkApplicationLabel` :519, `#applicationViolationReasons` :1481 | source-verified |
| Rate (per L) enforced | `registry-work-orders.ts#createSprayWorkOrder` :1983–1998, 2152–2180; `application-constraints.ts#labelRateExceeded` :1143 | source-verified; unit misnamed (SPRAY-04) |
| PHI blocks harvest | `application-constraints.ts#harvestAllowed` :314–318, reason `PHI` :630–634; `work-order-label-checks.ts#BLOCKING_LABEL_REASONS` :250–257 | source-verified |
| REI blocks field entry | `application-constraints.ts#reiUntilTickFromHours` :1383, `#REI_OVERRIDE_MODES` (blocked/supervisor_override), `crop-interventions.ts#reiEntryOutcome` :440+ | source-verified |
| Plant-back persists on field history | `crop-operations.ts:1158–1160` stamps `plantBackRequiredDays`; `work-order-planning.ts` derives elapsed days from absolute stamps; `work-order-label-checks.ts:407–428` uses persisted stamp when caller omits value | source-verified |
| Buffer hard block derives from label/neighbour geometry | `application-constraints.ts#bufferMet` :332–343; **caller `bufferMRequired`/`zoneBufferM`/`requiredBufferM` overwrites `productLabel.bufferM`** | source-verified — **SPRAY-01** |
| Gates consumed at execution and published | `checkZoneSprayBlocks`/`checkStandardSprayBlocks` in `registry-work-orders.ts:2204–2252`; `get_crop_protection_label`, `observe-views.ts#fieldDecisionProjection`, `observe.ts:426–450` | source-verified |

## Trace

Booking: `sprayLegalContextWithBuffer(input, state, field, productId)` → `checkZoneSprayBlocks` (per-zone) + `checkStandardSprayBlocks` (whole field) → `LABEL_VIOLATION` blocks for PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED, strict adds rate/wind/drift/pollinator/stage/RUP → `applySprayLabelChecks` records non-blocking violations. Settlement: `applySprayWorkOrder` stamps REI and plant-back and prices over-rate. Residual defect: a caller-supplied buffer value replaces the label's buffer, so a real setback breach can be waived by `bufferMRequired: 0` (SPRAY-01).
