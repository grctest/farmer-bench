# Stage 7: Failure modes and recovery

Entity `fertilizer-n`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recovery |
|---|---|---|---|---|
| Insufficient inventory | `INSUFFICIENT_INVENTORY` with `requestedQuantityLb`, `reservedQuantityLb`, `availableQuantityLb` (`src/farmbench/tools/registry-work-orders.ts:1603-1629`) | Yes | Yes — returns the input `state` unchanged | `order_input` for more product |
| Insufficient cash at purchase | `INSUFFICIENT_FUNDS` (`requiredCents`, `availableCents`) or `COD_REQUIRED` (`src/farmbench/engine/input-market.ts:839-848`; `src/farmbench/tools/registry/inputs.ts`) | Yes | Yes — no ledger entry is posted | `borrow_operating_line` / reduce quantity |
| Out-of-window top-dress | `TOP_DRESS_CUTOFF` with crop, stage, and per-zone rows (`src/farmbench/tools/registry-work-orders.ts:1349-1368, 1567-1593`) | Yes | Yes | Apply at an earlier stage or accept the loss |
| Wrong crop/unit/product | `VALIDATION_ERROR` naming `productId` or `rate_lb_ac` and the reason (`src/farmbench/tools/registry-work-orders.ts:1232-1298`) | Yes | Yes | Use a catalog fertilizer priced per lb |
| Caller-forged rate | The rate is a caller input but is bounded by `RATE_ABOVE_MAX` (250 lb N/ac) (`src/farmbench/tools/registry-work-orders.ts:1304-1320`; `src/farmbench/engine/nutrient-timing.ts:445-490`); caller price keys are echoed as `ignoredArgs`, never read (`:1196-1214`) | Yes, but the code is unregistered (N-11) | Yes | Lower the rate |
| Expired product | `EXPIRED_PRODUCT` (`src/farmbench/tools/registry-work-orders.ts:1383-1397`) | Yes | Yes | Dispose of the lot legally |
| Duplicate application | **No guard.** `createFertilizerWorkOrder` has no idempotency key; a retried call creates a second order bounded only by inventory reservation (`src/farmbench/tools/registry-work-orders.ts:1190-1674, 1603-1629`) | n/a | n/a | Manual inspection of `get_work_orders` |
| Spill | Uncontained mixing-pad spill posts a cleanup debit at order time (`src/farmbench/tools/registry-work-orders.ts:1690-1710`; `src/farmbench/engine/nutrient-timing.ts:499-521`) | Yes | Intended cost | Contain the pad next time |

All rejection paths return the unchanged `FarmState`; the dispatcher commits a replacement state only on success (`src/farmbench/runner/dispatcher.ts#invokeToolCore`).

## Trace

- Public tools: `fertilise_field`, `order_input`, `get_work_orders`.
- Handler: `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1190`); `placeInputOrder` (`src/farmbench/engine/input-market.ts:595`).
- Persisted state/invariants: no mutation on rejection; on success the order is checked by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:869-968`).
- Observation: the tool result carries the code and structured `data`; `get_work_orders` lists open proposals.

## Findings

- **N-11 (High):** `RATE_ABOVE_MAX` is not in the registered result-code union (`src/farmbench/tools/tool-codes.ts`), so the dispatcher returns `HARNESS_ERROR` for it (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **N-5 (Low):** no duplicate-application guard; a retried identical call silently doubles the application when inventory allows.
- **N-9 (Low):** `EXPIRED_PRODUCT` is not engine-backed. Input delivery never stamps expiry on lots (`src/farmbench/engine/input-market.ts:1099-1111`), and `isFertilizerProductExpired` declares but ignores `expiredOverride` (`src/farmbench/engine/nutrient-timing.ts:406-423`), so only a caller flag or an `EXPIRED` lot id triggers it.
- **N-10 (Low):** the provider schema for `fertilise_field` is generated from the common fallback key set because no per-tool entry exists (`src/farmbench/tools/registry/schema-extras.ts:20-46`; `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`), so it advertises keys the handler never reads.

## Stage verdict

**Partial.** Rejections are specific, non-destructive and recoverable, but duplicates are unguarded and the expiry guard is not engine-backed.
