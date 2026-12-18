# Stage 10 — Failure modes and recovery

**Verdict: Fully functional (source-verified).** Each enumerated rejection is
specific, non-destructive and names a recovery tool. No path mints a lot or cash.
Runtime replay was not performed; the verdict rests on dispatcher/guard code.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | All rejection codes registered in `tools/tool-codes.ts`. |
| R | pass | Enabling tools named on refusals are provider-visible. |
| X | pass | Dispatcher validation/normalization/idempotency run before handlers. |
| F | pass | Rejections return unchanged `state`; no postings. |
| O | pass | Codes and `enablingTool` published in results/observation. |
| S | pass | No state minting; ledger dedupe on retries. |
| P | not re-probed | Retry paths are source-derived, not runtime-replayed. |

## Evidence matrix — enumerated failure modes

| Scenario | Exact source symbol / code | Evidence class | Recovery (source-verified) |
|----------|----------------------------|----------------|----------------------------|
| Out-of-stage pest | `pests.ts#profileForCropState` 550–556; `agronomy.ts#pestPressureComponents` 974–984 | source-verified | Pressure 0 outside `flowering`/`grain_fill`; `get_crop_guide`/field status show stage. |
| Insufficient cash for treatment | `beneficials.ts:172–173` `INSUFFICIENT_FUNDS`; spray inventory `registry-work-orders.ts:2165–2179` `QUEUED` + `order_input`; activation cash checks | source-verified | `order_input` / earn cash; state unchanged on refusal. |
| Blocked label / PHI window | `field-work.ts#spray_field` 423–459 `LABEL_RATE_EXCEEDED`/`DUPLICATE_SPRAY`; `registry-work-orders.ts:2204–2252` `LABEL_VIOLATION` | source-verified | Re-book after window; `get_crop_protection_label`, `manage_work_windows`. |
| Weather-washed spray | `field-work.ts:393–415` `PRECONDITION_FAILED` + `get_drift_risk`; `application-constraints.ts#sprayDriftDecision` 40+; `community.ts#sprayDriftDecision` 1037 | source-verified | Re-scout/re-book when wind/rainfast clear. |
| Untreated outbreak | `crop-completion-harvest.ts` 1189–1213 → grade/value haircut; `pests.ts#pestObservationAlerts` 735–800 | source-verified | Alert names `spray_field`; loss survives to lot (no oracle reset). |
| Caller-forged efficacy | `pestTreatmentDecision` 1069–1090 accepts overrides but advisory-only; `pestSettlementEconomics` 820 uses profile fields only | source-verified | No producer passes overrides; settlement cannot be forged. |
| Duplicate treatment | `application-constraints.ts#duplicateSprayForField` 1162–1196 (7-day window); caller `field-work.ts:440–460` `DUPLICATE_SPRAY` | source-verified | Wait past window or use a different product; state unchanged. |

## Complete trace

- **Dispatcher guards:** `tools.md`/`tool-plumbing.md` (source docs) document
  `invokeToolCore` order: call-id length, serializability, 64 KiB args, canonical-hash
  failure lock, phase/interactive-clock gates, dry-run admission, domain/certification
  prerequisites, bankruptcy, then Ajv schema; thrown agent errors become
  `VALIDATION_ERROR` (harness:false), true faults `HARNESS_ERROR`. This is consistent
  with `tool-codes.ts#classifyToolError` and `#CANONICAL_TOOL_ERROR_CODES`.
- **Non-destructive:** every handler above returns `{ state, code, data }` with the
  original `state` on refusal; `createSprayWorkOrder` returns the input state for
  unknown field/product, bad rate/stage, changeover, inventory, label blocks.
- **Retry/recovery:** `activate_work_order` re-checks resources (`registry-work-order-activation.ts:
  activateOperationWorkOrder`), `order_input` supplies inventory, `scout_field` refreshes
  the gate, `manage_work_windows`/`get_crop_protection_label` explain label blocks.
- **No minting:** lot creation is single-choked by `harvest.ts#harvestToInventory`;
  settlement cash uses once-keys (`weedChargeOrderTag`, ledger dedupe). The pest paths
  write quality/pressure, never standalone cash or lots.

## Findings

- No new finding. The guard surface is live; the two open divergences (WM-01/WM-02)
  are correctness/mislabeling issues, not destructive rejections.

## Resolved since prior audit

"Specific refusals, no state minting" is re-confirmed from current source; this stage
adds the exact code/line evidence for all seven enumerated scenarios.

**Evidence class:** **source-verified** (code read); no runtime probe of rejection paths.
