# Stage 7 — Failure modes and recovery

## Scope

Enumerate insufficient inventory or cash, out-of-window application, wrong crop or unit, caller-forged rate, and duplicate application. Verify each rejection is specific, non-destructive and recoverable.

## Failure matrix

| Failure | Public path and code | Specific? | Non-destructive? | Recovery path | Evidence |
|---|---|---|---|---|---|
| Unknown field | `fertilise_field` → `UNKNOWN_FIELD` with `fieldId` | Yes | Yes (returns before mutation) | Use `get_fields`/`get_field_status` | `source-verified` |
| Unknown product | `fertilise_field` → `UNKNOWN_ID` with `productId` and `catalogAvailable` | Yes | Yes | `get_input_market` lists product ids | `source-verified` |
| Wrong product / unit | `fertilise_field` → `VALIDATION_ERROR` “fertilizer applications require a supported nutrient-basis product priced per lb” | Yes | Yes | Choose `fertilizer-p2o5`/`k2o` with `unit: lb` | `source-verified` |
| Bad or forged rate | `fertilise_field` → `VALIDATION_ERROR` for non-finite/non-positive rate; `RATE_ABOVE_MAX` (registered) above ceiling with requested and maximum values | Yes | Yes | Lower the rate; buyer cannot override price/rate economics | `source-verified` |
| Insufficient inventory | `fertilise_field` → `INSUFFICIENT_INVENTORY` with requested/reserved/available lb; also `get_nutrient_status` does not surface stock | Yes (amounts) | Yes | `order_input`, wait for next-morning delivery, retry (`get_input_market` shows ETA) | `source-verified` (PK-02 gap) |
| Insufficient cash | `order_input` → `INSUFFICIENT_FUNDS` with required/available cents | Yes | Yes (equity/cash unposted) | Sell crop, draw credit, or reduce quantity | `source-verified` |
| Supplier stock-out / ration | `order_input` → `STOCK_OUT` or `PARTIAL_FILL` with quantity and shock readout | Yes | Yes | Retry later or accept partial | `source-verified` |
| Expired stock | `fertilise_field` → `EXPIRED_PRODUCT` with product and reason | Yes | Yes | Stock cannot be applied; but no normal purchase produces this state (PK-01) | `source-verified` |
| Top-dress past cut-off | `fertilise_field` → `TOP_DRESS_CUTOFF` with field/crop/stage (only when stage tag `top_dress` and crop past flowering) | Yes | Yes | Drop the tag or apply earlier; note P/K should not normally use top-dress | `source-verified` |
| Bad capacity/acreage | `fertilise_field` → `CAPACITY_EXCEEDED` with `acres` and `fieldAcres` | Yes | Yes | Request valid acres/zones | `source-verified` |
| No capable equipment | auto-binding → `NO_CAPABLE_EQUIPMENT` (if no machine) or `QUEUED` with `queuedReason` | Yes | Yes | Buy/lease a fertilizer-capable machine, free capacity, `resume_work_order` | `source-verified` |
| Phase lock | Dispatcher → `PHASE_NOT_ALLOWED` with `phase`, `declaredPhase`, `enablingTool: advance_one_day` | Yes | Yes | Advance to `M/A/E` | `source-verified` |
| Duplicate application | Dispatcher idempotency returns the cached result for the same callId/content+round; a distinct second call creates a second work order and consumes stock again; no composite rejection | Partially (retry yes, rational duplicate no) | Retry is safe; duplicate call mutates twice | No explicit cumulative cap or warning (PK-07) | `source-verified` |
| Out-of-window P/K | No P/K-specific window exists (see PK-08); only generic weather/trafficability and top-dress tag | N/A | — | — | `source-verified` |
| Caller-forged price | `order_input` price keys are ignored; no economic use | N/A (ignored) | Yes | None needed | `source-verified` |

## Recovery mechanics

- `order_input` → delivery on the next morning tick; `cancel_input_order` refunds prepaid (no fertilizer fee) before delivery.
- `fertilise_field` may return `QUEUED` with `enablingTool: activate_work_order`; work order stays proposed until a machine/operator binds or `activate_work_order`/`resume_work_order` is used.
- `createFertilizerWorkOrder` checks inventory after computing remainder, so an over-order never partially consumes stock; the reject path returns the original state.
- All rejection responses return the unchanged `FarmState`; the dispatcher calls `assertStateInvariants` on successful mutations only, and the invariant check validates reservations.

## Stage verdict

- Evidence class: `source-verified`; no runtime probe.
- Outcome: **Partial** — most rejections are specific and non-destructive; the gap is stock-unaware next-tool guidance on `INSUFFICIENT_INVENTORY` (PK-02), duplicate/cumulative P/K protection (PK-07), and no P/K window (PK-08).

