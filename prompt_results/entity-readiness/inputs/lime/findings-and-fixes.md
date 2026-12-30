# Findings and fixes — lime

Re-derived on 2026-12-29 from the current source. All findings are
`source-verified`; none is `runtime-probed`. Severity scale: Critical (core-loop
blocker, state corruption, harness crash, money mint), High (advertised
capability dead, materially misleading, economically exploitable, major
compliance gap), Medium (partial mechanic, hidden state, material agent
friction), Low (localized schema/document/helper drift).

## Ranking summary

| ID | Severity | Stage | Summary |
|---|---|---|---|
| L-01 | High | 3, 4, 7 | `applyLime` lowers pH when soil pH is between 6.8 and the 7.0 ceiling |
| L-02 | High | 4, 5, 8 | `recommend_lime`/`limeAdvice` recommends 2.4–6.2× the rate the response curve needs; no over-rate warning |
| L-03 | High | 3, 4 | Surface pass + tillage never reaches the advertised full pH credit |
| L-04 | Medium | 5, 6 | Observation `limeAdvice.expectedPhDelta` ignores the 30% surface default |
| L-05 | Medium | 3, 7 | Activation refusal leaves a lime work order persisted and reserving inventory |
| L-06 | Medium | 2, 7 | `order_input` schema/normalizer accept `product_id`/`productId`, handler only reads `product`/`item` |
| L-07 | Medium | 3, 6 | Lime auto-binding never pairs the tractor with the mounted spreader; mislabelled `phase_capacity` queue |
| L-08 | Low | 1 | Lime unit is an unresolved "t" (`short ton` vs `metric tonne`) |
| L-09 | Low | 1, 2 | `order_input` closed schema admits price keys that are silently discarded (no `ignoredArgs`) |
| L-10 | Low | 6, 7 | `apply_lime` / `order_input` refusals omit `enablingTool` for several recoverable paths |
| L-11 | Low | 6 | Observation does not disclose the spreader/kit prerequisite until refusal |

## L-01 — `applyLime` moves pH backwards above the neutral target (High)

- **Evidence**: `src/farmbench/engine/soil.ts#applyLime` computes
  `ph: Math.min(8.5, soil.ph + (LIME_NEUTRAL_PH - soil.ph) * shift)` with no
  lower bound on the delta. The comment above `LIME_NEUTRAL_PH` states "Above it
  lime is wasted: the correction shift is zero and the pH only rises from other
  causes." For `soil.ph = 6.9` and 1 t/ac, the result is 6.85 (lower).
  `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` only
  blocks `ph >= LIME_PH_CEILING` (7.0), so 6.8–6.999 is bookable.
- **Fix**: in `soil.ts#applyLime`, early-return the unchanged soil (or use
  `Math.max(0, LIME_NEUTRAL_PH - soil.ph)`) when `soil.ph >= LIME_NEUTRAL_PH`;
  optionally refuse in `createLimeWorkOrder` at `ph >= LIME_NEUTRAL_PH` with the
  sufficiency advisory (still allowing surface passes that the response defines
  as no-ops).
- **Positive regression**: `applyLime({ph:5.5}, 2).ph` > 5.5 and
  `applyLime({ph:5.5}, 2).ph` ≈ 6.8; applying at pH 6.5 raises pH.
- **Negative regression**: `applyLime({ph:6.9}, 1).ph`
  must be `>= 6.9` (unchanged); `apply_lime` at pH 6.9 either returns a specific
  sufficiency refusal or a no-op with unchanged `field.soil.ph` and no inventory
  consumption.

## L-02 — Advisory rate is inconsistent with the response curve (High)

- **Evidence**: `src/farmbench/engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre`
  returns `round((targetPh - ph) * (1 + buffer/8) * 2, 2)`. With default buffer
  6.8 (multiplier 1.85) and target 6.8, pH 5.5 yields 4.81 t/ac.
  `src/farmbench/engine/soil.ts#applyLime` saturates (`shift = 1`) at 2 t/ac,
  reaching 6.8; the full `phQualityFactor` is already reached at pH 6.0
  (0.77 t/ac). `createLimeWorkOrder` has no warning for rate > 2 t/ac.
  Cost impact at 3,500 ¢/t: $168.35/ac vs $70.00/ac (neutral) or $26.92/ac
  (optimal-band floor).
- **Fix**: make the recommendation the inverse of the response:
  `rate = min(2, (targetPh - ph) / (LIME_NEUTRAL_PH - ph) * 2)` (clamped ≥ 0),
  and/or emit an explicit `OVER_APPLICATION_NO_EFFECT` warning in
  `createLimeWorkOrder` when `rateValue > 2`. Align
  `LIME_VRA_TARGET_PH` with `PH_OPTIMAL_BAND.min` (or document the target).
- **Positive regression**: for pH 5.5 and target 6.8, `recommend_lime` returns
  ≤ 2 t/ac and `applyLime(soil, recommended).ph` is within 0.01 of 6.8.
- **Negative regression**: `apply_lime` with `tonsPerAcre: 5` at pH 5.5 either
  refuses or returns a warning naming the 2 t/ac saturation and the wasted cost;
  `limeAdvice.tonsPerAcre` never exceeds 2 when target is 6.8.

## L-03 — Surface + tillage does not reach full credit (High)

- **Evidence**: `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`
  applies `appliedRate * 0.3` for a surface pass (status
  `applied_pending_incorporation`). The tillage branch in the same file
  (`incorporatesLime`) then adds `(6.8 - field.soil.ph) * 0.2`, which is 20% of
  what remains, not full credit. pH 5.0 + 2 t/ac surface → 5.54; tillage → 5.79,
  never 6.8. The test
  `tests/unit/engine/soil-planting-rewards.test.ts` asserts only
  `>= partialPh`, masking the gap.
- **Fix**: in the tillage branch, re-apply the full booked rate (or its
  remaining correction) using `applyLime(field.soil, recordedRate)` and clear
  the pending stamp; store the original `tonsPerAcre` (already in
  `effectData`) on the `field.lime` record so tillage can complete it. Keep the
  `applyLime` neutral-target guard from L-01.
- **Positive regression**: pH 5.0, 2 t/ac surface, then tillage → pH ≈ 6.8
  (not 5.79); `field.lime.status === 'incorporated'`.
- **Negative regression**: surface-only (no tillage) remains at 30% credit and
  keeps `applied_pending_incorporation`.

## L-04 — Observation expected pH ignores the surface default (Medium)

- **Evidence**: `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`
  computes `expectedPh = applyLime(field.soil, tonsPerAcre).ph` using the full
  rate, while `createLimeWorkOrder#expectedPhDelta` uses
  `effectiveRate = incorporationPlanned ? rate : rate * 0.3`. A default
  `apply_lime` therefore delivers far less than the observation promised.
- **Fix**: either compute the observation expectation with the surface rate and
  publish both `surfaceExpectedPh` and `incorporatedExpectedPh`, or make the
  observation carry `incorporationRequired: true`.
- **Positive regression**: default `limeAdvice.expectedPhDelta` equals
  `createLimeWorkOrder`'s `expectedPhDelta` for the same field/rate with omitted
  `incorporationPlanned`.
- **Negative regression**: with `incorporationPlanned: true`, the observation
  value matches the handler's.

## L-05 — Activation rejection leaves a reserving work order (Medium)

- **Evidence**: `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`
  calls `maybeActivateCropWorkOrder` after `createOperationWorkOrder` has
  appended the order. In
  `src/farmbench/tools/registry-work-orders.ts#activateCropWorkOrderCore`, only
  `CROP_SCOPE_MISMATCH` removes the order; `IMPLEMENT_INCOMPATIBLE` returns the
  refusal with the order still in `state.workOrders` in `proposed` status. Since
  `reservedInventoryQuantity` counts every non-complete/cancelled/failed order,
  the lime tons remain reserved after an `apply_lime` call that returned a
  rejection.
- **Fix**: in `activateCropWorkOrderCore`, remove the proposed order on all
  capability refusals (or return `proposed.state` before the append on failure),
  or make `createLimeWorkOrder` book only after a successful preflight.
- **Positive regression**: `apply_lime` with a kitted spreader + configured
  tractor activates or queues; no warning path leaks an order.
- **Negative regression**: `apply_lime` with an unconfigured machine (or a
  machine that resolves to the spreader as a power unit) returns
  `IMPLEMENT_INCOMPATIBLE` and `state.workOrders`
  length and `reservedInventoryQuantity` are unchanged.

## L-06 — `order_input` product alias mismatch (Medium)

- **Evidence**: `src/farmbench/tools/registry/inputs.ts` `order_input` reads
  `stringArgAny(input, 'product', 'item')`; the closed schema contains
  `product_id` (not `productId`), and `normalizeToolArgKeys` maps `product_id →
  productId`. A caller using `product_id`/`productId: 'lime'` reaches the
  handler with neither key and gets `UNKNOWN_ID` with `productId: ''`.
- **Fix**: read `stringArgAny(input, 'product', 'item', 'productId', 'product_id')`
  and add a positive test for both aliases.
- **Positive regression**: `order_input {product_id: 'lime', quantity: 1}` and
  `{product: 'lime', quantity: 1}` both accept.
- **Negative regression**: an unknown product id still returns `UNKNOWN_ID`
  with the supplied id.

## L-07 — Lime auto-binding does not pair tractor with spreader (Medium)

- **Evidence**: `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`
  tries each free machine with `activateOperationWorkOrder({id, machineId,
  operatorId})` and never supplies the spreader as `attachmentId`. In
  `src/farmbench/engine/scheduler/machine-capability.ts` the `lime_soil` branch
  requires `spreaderBound` (the spreader must be the machine or the attachment),
  and the spreader row is `mount: 'tractor'` with `required_power_hp: 75`, so it
  cannot be the power unit. All candidates fail and the order queues with
  `queuedReason: 'phase_capacity'` from `bindRunnableCropWorkOrder`, hiding the
  true capability condition.
- **Fix**: add a lime branch in `bindRunnableCropWorkOrder` that finds the owned
  kitted spreader and a tractor with enough hp, then passes
  `attachmentId: spreader.machineId` (or stamp it through
  `configure_machine`), and stop labeling capability failures as
  `phase_capacity`.
- **Positive regression**: with an owned kitted spreader and a compatible tractor,
  `apply_lime` without `machine_id` binds/activates (or queues only on real
  capacity pressure).
- **Negative regression**: without a kitted spreader the response names
  `LIME_SPREADER_REQUIRED` + `configure_machine`/`buy_machine`, not a
  `phase_capacity` queue.

## L-08 — Unit ambiguity for lime tons (Low)

- **Evidence**: `src/farmbench/catalog/data/products/soil_amendment.json#lime`
  has `base_price.unit: "t"` and `notes: "The source writes t; its intended ton
  conversion is unresolved."`, provenance confidence `low`. Both purchase and
  consumption treat `t` as a fungible ton with no conversion constant.
- **Fix**: document and validate whether `t` is a short ton (2,000 lb) or metric
  tonne; add a catalog note and an engine constant the handlers consume.
- **Positive regression**: a 1 t/ac application over 40 acres consumes 40 t and
  matches the documented conversion.
- **Negative regression**: catalog validation rejects an unrecognized unit.

## L-09 — `order_input` silently discards price keys (Low)

- **Evidence**: `inputActionSchema('order_input')` (built from the fallback key
  set) admits `priceCents`, `price`, etc. The handler never reads them and
  returns no `ignoredArgs`, contrary to
  `src/farmbench/runner/tool-validation.ts` boundary policy.
- **Fix**: collect supplied price keys into `ignoredArgs` in the `order_input`
  handler (or remove them from the schema).
- **Positive regression**: `order_input {product:'lime', quantity:1, priceCents:1}`
  is either rejected at the boundary or echoed in `ignoredArgs`; the state price
  remains catalog-derived.
- **Negative regression**: normal ordering without price keys has no
  `ignoredArgs`.

## L-10 — Missing `enablingTool` on recoverable refusals (Low)

- **Evidence**: `INSUFFICIENT_INVENTORY` from `createLimeWorkOrder` and
  `INSUFFICIENT_FUNDS` from `order_input` carry numeric facts but no
  `enablingTool` (unlike `LIME_SPREADER_REQUIRED`, `COD_REQUIRED`, and
  `SOIL_TEST_PENDING`).
- **Fix**: add `enablingTool: 'order_input'` (inventory) and
  `enablingTool: 'borrow_operating_line'` (cash) to the refusal data.
- **Positive regression**: insufficient-inventory response names `order_input`;
  insufficient-funds response names the operating-line path.
- **Negative regression**: refusal state remains byte-for-byte unchanged.

## L-11 — Spreader prerequisite not disclosed in observation (Low)

- **Evidence**: `fieldDecisionProjection` publishes `limeAdvice.enablingTool:
  'apply_lime'` without mentioning that `apply_lime` requires an owned
  `lime_capable_spreader` with `lime_spreader_kit`. The prerequisite appears
  only in the refusal payload.
- **Fix**: add `requires: ['lime_capable_spreader:lime_spreader_kit']` and an
  enabling hint (`buy_machine`/`configure_machine`) when no kitted spreader is
  owned.
- **Positive regression**: the observation advertises the missing spreader
  before the first `apply_lime` call.
- **Negative regression**: with a kitted spreader owned, the extra advisory is
  omitted.

## Re-verified historical caveats

- Prompt's **L-8** (`LIME_AGRONOMIC_WINDOW_CLOSED` unregistered) is **closed**:
  the code is registered in `src/farmbench/tools/tool-codes.ts` (`line 683` in
  `TOOL_RESULT_CODE_LITERALS`, `line 959` in `DOMAIN_REJECTION_CODES`).
- Prompt's **L-2** (no lime-order inventory reservation) is **closed**:
  `reservedInventoryQuantity` (acres × rate) is used by
  `createLimeWorkOrder` and the open-order filter covers `lime_soil`.
- Prompt's **L-1**, **L-3**, **L-6** remain open as L-03, L-08, and the
  economics finding L-02 respectively.

## Note on runtime evidence

No dispatcher run, fixed-seed 365-day loop, or second-season replay was
executed. All findings are source-derived; the runtime status of the full
purchase→apply→harvest loop remains unverified.
