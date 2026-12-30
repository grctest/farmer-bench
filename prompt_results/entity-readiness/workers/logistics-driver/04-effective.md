# 04 — Effective

Gate: the intended production, quality, risk, compliance or economic variable
changes; dependent reads and settlement consume persisted truth rather than
caller labels; every sale outlet enforces the same gates.

## What changes state

- **Inventory**: `applyHaulWorkOrder` moves bushels from the farm lot to an
  elevator receipt lot (`L-{orderId}-ELEV`) and posts the handling fee.
- **Cash**: freight at `haul_load`; handling fee at completion; queue idle cost
  and sale proceeds at `settle_elevator`.
- **Labour**: driver hours, pay accrual, fatigue, injury roll, payroll liability.
- **Driver record**: `haulReview`, `performanceScore`, `certifications`,
  `specialty`, wage.

## Compliance effectiveness

- **Frost axle limit**: `axleLimitLb(month)` returns 15,000 for months 2–4, and
  both the activation path and the scheduler block an over-axle load
  (`AXLE_FROST_LIMIT`).
- **Payload**: `haulLoadGate` caps at `payload_tons` (or 25 short tons).
- **GVW**: compared to 80,000 lb of *grain weight only* — not binding with a
  25-ton cap (LOG-04).
- **CDL**: gate exists but is unreachable (LOG-02).
- **Bushel weight**: 56 lb/bu for all crops (LOG-01), so crop-specific weight
  laws do not change the outcome.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Lot moves to buyer storage | `crop-haul.ts#applyHaulWorkOrder` | source-verified | Pass |
| Freight/handling/queue settle | `registry/logistics.ts` (`haul_load`, `settle_elevator`) | source-verified | Pass |
| Wages follow hours | `labor-system.ts` `orderHoursByOperator` + `updateWorkerDay` | source-verified | Pass |
| Axle limit effective in spring | `axleLimitLb`, activation, scheduler | source-verified | Pass |
| Payload capped at 25 t | `haulLoadGate` | source-verified | Pass |
| GVW effective | payload-only comparison | source-verified | **Partial — LOG-04** |
| CDL effective | unreachable | source-verified | **Fail — LOG-02** |
| Crop weight effective | 56 lb/bu | source-verified | **Fail — LOG-01** |
| Caller labels ignored | `ignoredArgs` echoed | source-verified | Pass |

**Gate result: Effective with material compliance-parameter gaps (LOG-01..04).**
