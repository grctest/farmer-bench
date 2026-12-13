# Gate 02 — Immediate and stateful

The skip changes a persisted age, counter, severity, reserve, grade or liability field.

## Trace tuple

- **Public tool/action and schema**: the omitted action (see gate 01).
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: n/a for an omission; the Night system is the writer.
- **Engine mutation**: see table.
- **Scheduler/Night caller**: `scheduler`, `livestock`, `machinery`, `labor`, `agronomy`.
- **Persisted state**: see table.
- **Observation/alert**: notices derived from the persisted field.
- **Recovery action**: the omitted action.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]] where a fine/repair posts.
- **Exact source symbol**: see table.
- **Evidence class**: source-verified.

## Assessment

| Omission | First persisted effect | Writer |
|---|---|---|
| Feed/water/bedding/vet | Care ages drive `healthPenaltyPerDay`; `healthPct` falls | [[src/farmbench/engine/care.ts#careStatus]] consumed at `livestock-tick.ts:576-584` |
| Empty reserve | `hungerTierForShare`/`thirstTierForShare`, head loss | [[src/farmbench/engine/livestock-reserves.ts#hungerTierForShare]], [[src/farmbench/engine/livestock-tick-helpers.ts#settleMortality]] |
| Milking | `missedMilkings` increments (cap 3), SCC/mastitis | `livestock-tick.ts:1015-1040` |
| Order pause | `status` paused, `pausedDay` stamp | [[src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState]] |
| Service | `engineHours`/wear, `machineServiceOverdue` | [[src/farmbench/engine/machinery.ts#applyMachineWear]] |
| Waste pickup | `COLLECTION_MISSED` notice only | `waste-system.ts:485-520` |
| Owner overload | fatigue/sleepDebt/consecutiveWorkDays | [[src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing]] |

All but the waste pickup change a persisted numeric/state field that settlement or observation reads. The waste pickup miss changes only `notices` (F5): a notice is persisted state, but it is not a consequence under this prompt's definition (no age/debt/liability mutation).

**Result: PARTIAL — F5 (notice-only waste clock).**
