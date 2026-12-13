# Stage 5 - Operation, capacity, buffers and scheduling

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Throughput bound by 6 stalls and operator hours | `src/farmbench/tools/livestock/registry-livestock.ts` (stall/session checks); `src/farmbench/engine/machinery.ts#parlorMilkingHours` | source-verified |
| 40+ cow herds consume the published time | `#PARLOR_HOURS_PER_40_COWS` (2.5 h per milking), linear in head and cadence | source-verified |
| Operator-hours persisted per session | `parlorOperatorHoursToday`, `parlorSessionCows`, `parlorSessionYearIndex/Day` | source-verified |
| Bulk-tank buffer blocks milking when full/unserviceable | registry-livestock (`COOLER_UNAVAILABLE` for a broken/undelivered/grounded/missing bound tank) | source-verified |
| Per-cow milk, SCC, components written to persisted state | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`; herd/animal `scc`, `mastitis`; `livestock-detail-tick.ts` | source-verified |
| Tank receives the milk | `dairy-operations.ts#dairyTankTick`; herd `bulkTankUsedL` | source-verified |
| Milk lot + value posted | registry-livestock (inventory lot, `valueCents`) | source-verified |

## Notes

- A milking changes real cow and tank state (milk lot, SCC, session counters, machine wear, operator hours), not only a counter.
- A full or failed tank fails closed before milk is minted.
- No runtime milking was probed.
