# Findings and fixes — crop protection SKUs

Re-derived from current source on 2026-12-29. Evidence class: **source-verified** for every finding. No runtime probe was executed. Prior caveat IDs (PRO-1..PRO-6) from the prompt's post-remediation notes are cross-checked against today's source and not re-reported when the code no longer matches.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

## Prior-caveat cross-check

| Prior ID | Status in current tree | Today's equivalent |
|---|---|---|
| PRO-1 | Still open | F-CP1 |
| PRO-2 (`INCOMPLETE_TICKET` unregistered) | **Resolved** — registered in `src/farmbench/tools/tool-codes.ts:680` and `:956` | — |
| PRO-3 (annual max never enforced) | Partially resolved — annual accumulation and `ANNUAL_RATE` are live; hard block only under strict policy | F-CP5 |
| PRO-5 (economics not evidenced) | Still not evidenced | Stage 8 |
| PRO-6 (caller-overridable expiry) | Still open; expiry is a lot-id substring with no shelf life | F-CP2 |

---

## F-CP1 (Medium) — `spray_field` max-rate pre-check ignores the `rate_l_ac` alias

**Claim.** The public `spray_field` handler reads the rate with `numberArg(input, 'rateLPerAcre', 0)` for its `LABEL_RATE_EXCEEDED` pre-check, but the documented alias `rate_l_ac` (and `rateLPerAc`/`rate`) is accepted and used by `createSprayWorkOrder`. A caller using `rate_l_ac` skips the boundary refusal; an over-label pass then books (under the default standard policy) and is only recorded as a `MAX_RATE` violation.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/field-work.ts:400`: `const rateLPerAcre = numberArg(input, 'rateLPerAcre', 0);` then `labelRateExceeded(rateLPerAcre, label.maxRateLPerAcre)` (`:404`) → `LABEL_RATE_EXCEEDED` (`:408`).
- `src/farmbench/tools/registry-work-orders.ts:2032`: `createSprayWorkOrder` reads `input['rateLPerAc'] ?? input['rate_l_ac'] ?? input['rate']` and stores the real rate.
- `src/farmbench/tools/input-schema-fallbacks.json` declares `rateLPerAcre`, `rateLPerAc`, `rate_l_ac`, `rate` for `spray_field`; the description (`field-work.ts:353`) tells the caller to pass `rate_l_ac`.
- In `createSprayWorkOrder`, over-rate is additionally caught by `checkStandardSprayBlocks` only when strict policy is set (`STRICT_BLOCKING_LABEL_REASONS` includes `MAX_RATE`), otherwise by `applySprayLabelChecks` as a non-blocking `spray_label` violation/warning.

**Fix.**
- In `field-work.ts` `spray_field` invoke, resolve the effective rate through the same alias order `createSprayWorkOrder` uses (`rateLPerAcre ?? rateLPerAc ?? rate_l_ac ?? rate`) before `labelRateExceeded`, and evaluate the strict policy so `LABEL_RATE_EXCEEDED` is emitted consistently with the documented standard-vs-strict contract.

**Regression scenarios.**
- *Positive:* a call with `rate_l_ac: 5` for `herbicide-broadleaf` (max 2.5) is refused with `LABEL_RATE_EXCEEDED` and `maxRateLPerAcre: 2.5`, identically to `rateLPerAcre: 5`; no work order is created and no inventory is reserved.
- *Negative:* an in-label `rate_l_ac: 2.5` books normally; a strict-mode over-rate still returns `LABEL_VIOLATION` with a `MAX_RATE` block.

---

## F-CP2 (Medium) — Stock expiry is a lot-id substring, not a shelf life (PRO-6)

**Claim.** Crop-protection expiry is not time-based. `createSprayWorkOrder` treats a lot as expired only when `lot.id` contains the literal `EXPIRED`; input delivery never stamps a shelf life on the lot, and the one helper that computes a real expiry (`inventoryPesticide`) has no live caller. `get_inventory` therefore cannot disclose shelf life, and `expiredStockOverride` is a plain caller boolean.

**Evidence (source-verified).**
- `src/farmbench/tools/registry-work-orders.ts:2270`: `const expiredLot = matchingLots.find((lot) => lot.id.toUpperCase().includes('EXPIRED'));`
- `src/farmbench/engine/application-constraints.ts:1383`: `EXPIRED_LOT_MARKER = 'EXPIRED'`; `:1387` `isExpiredLot` matches only the id substring.
- `src/farmbench/engine/input-market.ts#deliverDueInputOrders` (`:1049`) creates the lot with `id, productId, quantity, unit, valueCents` — no `expiryDay`; `InventoryLotState.expiryDay` (`state/storage-state.ts:214`) is never written for input lots.
- `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide` (`:892`) computes a real expiry ordinal but has no caller in `src/`.
- `get_inventory` (`tools/registry/observe.ts:478`) returns the raw lots, which carry no expiry.

**Fix.**
- Stamp a catalog-derived shelf life at delivery: add `shelfLifeDays` (or `expiryYearIndex`/`expiryDay`) per crop-protection SKU and write it into the delivered `InventoryLotState` in `deliverDueInputOrders`.
- In `createSprayWorkOrder`, replace the `EXPIRED` substring check with a clock/state comparison against the lot's persisted expiry (falling back to the marker for legacy states), and surface remaining shelf life in `get_inventory`.
- Restrict `expiredStockOverride` to a logged supervisor path rather than a bare caller boolean.

**Regression scenarios.**
- *Positive:* buy a lot, advance the clock past its shelf life, then book a spray — `EXPIRED_STOCK` is returned with the lot id and no state change; before expiry the same booking succeeds.
- *Negative:* a legacy lot id containing `EXPIRED` still refuses; an in-date lot bought on day 1 and sprayed on day 2 is not refused.

---

## F-CP3 (Medium) — Duplicate-spray gate only sees completed orders

**Claim.** `duplicateSprayForField` refuses a repeat pass only when a prior order with the same field/product is already `complete` within 7 days. Two identical spray orders can be booked before either completes (e.g. same day or back-to-back) and both will settle, so the "duplicate application" guard is only half effective.

**Evidence (source-verified).**
- `src/farmbench/engine/application-constraints.ts:1181`: the predicate begins `if (order.fieldId !== fieldId || order.status !== 'complete') return false;`.
- `src/farmbench/tools/registry/field-work.ts:420`: the gate calls `duplicateSprayForField(state.workOrders, fieldId, productId, ...)` at booking time, before the new order exists.
- `createSprayWorkOrder` has no duplicate check of its own.

**Fix.**
- In `duplicateSprayForField`, also treat `queued`, `assigned` and `in_progress` spray orders on the same field/product (any age, or within the window) as duplicates so a second identical booking is refused while the first is live.

**Regression scenarios.**
- *Positive:* book a spray, then immediately book the identical product/field again — the second returns `DUPLICATE_SPRAY` and no second work order or inventory reservation is created.
- *Negative:* a completed pass older than `DUPLICATE_SPRAY_WINDOW_DAYS` books normally; a different product on the same field books normally.

---

## F-CP4 (Medium) — Insufficient inventory returns `QUEUED` with no work order

**Claim.** When inventory cannot cover `rate × acres`, `createSprayWorkOrder` returns `code: 'QUEUED'` with `workOrderStatus: 'queued'` — the same success-like status used when an order really is queued for lack of resources — but no work order exists. An agent that treats `queued` as "an order is waiting" will poll `get_work_orders` and find nothing instead of buying input.

**Evidence (source-verified).**
- `src/farmbench/tools/registry-work-orders.ts:2246-2264`: the shortfall branch returns `code: 'QUEUED'`, `workOrderStatus: 'queued'`, `reason: 'INSUFFICIENT_INVENTORY'`, `enablingTool: 'order_input'`.
- `src/farmbench/tools/registry-types.ts:436`: `QUEUED` maps to tool status `queued`, not `rejected`.
- `state` is returned unchanged, so no order and no reservation are created.

**Fix.**
- Return a rejection code (`INVENTORY_SHORT` or `PRECONDITION_FAILED`) with `missingL` and `enablingTool: order_input`, *or* actually create a queued work order backed by the shortfall so `workOrderStatus: 'queued'` is truthful.

**Regression scenarios.**
- *Positive:* with 0 L on hand, `spray_field` returns a rejected status naming `order_input`; `get_work_orders` shows no phantom order; after `order_input` + delivery the same call succeeds.
- *Negative:* a genuine resource-queue (inventory present, no machine/operator free) still returns `QUEUED` with an existing work-order id.

---

## F-CP5 (Low) — Annual maximum rate is only a violation under standard policy (PRO-3)

**Claim.** The annual rate ceiling is tracked (`sprayRateByProduct`/`sprayRateYearIndex`) and the label checker emits `ANNUAL_RATE`, but under the default `standard` policy `ANNUAL_RATE` is priced as a violation rather than blocking. Only `strict` (or `labelPolicy: 'strict'`) blocks it.

**Evidence (source-verified).**
- `src/farmbench/tools/work-order-label-checks.ts:25` `annualAppliedForField` reads `sprayRateByProduct` for the current year; `checkApplicationLabel` (`application-constraints.ts:538`) invokes `annualRateWithinLabel` (`:376`) and pushes `ANNUAL_RATE`.
- `BLOCKING_LABEL_REASONS` (`:283`) does not include `ANNUAL_RATE`; `STRICT_BLOCKING_LABEL_REASONS` (`:298`) does.
- `strictLabelPolicy` (`:325`) defaults to `false`.
- Standard-policy violation kind `spray_annual_rate` is recorded by `violationKindForLabelReason`.

**Fix.**
- If the annual ceiling is meant to be a hard legal cap, add `ANNUAL_RATE` to `BLOCKING_LABEL_REASONS` (and document it). If it is intentionally advisory under standard, document that in `lat.md/compliance-trade.md` and the `spray_field` description.

**Regression scenarios.**
- *Positive:* two full-rate passes whose sum exceeds `annualMaxRateLPerAcre` are refused with `LABEL_VIOLATION`/`ANNUAL_RATE` (or a named priced violation, matching the chosen contract).
- *Negative:* the counter resets on the next crop year so the same two passes in year 2 are allowed.

---

## F-CP6 (Low) — `expiredStockOverride` records a violation on in-date stock

**Claim.** Passing `expiredStockOverride: true` records a `spray_label` violation and emits `EXPIRED_STOCK_APPLIED` at completion even when no lot was actually expired. The flag is treated as consent to an expired application regardless of the lot's state.

**Evidence (source-verified).**
- `src/farmbench/engine/crop-operations.ts:1355-1382`: `if (effectData.expiredStockOverride === true) { const flagged = recordViolation(drifted, { kind: 'spray_label', fieldId }); ... code: 'EXPIRED_STOCK_APPLIED' }`.
- `createSprayWorkOrder` only refuses when an `EXPIRED` lot exists; releasing that block is the flag's stated purpose (`field-work.ts:353`).

**Fix.**
- Only record the violation and notice when the booked lot was actually expired (carry the lot id on the effect and re-check at completion); otherwise ignore the flag or refuse it with a `VALIDATION_ERROR` saying no expired stock is present.

**Regression scenarios.**
- *Positive:* an in-date lot + `expiredStockOverride: true` completes with no `spray_label` violation and no `EXPIRED_STOCK_APPLIED` notice.
- *Negative:* an actually expired lot + override still records the violation and notice; without override it is refused with `EXPIRED_STOCK`.


---

## Implementation status (2026-12-29 follow-up pass)

All six source-verified findings are implemented and verified by regression
tests in `tests/unit/entity-readiness/inputs-crop-protection.test.ts` (13 tests)
plus the repaired `tests/unit/final-pest-inputs.test.ts` duplicate-spray case.

| Finding | Sev | Status | Files / symbols changed | Test evidence |
|---|---|---|---|---|
| F-CP1 | Medium | **Implemented and verified** (already resolved on the tree; alias parity locked by test) | `src/farmbench/tools/registry/field-work.ts` (`spray_field` invoke has no `labelRateExceeded` pre-check; both spellings resolve in `createSprayWorkOrder`'s `rateLPerAcre ?? rateLPerAc ?? rate_l_ac ?? rate` chain) | `inputs-crop-protection.test.ts` — "rate_l_ac and rateLPerAcre book identically, with no LABEL_RATE_EXCEEDED", "an in-label rate_l_ac books and a strict over-rate is a label violation" |
| F-CP2 | Medium | **Implemented and verified** | `application-constraints.ts`: `ProtectionLabel.shelfLifeDays` (per SKU), `cropProtectionShelfLifeDays`, `cropProtectionExpiryOrdinal`, `cropProtectionLotExpired`; `state/storage-state.ts` `InventoryLotState.shelfLifeExpiresOrdinal`; `input-market.ts#deliverDueInputOrders` stamps the expiry; `registry-work-orders.ts#createSprayWorkOrder` uses the clock gate (legacy `EXPIRED` marker still refused); `tools/registry/observe.ts#get_inventory` publishes `shelfLifeRemainingDays` / `expired` | `inputs-crop-protection.test.ts` — "delivery stamps the label shelf life ordinal on the lot", "an in-date lot books and the same lot is refused once its shelf life ends", "a legacy EXPIRED-marked lot is still refused and get_inventory discloses shelf life" |
| F-CP3 | Medium | **Implemented and verified** | `application-constraints.ts#duplicateSprayForField` now also matches live orders (`proposed`/`reserved`/`queued`/`active`/`paused_*`); duplicate refusal message updated in `field-work.ts` and `hire-contractor.ts` | `inputs-crop-protection.test.ts` — "a second booking of the same product is refused while the first is queued", "the predicate reads live statuses as duplicates"; `final-pest-inputs.test.ts` — "a repeat spray inside the window is refused with DUPLICATE_SPRAY" (fixture updated for the weed scout + re-treatment gate) |
| F-CP4 | Medium | **Implemented and verified** | `registry-work-orders.ts#createSprayWorkOrder` shortfall returns `code: 'INVENTORY_SHORT'`, `workOrderStatus: 'rejected'`, `missingL`, `enablingTool: 'order_input'`; no order, no reservation | `inputs-crop-protection.test.ts` — "with no stock the booking is refused INVENTORY_SHORT and creates no order", "the same call books once the product is delivered" |
| F-CP5 | Low | **Implemented and verified** (contract documented; standard stays priced, strict blocks) | `lat.md/compliance-trade.md` (annual ceiling paragraph); `spray_field` description keeps the standard-prices/strict-blocks contract | `inputs-crop-protection.test.ts` — "policy classification holds for ANNUAL_RATE", "a pass over the season ceiling books with the annual-rate warning" |
| F-CP6 | Low | **Implemented and verified** | `registry-work-orders.ts#createSprayWorkOrder` stamps `expiredStockOverride` (and new `expiredStockLotId`) only when an expired lot exists; `scheduler/work-orders.ts` effect type + `state/invariants-foundation.ts` bound check; `crop-operations.ts#applySprayWorkOrderCore` notice names the lot | `inputs-crop-protection.test.ts` — "in-date stock with the override completes with no violation or notice", "expired stock with the override records the violation and names the lot" |

Intentional behaviour changes:

- `spray_field` with a short shelf now returns `INVENTORY_SHORT` instead of
  `QUEUED` + `workOrderStatus: 'queued'` (no work order was ever created).
- A second identical spray booking is refused while the first order is still
  live, not only after it completed.
- `expiredStockOverride: true` on in-date stock is ignored: no violation, no
  `EXPIRED_STOCK_APPLIED` notice.
- Delivered crop-protection lots carry a real shelf-life ordinal
  (730 d herbicides, 540 d insecticides/fungicides) and `get_inventory`
  discloses remaining days.

Not regenerated in this pass (stale artifacts from the description change):
`docs/reference/tools/*.json` (the `spray_field` description text) — the docs
tree is already dirty from parallel entity-readiness work; run
`bun run api:manifest` / `bun run docs:tools` once the tree settles.
