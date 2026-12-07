# Stage 4 - Compliance and deadlines

## Verdict: partially functional

The collection, dead-stock and notice deadlines are live with exact constants
and idempotent stamps, but the manure-storage duty is never enforced, and the
spill liability is capped by a per-year stamp rather than accruing across ticks.

## Evidence matrix

| Gate | Rule | Enforcement | Source | Evidence |
| --- | --- | --- | --- | --- |
| Executed | collection | `WASTE_COLLECTION_INTERVAL_DAYS = 7`; missed due day -> notice | `waste-system.ts:42,457-489` | source-verified |
| Executed | dead stock | `DEAD_STOCK_DEADLINE_MIN_HOURS = 24`/`MAX = 72`; `deadStockDeadlineHours` | `waste-system.ts:73-75,336-346,640-659` | source-verified |
| Executed | notice to comply | `NOTICE_TO_COMPLY_DAYS = 14`; daily fine | `waste-system.ts:48,57,373-398,568-626` | source-verified |
| Executed | spill liability | `wasteNightLiabilityAccrualCents`, cap 50,000/tick | `waste-system.ts:236,278-310,496-561` | source-verified |
| Broken | manure storage duty | never added to `missedDuties` | `waste-system.ts:634-659` | source-verified |
| Under-charged | spill accrual | stamp keyed on `yearIndex` only | `waste-system.ts:262-267,500-532` | source-verified |

## Trace

- Missed collection posts one notice per due day (stamp keyed on due day), and a
  notice-to-comply posts one day of fine per overdue night.
- Spill liability: `wasteNightLiabilityAccrualCents` is documented to let a
  large penalty accrue across ticks, but `wasteLiabilityStamp(spill.id,
  yearIndex)` is checked before posting and pushed afterward, and
  `alreadyPostedCents` is always 0, so a spill posts at most once per year ->
  WD-02.
- The `manure_storage` duty (freeboard violation) is priced but never selected
  by the Night inspection -> WD-04.
