# Stage 07 — Failure modes and recovery — lime

**Verdict: Partial (source-verified).**

## Evidence matrix

| Guard | Code | Non-destructive | Source |
|---|---|---|---|
| Unknown product | `UNKNOWN_ID` | yes | inputs.ts:157-159; registry-work-orders.ts:913-919 |
| Insufficient funds | `INSUFFICIENT_FUNDS`/`COD_REQUIRED` | yes | input-market.ts:764-771; inputs.ts:400-409 |
| Invalid rate / unit | `VALIDATION_ERROR` | yes | registry-work-orders.ts:940-948, 967-985 |
| Top-dress past cut-off | `TOP_DRESS_CUTOFF` | yes | registry-work-orders.ts:1012-1030 |
| Duplicate application | consumed inventory gate | yes | crop-operations.ts:398-431/483-529 |

## Trace

- Insufficient inventory or cash, wrong crop/unit and caller-forged (non-positive/NaN) rates are rejected before any state change. A top-dress past cut-off is refused with a specific code.
- Expired-stock gating is a fertilizer-only work-order arg (nutrient-timing.ts:340-353); lime has no expiry seam and no "stale lime" credit check beyond the incorporation curve.
- **No upper rate bound (F-I2):** any positive finite rate is accepted (subject to available inventory), so over-application is bounded only by cost/penalty, not by a published maximum.

No runtime probe.
