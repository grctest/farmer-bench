# Stage 5 - Booking, lead time and capacity

Verdict: **Functional.** Lead times are catalog-driven integer days counted through ticks; used machines arrive immediately; there is no invented dealer capacity.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Lead time source of truth | `equipment.json#lead_time_days` per machine; `equipmentLeadTimeDays` | source-verified |
| Observed lead-time values | 0, 7, 14, 21, 28, 35, 42 across machines | source-verified |
| Fallback by tier/kind | T3 28, T2 14, specialist 28 (`machinery.ts:698-721`) | source-verified |
| Integer-day availability | `availableYearIndex/availableDay` from an ordinal (`dayOrdinal`) | source-verified |
| Used machines: condition 58, 2,000 hours | `USED_MACHINE_CONDITION = 58` (`machinery.ts:692`); `registry/machinery.ts:1186-1188` | source-verified |
| Used machines arrive immediately | lead time 0 (`:915`) | source-verified |
| No dealer capacity limit | no capacity predicate on `buy_machine` beyond owner hours and cash | source-verified |
| Duplicate orders are prevented | order key marker + duplicate equipment acquisition (`:926-976`) | source-verified |
| Owner time is charged | `EQUIPMENT_ACQUISITION_OWNER_HOURS.buy = 0.25`; 16-hour cap (`:1051-1068`) | source-verified |

## Trace

`buy_machine` -> equipment row -> lead time -> id allocation -> order marker -> machine with availability -> delivery.

## Notes

- The prompt's "7/14/21/28/35/42 by tier" is an approximation; the catalog is per machine and includes 0-day items.
