# Stage 9 — Failure modes and recovery

## Scope

Force each guard: unknown SKU, insufficient cash, stock cap / supplier constraint, deposit
without delivery, cancelled order, wrong-crop lot, no seed at plant order, rejected
refuge/identity check, and a stale lot after planting. Confirm each rejection is specific
and non-destructive, discloses the next enabling tool, and that no path mints inventory,
double-posts expense, or lets a crop be planted without its seed.

## Evidence matrix (all source-verified via handler branches)

| Guard | Rejection code | Destructive? | Enabling tool? | Evidence |
|---|---|---|---|---|
| Unknown SKU | `UNKNOWN_ID` | no | no | `inputs.ts` order_input product lookup |
| Unknown supplier | `UNKNOWN_ID` | no | — | `inputs.ts` supplier lookup |
| Non-positive / fractional quantity | `VALIDATION_ERROR` | no | — | `placeInputOrder` line 620 |
| Seed-lot args on non-seed | `VALIDATION_ERROR` | no | — | `inputs.ts` line 368 |
| Insufficient cash | `INSUFFICIENT_FUNDS` (or `COD_REQUIRED`) | no | — | `placeInputOrder` line 843 |
| Stock-out / cap / strike | `STOCK_OUT` or `PARTIAL_FILL` + ETA revise | no | — | lines 690-760 / 969 |
| Deposit without delivery | prepaid asset only; no inventory lot until morning tick | no | — | `deliverDueInputOrders` |
| Cancel order | `INPUT_ORDER_CANCELLED`, refund minus fee (seed only) | no | — | `cancelInputOrder` |
| Missing seed at plant order | `INSUFFICIENT_INVENTORY` | no | `order_input` | `requireSeedInventoryForPlantOrder` line 1469 |
| Wrong-crop lot (whole-field) | `VALIDATION_ERROR: seed lot is not <sku> seed` | no | — | planting lines 1237-1251 |
| Wrong-crop lot (zoned) | **none — accepted** (FLW-05) | **yes** | — | zoned path lacks the check |
| Plug lot at plant order | `INSUFFICIENT_INVENTORY` (plug never matches) | no | `order_input` | FLW-01 |
| Rejected refuge | `REFUGE_REQUIRED` / `REFUGE_SHORTFALL` | no | `order_input` | `refugeOrderGate` |
| Licence breach on saved trait seed | `LICENSE_REQUIRED` | posts stewardship fine (expected) | `relicense_seed` | planting line 1218 |
| Stale lot after planting | `ALREADY_CONSUMED` on re-use | no | — | `consumeSeedInventoryForPlantOrder` |
| Duplicate `receive` lot id | throws `TypeError` | no (harness) | — | `deliverDueInputOrders` |

## Detailed failure traces

1. **Unknown SKU**: `order_input` resolves the product first → `UNKNOWN_ID`; no state read.
2. **Insufficient cash**: `placeInputOrder` checks `state.finance.cashCents < costCents`
   before posting anything → `INSUFFICIENT_FUNDS`. `inputs.ts` converts to `COD_REQUIRED`
   only when the supplier rating rule applies.
3. **Stock cap / supplier constraint**: `INPUT_STOCK_CAPS.seed` = 20,000,000; above the cap
   `fulfillable` is clamped and the agent sees `PARTIAL_FILL` plus the ETA notice. A strike
   or shock can give `STOCK_OUT`.
4. **Deposit without delivery**: cash moves to `prepaid_expenses`; `inputOrdersInTransitCents`
   tracks the exposure; there is no inventory. An agent can cancel for a refund minus the
   fee (seed) and nothing has been minted.
5. **Cancel**: `cancelInputOrder` finds a scheduled `input_delivery`, posts the refund,
   removes the row, and records `INPUT_ORDER_CANCELLED`; no inventory is created.
6. **Wrong-crop lot**: whole-field planting rejects a named lot whose product id is not
   the crop's seed SKU; the zoned path does not (FLW-05).
7. **No seed at plant order**: gate returns `INSUFFICIENT_INVENTORY` with
   `enablingTool: 'order_input'`; the work order is not created (whole-field/zoned paths
   both check before `createOperationWorkOrder`).
8. **Refuge**: `refugeOrderGate` is `OK` for flower SKUs (no requirement); a refuge-requiring
   programme seed still blocks with `REFUGE_REQUIRED` before any ledger post.
9. **Stale lot**: a second consumption for the same `workOrderId` returns
   `ALREADY_CONSUMED`; a work order's `seedSettled` flag prevents a second scheduler posting.
10. **No seed path**: the work-order completion also throws
    `planting work order … has inconsistent seed data` if the population factor derived
    from `seedUnits` does not match `seedRate × acres` (`crop-completion.ts:815`).

## Findings

- **FLW-05 (Critical)** — the zoned wrong-crop guard is missing (no specific code; it
  silently consumes another crop's seed).
- **FLW-10 (Low)** — no idempotency key on `order_input`; a network retry can create a
  second prepaid debit and a second scheduled delivery (recoverable through
  `cancel_input_order`, but it is a new order with a new `PO` id).
- **FLW-16 (Low)** — a `DELIVERY_LATE` re-ETA occurs only on the Morning tick; if the tick
  is skipped, the order waits until the next Morning (documented as catch-up, not a fault).

## Fixes

- Mirror the whole-field `seedLotId` product check inside `createZonedPlantingWorkOrder`
  and inside `seedLotsForPlantOrder` itself.
- Add an optional idempotency key to `order_input`, returning the existing order on replay.
- Give the zoned path the same explicit `seed lot is not <sku> seed` `VALIDATION_ERROR`
  payload so the agent can correct the lot.

## Regression scenarios

- Positive: every failure leaves `state.inventory` unchanged (except on successful
  delivery) and returns a specific code; retrying after a `STOCK_OUT` with a lower quantity
  succeeds.
- Negative: a dispatch with `cropId: 'sunflower_flowers'` and a `seed-sunflower` lot id must
  be rejected on the zoned path as well as the whole-field path.

## Status

- Evidence class: **source-verified**
- Runtime probe: not performed
- Outcome: **Partially functional** (most guards correct; the zoned wrong-crop guard is absent)
