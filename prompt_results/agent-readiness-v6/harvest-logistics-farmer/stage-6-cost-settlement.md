# Stage 6 — Cost settlement

Reconcile crew bookings, contractor expenses, scheduler fuel/wear,
repair/downtime, and harvested quantity/value to one ledger and NAV.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | no separate tool; settlement runs inside handlers/Night |
| Reachable | Pass | source-verified | same as stages 2-3 |
| Executed | Pass | source-verified | `postLedgerEntry` `src/farmbench/engine/ledger.ts`; `settleDueContractorBookings` `src/farmbench/engine/coop-system.ts:963` |
| Effective | Pass | source-verified | immediate crew debit `harvest-logistics.ts:161-173`; scheduled contractor items settled Night |
| Observable | Pass | source-verified | ledger + `get_financial_report` |
| Settled/durable | Pass | source-verified | balanced entries; `assertLedgerBalanced` |
| Repeatable | Pass | source-verified | booking cost posted once at booking |

## Trace

- Immediate: `manage_harvest` crew = `contractor_expense` debit / cash credit.
- Deferred: `hire_contractor` bookings settled by the Night caller
  (`labor-system.ts:516`).
- Scheduler: fuel/wear from `postWorkOrderCosts` `src/farmbench/engine/scheduler/index.ts`.
- Harvested value: lot from `harvestToInventory` `src/farmbench/engine/harvest.ts:811-969`.
- NAV: `computeNav` `src/farmbench/engine/scoring.ts`.
- Duplicate charge check: `manage_harvest` posts once per booking; no cart/fuel
  charge exists; contractor settlement is once-keyed.
- Source symbols: `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`.

Stage verdict: **fully functional** for the paths that post (source-verified).
