# Stage 07 — Failure modes and recovery (P2O5/K2O)

**Intent.** Insufficient inventory/cash, out-of-window, wrong crop/unit, forged rate, duplicate -> specific non-destructive rejection.

| Guard | Result | Recovery |
|---|---|---|
| Insufficient cash/inventory | cash/inventory gates | `order_input` |
| Out-of-window | window/cut-off gate in work order | replan |
| Wrong crop/unit | `VALIDATION_ERROR` | corrected product |
| Forged rate / expiry | caller-supplied values accepted | F-I1, F-I2 |
| Duplicate | work-order/effect guards | replay-safe |

**Non-destructive (source-verified):** validation returns original state; delivery-lot guard prevents double posting.

**Evidence matrix:** state guards [source-verified Pass]; caller-label gaps [source-verified F-I1/F-I2]; non-destructive [source-verified Pass].

**Findings:** F-I1 (High), F-I2 (Medium). **Regression:** + each guard named + enabling tool; - rejected application leaves soil/cash unchanged.
