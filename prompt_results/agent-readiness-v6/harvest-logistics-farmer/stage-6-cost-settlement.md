# Stage 6 - Cost settlement

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Cost | Immediate | Deferred | Night owner |
|---|---|---|---|
| `manage_harvest crew` | cash posted at booking (`src/farmbench/engine/harvest-logistics.ts:161-201`) | none | none |
| `hire_contractor` | when `bookOnly` false / immediate | `scheduled` contractor booking items | `settleDueContractorBookings` (`src/farmbench/engine/coop-system.ts:967-...`) called from `src/farmbench/engine/labor-system.ts:563` |
| Cancellation | 25% forfeiture at cancel (`contractor-capacity.ts:472-487`, `registry/machinery.ts:2014-2030`) | - | standing -3 on expired/missed |
| Scheduler fuel/wear | per operation completion | - | machinery Night (`machinery-system.ts`) |
| Repair/downtime | repair orders | parts delay via `readyTick` | `completeReadyRepairs` (`machinery-system.ts:272,1071`) |
| Harvest quantity/value | lot at completion (`crop-completion-harvest.ts:1292-1335`) | - | NAV (`scoring.ts:1063`) |

## Duplicate-charge checks

- **Crew labour:** charged at booking and again at hand-harvest completion
  (H33-R2). No once-key spans the two.
- **Crew gate:** the booking record is consumed by nothing, so it is not
  released after the harvest; it stays for `days` and can satisfy a later gate
  (H33-R3).
- **Contractor booking:** `settleDueContractorBookings` charges each item once
  (notice id guard, `coop-system.ts:1000-1010`) and expires stale items with a
  forfeiture rather than leaving a silent liability.
- **Fuel/wear:** one machinery Night owner; no logistics record posts fuel.
- **Reconciliation:** the harvest lot value and the elevator ticket reconcile
  to posted cash in the elevator path
  (`src/farmbench/tools/registry/logistics.ts:2010-2028`).

## Stage verdict

**Partially functional.** Contractor, fuel, wear, repair and NAV settlement are
single-owner and durable; custom-crew labour is double-charged and its record is
never consumed.
