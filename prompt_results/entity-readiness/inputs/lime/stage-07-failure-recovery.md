# Stage 07 — Failure modes and recovery (lime)

**Intent.** Insufficient inventory/cash, out-of-window, wrong unit, over-rate, duplicate -> specific non-destructive rejection.

| Guard | Result | Recovery |
|---|---|---|
| Insufficient cash/inventory | cash/inventory gates | `order_input` |
| Rate >10 or <=0 | `VALIDATION_ERROR` (registry-work-order-lime.ts 57-60) | corrected rate |
| Wrong unit/product | catalog validation | corrected product |
| Duplicate application | work-order/effect guards | replay-safe |
| Stale credit | pending incorporation requires tillage | `start_work_order` tillage |

**Non-destructive (source-verified):** validation returns original state; delivery-lot guard prevents double posting; no cash posted on rejection.

**Evidence matrix:** rate/state guards [source-verified Pass]; non-destructive [source-verified Pass].

**Findings:** none. **Regression:** + each guard named + enabling tool; - rejected application leaves soil pH/cash unchanged.
