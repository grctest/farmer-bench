# Stage 7 — Failure modes and recovery (`fertilizer-p2o5` / `fertilizer-k2o`)

Persona: seed `1`, `realism_v1`, canonical `standard` opening, 365-day horizon.
**Verdict: fully functional.** Every enumerated rejection is specific and
non-destructive (returns the unchanged state or a bounded, recoverable result),
and the prior PK-10 harness-classification defect is resolved in current source.
All claims are **source-verified**; no runtime probe was run.

## Evidence matrix

| Gate | Status | Evidence (current symbol) | Class |
|---|---|---|---|
| Exposed (E) | pass | `fertilise_field` (order 16), `order_input` (51), `cancel_input_order` (51.2), `start_work_order` (scheduler), `activate_work_order` (12), `variable_rate_apply` (16.6) are single provider-visible registrations. | source-verified |
| Reachable (R) | pass | Failure paths are reachable with ordinary calls: bad product, over-rate, no stock/cash, expired lot, late stage. | source-verified |
| Executed (X) | pass | Each gate returns early with the **same `state` reference** before work-order creation or posting (`registry-work-orders.ts:1385-1414, 1476-1488, 1526-1536, 1556-1565, 1779-1790`; `input-market.ts:617-849`). | source-verified |
| Effective (F) | pass | Rejection codes carry machine-readable data (`requiredCents`/`availableCents`, `requestedRateLbPerAcre`/`maximumRateLbPerAcre`, `zones`, `productId`) so the agent can correct and retry. | source-verified |
| Observable (O) | pass | `RATE_ABOVE_MAX`, `EXPIRED_PRODUCT`, `TOP_DRESS_CUTOFF`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`/`COD_REQUIRED`, `UNKNOWN_ID`/`UNKNOWN_FIELD`, `VALIDATION_ERROR` are registered domain codes; `RATE_ABOVE_MAX` is in both `TOOL_RESULT_CODE_LITERALS` (`tool-codes.ts:684`) and `DOMAIN_REJECTION_CODES` (921) — prior PK-10 resolved. | source-verified |
| Settled/durable (S) | pass | No posting, inventory change, schedule item or work order is created on rejection; `postLedgerEntry` validates balance and supports once-key idempotency (`ledger.ts:150-191`); canceled orders reverse the prepaid posting (`input-market.ts#cancelInputOrder` 424-452). | source-verified |
| Repeatable (P) | pass | After a corrected call the same tool succeeds; work-order ids are sequenced, zone commits are idempotent, and VRA fertilizer ids are deterministic, so a retry cannot double-apply. | source-verified |

## Enumerated cases

| Case | Code / behavior | Non-destructive? | Recovery | Evidence class |
|---|---|---|---|---|
| Insufficient inventory | `INSUFFICIENT_INVENTORY` at booking with `availableQuantityLb`/`reservedQuantityLb` (`registry-work-orders.ts:1771-1790`). Settlement guards demand with `#consumeFertilizerInventory` throwing only if stock disappears after booking (`crop-operations.ts:834-838`). | Yes, state unchanged at booking. | `order_input` then retry. | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` (`input-market.ts:840-849`) or `COD_REQUIRED` when supplier rating triggers COD (`inputs.ts:419-428`). | Yes, no posting. | Earn/credit cash, reorder; `cancel_input_order` refunds. | source-verified |
| Unknown product / field / wrong crop | `UNKNOWN_ID` / `UNKNOWN_FIELD` (`registry-work-orders.ts:1385-1399`); non-fertilizer, non-lb or non-nutrient-basis SKU → `VALIDATION_ERROR` (1400-1414). | Yes. | Supply a catalog nutrient-basis P/K product. | source-verified |
| Wrong unit / bad rate | `VALIDATION_ERROR` with `field: 'rate_lb_ac'` for non-finite/non-positive rate (1422-1433, 1451-1466); acres > field → `CAPACITY_EXCEEDED` (1719-1730). | Yes. | Send a finite positive `rate_lb_ac` and valid acres. | source-verified |
| Caller-forged rate | A supplied rate is checked against `#fertilizerMaxRateLbPerAcre` (300 lb/ac for P/K) → `RATE_ABOVE_MAX` with requested/maximum rates (1472-1488); with no caller rate, the rate comes from a persisted prescription (`prescriptionRatePerAcre`, 1439-1450). Caller price/expiry keys are echoed in `ignoredArgs` (1364-1382, 1909-1912). | Yes. | Use ≤ max rate or a valid VRA prescription. | source-verified |
| Out-of-window / stale top-dress | `TOP_DRESS_CUTOFF` whole-field (1517-1536) and per-zone (1735-1761) via `#isTopDressPastCutoff` (`nutrient-timing.ts:279`); fall-N gate applies only to `fertilizer-n` (1792-1813). | Yes. | Apply at an eligible stage; no late bonus is possible. | source-verified |
| Expired stock | Persisted `productExpiryDay` from lots (`nutrient-timing.ts#fertilizerLotExpiryDay` 423-439) → `EXPIRED_PRODUCT` (1551-1565); caller `expiredOverride` ignored. | Yes. | Dispose legally, reorder fresh stock. | source-verified |
| Duplicate application | Work-order ids are sequenced; zone completion uses commit bits (`scheduler/zone-commit.ts#applyZoneCompletion`, `scheduler/index.ts:1134-1173`); VRA fertilizer ids `RX-VRA-<zone>-<product>` and `VRA-<field>-<year>-<day>-<zone>-<product>` make a replay a no-op (`tool-domains.md#variable_rate_apply entry`). | Yes. | None needed; retry is idempotent. | source-verified |
| Cancel / refund | `cancel_input_order` refunds non-seed orders in full, removes the schedule and posts a balanced reversal (`input-market.ts:396-453`). | Yes. | Reorder. | source-verified |

## Complete trace

| Link | Current reality |
|---|---|
| Public tool/action + exact schema | `fertilise_field` (183 keys), `order_input` (65), `start_work_order` (189), `activate_work_order`, `cancel_input_order`, `variable_rate_apply` (179). |
| Registration / availability predicate | Single registrations in `fieldWorkToolEntries`, `inputsToolEntries`, `schedulerToolEntries`; `validateToolArgs`/`normalizeToolArgKeys` at dispatch (`tool-domains.md#Argument normalization`). |
| Handler | Early-return gates in `#createFertilizerWorkOrder` and `#order_input` handler. |
| Engine mutation | None on rejection; accepted calls proceed to the stage 2/3 mutation chain. |
| Scheduler/Night caller | `runScheduler` only sees accepted, bound orders; no posted-but-unrunnable charge (`maybeActivateCropWorkOrder(..., requireRunnable: true)` at `registry-work-orders.ts:1837-1840`). |
| Persisted state and invariants | Unchanged on rejection; `assertStateInvariants` would catch any drift at the next tick (`tick.ts:109-118`). |
| Observation / alert | Specific `code` + `data` + occasional `enablingTool`; `RATE_ABOVE_MAX` now classified as `rejected`, not harness fault. |
| Ledger/NAV settlement | No posting on rejection; at-most-once posting available via `postLedgerEntry`'s `onceKey` (`ledger.ts:169-174`). |
| Exact source symbols | `tools/registry-work-orders.ts#createFertilizerWorkOrder`; `tools/registry/inputs.ts#order_input`; `engine/input-market.ts#placeInputOrder`, `#cancelInputOrder`; `tools/tool-codes.ts#TOOL_RESULT_CODE_LITERALS`, `#DOMAIN_REJECTION_CODES`. |
| Evidence class | source-verified |

## Resolved historical lead

- Prior **PK-10** (unregistered `RATE_ABOVE_MAX` → harness error) is **resolved**:
  the literal is present in `tool-codes.ts:684` and `921`. Cross-checked against
  current source, not carried forward as open.

## Open cross-stage caveat

- **PK-11** (zoned P/K expense not posted) is a settlement gap on the *accepted*
  path, not a rejection-path defect; it is tracked in stages 3/5 and
  [findings-and-fixes.md](findings-and-fixes.md). It does not change this stage's
  verdict about specific, non-destructive rejections.
