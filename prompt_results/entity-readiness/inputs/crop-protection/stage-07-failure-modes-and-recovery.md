# Stage 7 — Failure modes and recovery

## Scope

Enumerate insufficient inventory or cash, an out-of-window application, a wrong crop or unit, a caller-forged rate and a duplicate application. Verify each rejection is specific, non-destructive and recoverable.

## Verdict

**Partially functional.** Nearly every refusal is specific, returns the original state unchanged and names the enabling tool. Two paths are weaker: a duplicate application is not blocked if an identical order is not yet complete (F-CP3), and an insufficient-inventory spray returns `code: QUEUED` / `workOrderStatus: 'queued'` while creating nothing (F-CP4).

## Evidence matrix

| Failure | Expected refusal | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Insufficient inventory | `QUEUED` with `reason: INSUFFICIENT_INVENTORY`, `enablingTool: order_input` | `createSprayWorkOrder` (~line 2245) | source-verified | **Partial** — F-CP4 (queued status, no order) |
| Insufficient cash | `INSUFFICIENT_FUNDS` / `INSUFFICIENT_CASH` with `enablingTool: borrow_operating_line` | `createSprayWorkOrder` funding check; `placeInputOrder` `cashCents < costCents` | source-verified | Pass |
| Out-of-window (PHI/REI/plant-back/buffer/crop-unlabeled) | `LABEL_VIOLATION` with per-zone `blocks` | `checkZoneSprayBlocks` (`:365`); `checkStandardSprayBlocks` (`:525`); `BLOCKING_LABEL_REASONS` (`:283`) | source-verified | Pass (hard block in all policies) |
| Stage cutoff / annual cap / pollinator under strict | `LABEL_VIOLATION` | `STRICT_BLOCKING_LABEL_REASONS` (`:298`); `strictLabelPolicy` | source-verified | Pass (strict only; standard prices) |
| Wrong crop | `CROP_UNLABELED` block for a labelled-only product (e.g. `fungicide-blight` on non-potato) | `CROP_PROTECTION_LABELS.crops`; `cropLabeledForProduct` | source-verified | Pass |
| Wrong unit | `VALIDATION_ERROR` (`productId` not `crop_protection` or unit not `L`) | `createSprayWorkOrder` lines ~2018-2030 | source-verified | Pass |
| Caller-forged rate (non-finite/≤0) | `VALIDATION_ERROR` (`rate must be finite and positive`) | `createSprayWorkOrder` | source-verified | Pass |
| Caller-forged rate (over max, camelCase) | `LABEL_RATE_EXCEEDED` with `maxRateLPerAcre` | `field-work.ts:400` | source-verified | Pass |
| Caller-forged rate (over max, `rate_l_ac`) | `LABEL_RATE_EXCEEDED` | `field-work.ts:400` reads only `rateLPerAcre` | source-verified | **Fail** — F-CP1 |
| Duplicate application | `DUPLICATE_SPRAY` | `duplicateSprayForField` (`application-constraints.ts:1181`) checks `status === 'complete'` only | source-verified | **Partial** — F-CP3 |
| Unknown field/machine/operator | `UNKNOWN_FIELD`, `UNKNOWN_MACHINE`, `MACHINE_NOT_DELIVERED`, `UNKNOWN_ID`, `UNKNOWN_SPRAYER` | `createSprayWorkOrder`; `activateOperationWorkOrder` | source-verified | Pass |
| Unclean changeover | `UNCLEANED_CHANGEOVER`; override logs a violation | `changeoverReason` (`sprayer-hygiene.ts:331`); `uncleanOverride` | source-verified | Pass |
| Missing certification | rejection at activation naming `sprayer_applicator`/`spray_hand` | `registry-work-order-activation.ts:415-507` | source-verified | Pass |
| Expired stock | `EXPIRED_STOCK` unless `expiredStockOverride` | `createSprayWorkOrder` `EXPIRED` substring check | source-verified | Pass for marked stock; F-CP2 |
| Rejection is non-destructive | Every guard returns the same `state` reference | handler return shapes in `createSprayWorkOrder`, `placeInputOrder` | source-verified | Pass |
| Recovery path | `enablingTool` names `order_input`, `borrow_operating_line`, `scout_field`, `manage_sprayer`, `activate_work_order` | response `data.enablingTool`; `ACTIVATION_*` hints | source-verified | Pass |

## Trace

- **Cash.** Both purchase and spray fail closed on cash; the spray also credits the operating line into the available funding.
- **Legal windows.** `sprayLegalContextWithBuffer` derives PHI/REI/plant-back/setback from persisted state when available, so a caller cannot waive them by omitting a claim. `CROP_UNLABELED` blocks a mislabelled crop.
- **Form.** Non-positive/non-finite rates fail with `VALIDATION_ERROR`. Over-rate for `rateLPerAcre` returns `LABEL_RATE_EXCEEDED`; the `rate_l_ac` alias skips that boundary refusal (F-CP1) and is only caught later as a `MAX_RATE` violation (standard) or strict block.
- **Duplication.** `duplicateSprayForField` only inspects completed orders; two identical bookings before the first completes both proceed (F-CP3).
- **Inventory.** The reservation math (`requestedL + reservedL > availableL`) refuses when stock is short, but does so with `code: 'QUEUED'` and `workOrderStatus: 'queued'` (F-CP4).
- **Recovery.** Responses carry a machine-readable `reason` and an `enablingTool`; no refusal mutates state, so the agent can immediately retry the named enabling call.

## Findings touching this stage

- F-CP1 (Medium) — `rate_l_ac` bypasses `LABEL_RATE_EXCEEDED`.
- F-CP3 (Medium) — duplicate gate only sees completed orders.
- F-CP4 (Medium) — insufficient-inventory returns `QUEUED` with no order.
- F-CP5 (Low) — annual cap priced under standard policy.
- F-CP6 (Low) — `expiredStockOverride` on in-date stock records a violation.

