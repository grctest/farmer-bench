# Stage 6 - Recovery

Trace reserve rebuilding, winter top-up, `manage_forage action=budget|status`, cover-day alerts, and condition rebound after intervention.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `manage_forage` registered in `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`; `budget` and `status` actions handled at `:230-360`. |
| Budget | `src/farmbench/engine/forage.ts#setForageBudget` records head-day intent; `#forageCoverDays` reports cover; `#forageBudgetClosure` projects the shortfall and `#applyForageBudgetClosure` buys the remaining commodity-specific shortfall at nominal feed value (callers at `registry-work-order-forage.ts:239-255`). |
| Winter top-up | `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve` (`:1036`) is called from the Night herd tick (`src/farmbench/engine/livestock-tick.ts:1358`), using the same winter ration table as demand. |
| Cover-day alerts | `forageAlerts` feeds observation (`src/farmbench/engine/observe.ts`); `manage_forage status` returns cover days and alert ids (`registry-work-order-forage.ts:333-350`). |
| Condition rebound | `conditionDrift` adds +0.02 with adequate feed/water and good health, and +0.02 more for high health, bounded at 5 (`src/farmbench/engine/livestock-reserves.ts:138-190`); the Night tick persists the rebound. |
| Observable/recoverable | Alerts name the enabling tools; budget closure posts a real purchase. |

## Trace

- `manage_forage action=budget { targetHeadDays }` -> closure projection -> optional purchase -> reserve rebuild.
- Night -> `topUpWinterReserve` from stored winter ration -> sufficiency rises -> condition rebounds over several nights (delta bounded per night).
- `manage_forage action=status` -> cover days + alerts.
