# Stage 07 — Failure modes and recovery (nitrogen fertilizer)

**Intent.** Insufficient inventory/cash, out-of-window, wrong crop/unit, forged rate and duplicate application reject specifically.

| Guard | Result | Recovery |
|---|---|---|
| Insufficient cash/inventory | cash gate in `order_input`; inventory gate in work order | `order_input` |
| Out-of-window | `TOP_DRESS_CUTOFF` (1011-1039) | replan window |
| Wrong crop/unit | `VALIDATION_ERROR` (926-940) | corrected product |
| Forged rate / expiry | caller-supplied rate/expiry/override accepted | F-I1, F-I2 |
| Duplicate application | work-order/effect guards in scheduler | replay-safe |

**Non-destructive (source-verified):** validation returns original state before ledger/work-order mutation; `placeInputOrder` delivery-lot guard prevents double posting.

**Evidence matrix:** state guards [source-verified Pass]; caller-label gaps [source-verified F-I1/F-I2]; non-destructive [source-verified Pass].

**Findings:** F-I1 (High), F-I2 (Medium). **Regression:** + each guard named + enabling tool; - rejected application leaves soil/cash unchanged.
