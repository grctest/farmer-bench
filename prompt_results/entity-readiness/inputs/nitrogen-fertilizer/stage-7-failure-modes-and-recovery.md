# Stage 7 — Failure modes and recovery (`fertilizer-n`)

Persona: seed `1` (declared), `realism_v1`, canonical `standard` opening,
365-day horizon. Runtime not re-probed. All claims **source-verified**.

**Stage result: partially functional** — rejections are specific and
non-destructive, but the advertised timing/incorporation arguments fail at the
boundary (F-N-2/F-N-4), the retention factor can be caller-forged (F-N-1), and
the inventory-shortfall rejection omits the next enabling tool (F-N-6).

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| E Exposed | partial | Rejection codes are registered (`CANONICAL_TOOL_ERROR_CODES`, tool-domains.md#Result codes); schema mis-advertises handler keys (F-N-4) | source-verified |
| R Reachable | pass | Each guard fires before any work order or ledger posting (registry-work-orders.ts:1383-1813) | source-verified |
| X Executed | pass | Guards return `{state, code, data}` with the original state; `classifyToolError` keeps non-harness codes out of harness faults | source-verified |
| F Effective | partial | Caller `expiredStock:true` blocks safely and `expiryDay/expiredOverride` are echoed, but `springPrecipMm/inhibitorUsed/nitrogenForm` are honoured into settlement (F-N-1) | source-verified |
| O Observable | partial | Codes/data are specific, but `INSUFFICIENT_INVENTORY` has no `enablingTool` (F-N-6) | source-verified |
| S Settled | pass | No state mutation on rejection; rejection paths return the untouched `state` object | source-verified |
| P Repeatable | pass | Retry after adding cash/inventory succeeds; duplicate activation is rejected by work-order-id keying | source-verified |

## Enumerated failure modes (source-verified)

| Case | Code | Location | Non-destructive / recovery |
|---|---|---|---|
| Insufficient cash (purchase) | `INSUFFICIENT_FUNDS` / `COD_REQUIRED` | `input-market.ts#placeInputOrder` :840-849; `inputs.ts:419-428` | untouched state; borrow or wait |
| Insufficient fertilizer inventory | `INSUFFICIENT_INVENTORY` (with requested/reserved/available lb) | `registry-work-orders.ts:1771-1790` | untouched state; `order_input` is the real recovery but is not named (F-N-6) |
| Rate above cap | `RATE_ABOVE_MAX` (with product/crop/max) | `registry-work-orders.ts:1472-1488` | untouched state; lower rate |
| Out-of-window top dress | `TOP_DRESS_CUTOFF` (+ per-zone `zones`) | `registry-work-orders.ts:1517-1535`, `:1735-1760` | untouched state; apply earlier |
| Wrong crop / unit / unknown product | `VALIDATION_ERROR` / `UNKNOWN_ID` | `registry-work-orders.ts:1390-1414` | untouched state; use `fertilizer-n` per lb |
| Caller-forged rate | capped by `FERTILIZER_MAX_RATE_LB_PER_ACRE` | `nutrient-timing.ts#fertilizerMaxRateLbPerAcre` (:475) via :1472 | safe on rate; **retention forge remains** (F-N-1) |
| Duplicate application | work-order-id keyed `consumeFertilizerInventory`; VRA `RX-VRA-*`/`VRA-*` idempotency | `crop-operations.ts:552-557`; `observability-variable-rate.ts` | second call is a no-op/refusal, not a second debit |
| Expired stock | `EXPIRED_PRODUCT` | `registry-work-orders.ts:1541-1565` | persisted lot marker cannot be overridden by caller `expiryDay`/`expiredOverride` (echoed in `ignoredArgs`) |
| Out-of-schema timing args | `VALIDATION_ERROR` (AJV `additionalProperties:false`) | `tool-validation.ts#validateToolArgs` :290-316 | caller following the description (`growth_stage_at_application`, `incorporation_planned`) is rejected (F-N-2/F-N-4) |

## Complete trace

- **Public tool/action + schema:** `fertilise_field`, `order_input`,
  `cancel_input_order`, plus read tools of stage 6. Schema/required alternatives
  as in stages 2-3.
- **Registration / availability:** single registrations; phase `M/A/E`.
- **Handler:** `createFertilizerWorkOrder` guards in source order: field →
  product → rate → max rate → growth stage → top-dress → lot expiry → spreader →
  acres → per-zone top-dress → inventory → fall-N → create/activate.
- **Engine mutation on success:** stage 3. On rejection: none.
- **Scheduler/Night caller:** none on rejection; no work order is created.
- **Persisted state / invariants:** unchanged; `runTick` still asserts invariants.
- **Observation / alert:** codes are stable tool result codes; `warnings` and
  `ignoredArgs` are returned in the success payload.
- **Ledger / NAV settlement:** no posting on rejection.
- **Exact source symbols:** `tools/registry-work-orders.ts#createFertilizerWorkOrder`,
  `#maybeActivateCropWorkOrder`; `engine/input-market.ts#placeInputOrder`,
  `#cancelInputOrder`; `engine/nutrient-timing.ts#fertilizerMaxRateLbPerAcre`,
  `#isTopDressPastCutoff`, `#fallAnhydrousAllowed`;
  `runner/tool-validation.ts#validateToolArgs`, `#unsupportedToolArgs`;
  `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`.

## Resolved since prior audit

- **F-I1/F-I2 (caller expiry/override):** `expiredStock`/`expired_stock`/`expired`
  are collected into `ignoredCallerArgs` (registry-work-orders.ts:1365-1382).
  A caller `true` is additionally treated as a *safe extra blocker*
  (:1542-1550); `expiryDay`/`expiredOverride` are echoed and cannot unblock a
  persisted lot marker (:1541-1555). The prior claim "only persisted lot markers
  block" is slightly stale — caller `expiredStock:true` also blocks — but the
  blocking is non-destructive and not exploitable.
- **F-I3 (max rate / bounded retention):** `fertilizerMaxRateLbPerAcre` is
  enforced at :1472-1488 and the live completion computes a bounded retention
  through `nitrogenRetentionForApplication` (crop-operations.ts:515-521).
  Confirmed present.
