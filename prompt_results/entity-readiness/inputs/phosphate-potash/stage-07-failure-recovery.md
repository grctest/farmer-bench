# Stage 07 — Failure modes and recovery — fertilizer-p2o5 / fertilizer-k2o

**Verdict: Partial (source-verified).**

## Evidence matrix

| Guard | Code | Non-destructive | Source |
|---|---|---|---|
| Unknown product | `UNKNOWN_ID` | yes | inputs.ts:157-159; registry-work-orders.ts:913-919 |
| Insufficient funds | `INSUFFICIENT_FUNDS`/`COD_REQUIRED` | yes | input-market.ts:764-771; inputs.ts:400-409 |
| Invalid rate / unit | `VALIDATION_ERROR` | yes | registry-work-orders.ts:940-948, 967-985 |
| Top-dress past cut-off | `TOP_DRESS_CUTOFF` | yes | registry-work-orders.ts:1012-1030 |
| Expired stock | `EXPIRED_PRODUCT` (overrideable) | yes | registry-work-orders.ts:1036-1065 |
| Duplicate application | consumed inventory gate | yes | crop-operations.ts:398-431/483-529 |

## Trace

- Insufficient inventory or cash, wrong crop/unit and caller-forged (non-positive/NaN) rates are rejected before any state change. A top-dress past cut-off is refused with a specific code.
- **Caller-controlled expiry (F-I1):** `expiredStock`/`expiryDay` and `expiredOverride` are work-order args (nutrient-timing.ts:340-353), so an agent can omit the label or pass `expiredOverride:true` to bypass the block; persisted inventory lots are not consulted for expiry.
- **No upper rate bound (F-I2):** any positive finite rate is accepted (subject to available inventory), so over-application is bounded only by cost/penalty, not by a published maximum.

No runtime probe.
